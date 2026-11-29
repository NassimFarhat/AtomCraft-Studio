import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { APP_CONFIG } from '../src/config/config.module.js';
import type { AppConfig } from '../src/config/app-config.js';
import { GeminiClient } from '../src/ai/gemini.client.js';
import { configureApp } from '../src/configure-app.js';

/** A fake Gemini: the test decides what the "model" answers. No key, no network. */
class FakeGemini extends GeminiClient {
  answers: string[] = [];
  calls = 0;
  async generate(): Promise<string> {
    this.calls += 1;
    const next = this.answers.shift();
    if (next === undefined) throw new Error('no fake answer queued');
    return next;
  }
}

const composition = (root: unknown) => ({
  schema: 'atomcraft.composition/1',
  package: { name: '@atomscraft/react', version: '0.3.0' },
  theme: {
    mode: 'light',
    theme: 'indigo',
    density: 'comfortable',
    shape: 'rounded',
    contrast: 'normal',
  },
  root,
});
const validRoot = {
  id: 'n1',
  component: 'Stack',
  props: { gap: '3' },
  children: [
    {
      id: 'n2',
      component: 'Button',
      props: { tone: 'primary' },
      children: ['Save'],
    },
  ],
};
const validComposition = composition(validRoot);
const envelope = (explanation: string, comp?: unknown) =>
  JSON.stringify({
    explanation,
    compositionJson: comp ? JSON.stringify(comp) : '',
  });

let app: NestExpressApplication;
let gemini: FakeGemini;
let counter = 0;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-1234';
  process.env.DATABASE_PATH = ':memory:';
  process.env.NODE_ENV = 'test';
  process.env.FREE_MAX_COMPOSITIONS = '2';
  process.env.FREE_AI_REQUESTS_PER_DAY = '3';
  process.env.AI_THROTTLE_LIMIT = '100';
  process.env.AUTH_THROTTLE_LIMIT = '1000';
  process.env.REFRESH_REUSE_GRACE_SECONDS = '0';
  delete process.env.OBSERVE_APP_KEY;
  gemini = new FakeGemini();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(GeminiClient)
    .useValue(gemini)
    .compile();
  app = moduleRef.createNestApplication<NestExpressApplication>({
    bodyParser: false,
  });
  configureApp(app);
  await app.init();
});

afterAll(async () => {
  await app.close();
});

const http = () => request(app.getHttpServer());

async function signUp(): Promise<{
  token: string;
  cookie: string[];
  id: string;
}> {
  counter += 1;
  const res = await http()
    .post('/auth/register')
    .send({
      email: `user${counter}@example.com`,
      password: 'correct horse battery',
      displayName: `User ${counter}`,
    })
    .expect(201);
  return {
    token: res.body.accessToken as string,
    cookie: res.headers['set-cookie'] as unknown as string[],
    id: res.body.user.id as string,
  };
}
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('auth', () => {
  it('registers, sets an httpOnly refresh cookie and never returns the refresh token or hash', async () => {
    const res = await http()
      .post('/auth/register')
      .send({
        email: 'a@example.com',
        password: 'correct horse battery',
        displayName: 'Ada',
      })
      .expect(201);
    expect(res.body.user).toMatchObject({
      email: 'a@example.com',
      plan: 'free',
    });
    expect(JSON.stringify(res.body)).not.toMatch(
      /passwordHash|refreshToken|argon2/,
    );
    const cookie = (res.headers['set-cookie'] as unknown as string[]).join(';');
    expect(cookie).toMatch(/atomcraft_refresh=/);
    expect(cookie).toMatch(/HttpOnly/i);
  });

  it('rejects duplicates, weak input and wrong passwords with the shared error shape', async () => {
    await http()
      .post('/auth/register')
      .send({
        email: 'A@example.com',
        password: 'correct horse battery',
        displayName: 'Dup',
      })
      .expect(409);
    const weak = await http()
      .post('/auth/register')
      .send({ email: 'b@example.com', password: 'short', displayName: 'B' })
      .expect(400);
    expect(weak.body).toMatchObject({ statusCode: 400, code: 'VALIDATION' });
    const bad = await http()
      .post('/auth/login')
      .send({ email: 'a@example.com', password: 'nope-nope-nope' })
      .expect(401);
    expect(bad.body.code).toBe('INVALID_CREDENTIALS');
    await http()
      .post('/auth/login')
      .send({ email: 'a@example.com', password: 'correct horse battery' })
      .expect(200);
  });

  it('protects routes and serves /users/me', async () => {
    await http().get('/users/me').expect(401);
    await http().get('/compositions').expect(401);
    const { token } = await signUp();
    const me = await http().get('/users/me').set(auth(token)).expect(200);
    expect(me.body.usage.compositions).toEqual({ used: 0, limit: 2 });
  });

  it('rotates refresh tokens and revokes everything when a spent one is reused', async () => {
    const { cookie } = await signUp();
    const agent = request.agent(app.getHttpServer());
    const first = await http()
      .post('/auth/refresh')
      .set('Cookie', cookie)
      .expect(200);
    expect(first.body.accessToken).toBeTypeOf('string');
    const rotated = first.headers['set-cookie'] as unknown as string[];
    await http().post('/auth/refresh').set('Cookie', cookie).expect(401); // spent token reused
    await http().post('/auth/refresh').set('Cookie', rotated).expect(401); // family revoked
    void agent;
  });

  it('consumes a refresh token only once when requests race', async () => {
    const { cookie } = await signUp();
    const config = app.get<AppConfig>(APP_CONFIG);
    const previousGrace = config.REFRESH_REUSE_GRACE_SECONDS;
    config.REFRESH_REUSE_GRACE_SECONDS = 10;
    try {
      const responses = await Promise.all([
        http().post('/auth/refresh').set('Cookie', cookie),
        http().post('/auth/refresh').set('Cookie', cookie),
      ]);
      expect(
        responses.map((response) => response.status).sort((a, b) => a - b),
      ).toEqual([200, 401]);
      const winner = responses.find((response) => response.status === 200);
      if (!winner) throw new Error('Expected one refresh request to succeed.');
      const rotated = winner.headers['set-cookie'] as unknown as string[];
      await http().post('/auth/refresh').set('Cookie', rotated).expect(200);
    } finally {
      config.REFRESH_REUSE_GRACE_SECONDS = previousGrace;
    }
  });

  it('logs out by revoking the refresh token', async () => {
    const { cookie } = await signUp();
    await http().post('/auth/logout').set('Cookie', cookie).expect(204);
    await http().post('/auth/refresh').set('Cookie', cookie).expect(401);
  });

  it('documents the Google stub', async () => {
    await http().get('/auth/google').expect(501);
  });
});

describe('compositions', () => {
  it('lets a user create, read, update and delete their own compositions', async () => {
    const { token } = await signUp();
    const created = await http()
      .post('/compositions')
      .set(auth(token))
      .send({ name: 'Mine', composition: validComposition })
      .expect(201);
    const id = created.body.id as string;
    expect(
      (await http().get(`/compositions/${id}`).set(auth(token)).expect(200))
        .body.composition.root.component,
    ).toBe('Stack');
    await http()
      .put(`/compositions/${id}`)
      .set(auth(token))
      .send({ name: 'Renamed' })
      .expect(200);
    expect((await http().get('/compositions').set(auth(token))).body).toEqual([
      expect.objectContaining({ id, name: 'Renamed' }),
    ]);
    await http().delete(`/compositions/${id}`).set(auth(token)).expect(204);
    await http().get(`/compositions/${id}`).set(auth(token)).expect(404);
  });

  it("never lets user B see, change or delete user A's compositions", async () => {
    const a = await signUp();
    const b = await signUp();
    const id = (
      await http()
        .post('/compositions')
        .set(auth(a.token))
        .send({ name: 'Private', composition: validComposition })
        .expect(201)
    ).body.id as string;
    await http().get(`/compositions/${id}`).set(auth(b.token)).expect(404);
    await http()
      .put(`/compositions/${id}`)
      .set(auth(b.token))
      .send({ name: 'Hacked' })
      .expect(404);
    await http().delete(`/compositions/${id}`).set(auth(b.token)).expect(404);
    expect((await http().get('/compositions').set(auth(b.token))).body).toEqual(
      [],
    );
    expect(
      (await http().get(`/compositions/${id}`).set(auth(a.token)).expect(200))
        .body.name,
    ).toBe('Private');
  });

  it('rejects compositions the shared validator refuses', async () => {
    const { token } = await signUp();
    const bad = composition({
      id: 'n1',
      component: 'Stack',
      props: { gap: 'huge' },
    });
    const res = await http()
      .post('/compositions')
      .set(auth(token))
      .send({ name: 'Bad', composition: bad })
      .expect(400);
    expect(res.body.code).toBe('INVALID_COMPOSITION');
  });

  it('enforces the free-plan limit with PLAN_LIMIT, and Pro lifts it', async () => {
    const { token } = await signUp();
    for (let i = 0; i < 2; i++)
      await http()
        .post('/compositions')
        .set(auth(token))
        .send({ name: `C${i}`, composition: validComposition })
        .expect(201);
    const blocked = await http()
      .post('/compositions')
      .set(auth(token))
      .send({ name: 'Third', composition: validComposition })
      .expect(403);
    expect(blocked.body.code).toBe('PLAN_LIMIT');
    await http()
      .patch('/users/me/plan')
      .set(auth(token))
      .send({ plan: 'pro' })
      .expect(200);
    await http()
      .post('/compositions')
      .set(auth(token))
      .send({ name: 'Third', composition: validComposition })
      .expect(201);
  });

  it('enforces the free-plan composition limit for concurrent writes', async () => {
    const { token } = await signUp();
    await http()
      .post('/compositions')
      .set(auth(token))
      .send({ name: 'First', composition: validComposition })
      .expect(201);

    const responses = await Promise.all(
      ['Second', 'Third'].map((name) =>
        http()
          .post('/compositions')
          .set(auth(token))
          .send({ name, composition: validComposition }),
      ),
    );
    expect(
      responses.map((response) => response.status).sort((a, b) => a - b),
    ).toEqual([201, 403]);
    expect(
      responses.find((response) => response.status === 403)?.body.code,
    ).toBe('PLAN_LIMIT');
    const saved = await http()
      .get('/compositions')
      .set(auth(token))
      .expect(200);
    expect(saved.body).toHaveLength(2);
  });
});

describe('plans', () => {
  it('lists plans publicly', async () => {
    const res = await http().get('/plans').expect(200);
    expect(res.body.map((p: { id: string }) => p.id)).toEqual(['free', 'pro']);
    expect(res.body[0].limits.maxCompositions).toBe(2);
  });

  it('does not allow the demo plan switch in production', async () => {
    const { token } = await signUp();
    const config = app.get<AppConfig>(APP_CONFIG);
    const previousEnvironment = config.NODE_ENV;
    config.NODE_ENV = 'production';
    try {
      const response = await http()
        .patch('/users/me/plan')
        .set(auth(token))
        .send({ plan: 'pro' })
        .expect(403);
      expect(response.body.code).toBe('DEMO_PLAN_SWITCH_DISABLED');
    } finally {
      config.NODE_ENV = previousEnvironment;
    }
    const me = await http().get('/users/me').set(auth(token)).expect(200);
    expect(me.body.user.plan).toBe('free');
  });
});

describe('ai', () => {
  it('blocks guests', async () => {
    await http()
      .post('/ai/compose')
      .send({ mode: 'generate', prompt: 'a button' })
      .expect(401);
  });

  it('returns a validated composition and strips unknown components and props', async () => {
    const { token } = await signUp();
    gemini.answers.push(
      envelope(
        'Built a stack.',
        composition({
          id: 'x',
          component: 'Stack',
          props: { gap: '3', sparkle: true },
          children: [
            { id: 'y', component: 'MagicWidget', props: {} },
            {
              id: 'z',
              component: 'Button',
              props: { tone: 'primary' },
              children: ['Go'],
            },
          ],
        }),
      ),
    );
    const res = await http()
      .post('/ai/compose')
      .set(auth(token))
      .send({ mode: 'generate', prompt: 'a button' })
      .expect(200);
    expect(res.body.explanation).toBe('Built a stack.');
    expect(JSON.stringify(res.body.composition)).not.toMatch(
      /MagicWidget|sparkle/,
    );
    expect(res.body.removed.length).toBeGreaterThan(0);
    expect(res.body.usage).toMatchObject({ used: 1, limit: 3 });
  });

  it('retries once on unusable output, then fails with 422 and gives the quota back', async () => {
    const { token } = await signUp();
    gemini.answers.push('not json', 'still not json');
    const before = gemini.calls;
    const res = await http()
      .post('/ai/compose')
      .set(auth(token))
      .send({ mode: 'generate', prompt: 'x' })
      .expect(422);
    expect(res.body.code).toBe('AI_INVALID_OUTPUT');
    expect(gemini.calls - before).toBe(2);
    expect(
      (await http().get('/users/me').set(auth(token))).body.usage.ai.used,
    ).toBe(0);
  });

  it('explains a limitation without inventing anything', async () => {
    const { token } = await signUp();
    gemini.answers.push(envelope('AtomCraft has no video player.'));
    const res = await http()
      .post('/ai/compose')
      .set(auth(token))
      .send({ mode: 'generate', prompt: 'a video player' })
      .expect(200);
    expect(res.body.composition).toBeUndefined();
  });

  it('modify mode needs the current composition, and validates the body size and shape', async () => {
    const { token } = await signUp();
    await http()
      .post('/ai/compose')
      .set(auth(token))
      .send({ mode: 'modify', prompt: 'make it red' })
      .expect(422);
    await http()
      .post('/ai/compose')
      .set(auth(token))
      .send({ mode: 'generate', prompt: '' })
      .expect(400);
    await http()
      .post('/ai/compose')
      .set(auth(token))
      .send({ mode: 'generate', prompt: 'a'.repeat(300_000) })
      .expect(413);
  });

  it('enforces the daily quota with PLAN_LIMIT', async () => {
    const { token } = await signUp();
    for (let i = 0; i < 3; i++) {
      gemini.answers.push(envelope('ok', validComposition));
      await http()
        .post('/ai/compose')
        .set(auth(token))
        .send({ mode: 'generate', prompt: 'a button' })
        .expect(200);
    }
    const blocked = await http()
      .post('/ai/compose')
      .set(auth(token))
      .send({ mode: 'generate', prompt: 'a button' })
      .expect(403);
    expect(blocked.body.code).toBe('PLAN_LIMIT');
  });

  it('rate limits with 429', async () => {
    const { token } = await signUp();
    process.env.AI_THROTTLE_LIMIT = '2';
    try {
      // Throttler keys by client: earlier tests in this file already used some of the window, so loop until it trips.
      let status = 0;
      for (let i = 0; i < 4 && status !== 429; i++) {
        gemini.answers.push(envelope('ok', validComposition));
        status = (
          await http()
            .post('/ai/compose')
            .set(auth(token))
            .send({ mode: 'generate', prompt: 'a button' })
        ).status;
      }
      expect(status).toBe(429);
    } finally {
      process.env.AI_THROTTLE_LIMIT = '100';
    }
  });
});
