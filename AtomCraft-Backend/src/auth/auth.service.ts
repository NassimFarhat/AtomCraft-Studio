import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { SignJWT, jwtVerify } from 'jose';
import { APP_CONFIG } from '../config/config.module.js';
import type { AppConfig } from '../config/app-config.js';
import type { AuthUser } from '../common/public.decorator.js';
import { UsageService } from '../usage/usage.service.js';
import type { Usage } from '../usage/usage.service.js';
import { UsersService, toAuthUser } from '../users/users.service.js';
import { RefreshTokensRepository } from './refresh-tokens.repository.js';

export interface Session {
  user: AuthUser;
  accessToken: string;
  usage: Usage;
}

export interface IssuedSession extends Session {
  /** The opaque refresh token. It goes into an httpOnly cookie, never into the JSON body. */
  refreshToken: string;
}

const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
const invalid = () =>
  new UnauthorizedException({
    code: 'INVALID_CREDENTIALS',
    message: 'Email or password is incorrect.',
  });

/**
 * Passwords: argon2id. Access tokens: short-lived HS256 JWTs sent as Bearer.
 * Refresh tokens: random, stored only as a SHA-256 hash, rotated on every use; reusing a
 * spent token revokes every session of that user (it means the token was stolen).
 */
@Injectable()
export class AuthService {
  private readonly key: Uint8Array;
  /** Verified against when the email is unknown, so timing does not reveal which emails exist. */
  private dummyHash?: Promise<string>;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly users: UsersService,
    private readonly refreshTokens: RefreshTokensRepository,
    private readonly usage: UsageService,
  ) {
    this.key = new TextEncoder().encode(config.JWT_SECRET);
  }

  async register(input: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<IssuedSession> {
    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
    });
    const user = await this.users.create({
      email: input.email,
      displayName: input.displayName,
      passwordHash,
    });
    return this.issue(toAuthUser(user));
  }

  async login(input: {
    email: string;
    password: string;
  }): Promise<IssuedSession> {
    const user = await this.users.findByEmail(input.email);
    this.dummyHash ??= argon2.hash('not-a-real-password', {
      type: argon2.argon2id,
    });
    const ok = await argon2.verify(
      user?.passwordHash ?? (await this.dummyHash),
      input.password,
    );
    if (!user || !ok) throw invalid();
    return this.issue(toAuthUser(user));
  }

  async refresh(rawToken: string | undefined): Promise<IssuedSession> {
    if (!rawToken)
      throw new UnauthorizedException({
        code: 'NO_SESSION',
        message: 'No session.',
      });
    const record = await this.refreshTokens.findByHash(hashToken(rawToken));
    const now = new Date();
    if (!record)
      throw new UnauthorizedException({
        code: 'NO_SESSION',
        message: 'No session.',
      });
    if (record.revokedAt) {
      const age = now.getTime() - new Date(record.revokedAt).getTime();
      if (age < this.config.REFRESH_REUSE_GRACE_SECONDS * 1000) {
        // Two requests raced with the same cookie. The winner already rotated it: do not punish either.
        throw new UnauthorizedException({
          code: 'SESSION_RACE',
          message: 'Session was just refreshed.',
        });
      }
      await this.refreshTokens.revokeAllForUser(
        record.userId,
        now.toISOString(),
      );
      throw new UnauthorizedException({
        code: 'SESSION_REVOKED',
        message: 'This session was closed. Sign in again.',
      });
    }
    if (new Date(record.expiresAt) <= now)
      throw new UnauthorizedException({
        code: 'SESSION_EXPIRED',
        message: 'Your session expired.',
      });
    const user = await this.users.findById(record.userId);
    if (!user)
      throw new UnauthorizedException({
        code: 'NO_SESSION',
        message: 'No session.',
      });
    const rotated = await this.refreshTokens.revoke(
      record.id,
      now.toISOString(),
    );
    if (!rotated)
      throw new UnauthorizedException({
        code: 'SESSION_RACE',
        message: 'Session was just refreshed.',
      });
    return this.issue(toAuthUser(user));
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const record = await this.refreshTokens.findByHash(hashToken(rawToken));
    if (record)
      await this.refreshTokens.revoke(record.id, new Date().toISOString());
  }

  /** Verifies a Bearer access token and returns the user id it was issued for. */
  async verifyAccessToken(token: string): Promise<string | undefined> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: ['HS256'],
      });
      return typeof payload.sub === 'string' ? payload.sub : undefined;
    } catch {
      return undefined;
    }
  }

  private async issue(user: AuthUser): Promise<IssuedSession> {
    const accessToken = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime(`${this.config.ACCESS_TOKEN_TTL_SECONDS}s`)
      .sign(this.key);
    const refreshToken = randomBytes(32).toString('base64url');
    const created = new Date();
    await this.refreshTokens.insert({
      id: randomUUID(),
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(
        created.getTime() + this.config.REFRESH_TOKEN_TTL_DAYS * 86_400_000,
      ).toISOString(),
      revokedAt: null,
      createdAt: created.toISOString(),
    });
    return {
      user,
      accessToken,
      refreshToken,
      usage: await this.usage.forUser(user),
    };
  }
}
