import { z } from 'zod';

/**
 * All configuration comes from environment variables, validated once at startup.
 * A missing or invalid value stops the app with a readable message instead of failing later.
 */
const positiveInt = (fallback: number) =>
  z.coerce.number().int().positive().default(fallback);

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: positiveInt(3000),
  /** The only browser origin allowed by CORS. */
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),
  /** HS256 signing key. At least 32 characters: generate one with `openssl rand -base64 32`. */
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  ACCESS_TOKEN_TTL_SECONDS: positiveInt(900),
  REFRESH_TOKEN_TTL_DAYS: positiveInt(7),
  /** A just-rotated refresh token reused within this window is a race (two tabs, a retry), not theft. */
  REFRESH_REUSE_GRACE_SECONDS: z.coerce.number().int().min(0).default(10),
  /** PostgreSQL connection string. When set, PostgreSQL (Prisma) is used instead of SQLite. */
  DATABASE_URL: z.string().optional(),
  /** SQLite file, or `:memory:`. */
  DATABASE_PATH: z.string().default('./data/atomcraft.db'),

  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
  AI_REQUEST_TIMEOUT_MS: positiveInt(30_000),
  /** Short-term rate limit for POST /ai/compose, per client. */
  AI_THROTTLE_LIMIT: positiveInt(10),
  AI_THROTTLE_TTL_MS: positiveInt(60_000),
  /** Default throttle for every other route. */
  THROTTLE_LIMIT: positiveInt(120),
  THROTTLE_TTL_MS: positiveInt(60_000),
  /** Throttle for sign in and register, per client. */
  AUTH_THROTTLE_LIMIT: positiveInt(10),

  FREE_MAX_COMPOSITIONS: positiveInt(5),
  FREE_AI_REQUESTS_PER_DAY: positiveInt(5),
  PRO_MAX_COMPOSITIONS: positiveInt(100),
  PRO_AI_REQUESTS_PER_DAY: positiveInt(100),
});

export type AppConfig = z.infer<typeof envSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('\n  ');
    throw new Error(`Invalid environment configuration:\n  ${problems}`);
  }
  return result.data;
}
