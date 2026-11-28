import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { Inject, Injectable, Module, Optional } from '@nestjs/common';
import type { OnApplicationShutdown, Provider, Type } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { APP_CONFIG, ConfigModule } from '../config/config.module.js';
import type { AppConfig } from '../config/app-config.js';

/**
 * Persistence has two drivers behind the same repository classes:
 *  - PostgreSQL through Prisma, when DATABASE_URL is set (production);
 *  - SQLite through Node's built-in `node:sqlite` otherwise (development and tests, no server needed).
 * Feature modules pick their repository class with `repository(...)`.
 */
export const DATABASE = Symbol('DATABASE');
export const PRISMA = Symbol('PRISMA');

/** True when the app should use PostgreSQL. Read when the modules are defined. */
export const usePostgres = (): boolean => Boolean(process.env.DATABASE_URL);

export const repository = <T>(
  token: abstract new (...args: never[]) => T,
  sqlite: Type<T>,
  postgres: Type<T>,
): Provider => ({
  provide: token,
  useClass: usePostgres() ? postgres : sqlite,
});

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    plan TEXT NOT NULL DEFAULT 'free',
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS refresh_tokens (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS compositions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    data TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS compositions_user ON compositions(user_id, updated_at DESC);
  CREATE TABLE IF NOT EXISTS ai_usage (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, day)
  );
`;

export function openDatabase(path: string): DatabaseSync {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const { DatabaseSync: Sqlite } = process.getBuiltinModule('node:sqlite');
  const db = new Sqlite(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  // Hand out closures, not the DatabaseSync itself: tracing libraries (NestJS Observe) wrap provider
  // instances, and a wrapped DatabaseSync fails with "Illegal invocation" because its methods need the real object.
  return {
    prepare: (sql: string) => db.prepare(sql),
    exec: (sql: string) => db.exec(sql),
    close: () => db.close(),
    get isOpen() {
      return db.isOpen;
    },
  } as unknown as DatabaseSync;
}

@Injectable()
export class DatabaseLifecycle implements OnApplicationShutdown {
  constructor(
    @Optional() @Inject(DATABASE) private readonly sqlite?: DatabaseSync,
    @Optional() @Inject(PRISMA) private readonly prisma?: PrismaClient,
  ) {}

  async onApplicationShutdown(): Promise<void> {
    if (this.sqlite?.isOpen) this.sqlite.close();
    await this.prisma?.$disconnect();
  }
}

const driverProviders: Provider[] = usePostgres()
  ? [
      {
        provide: PRISMA,
        inject: [APP_CONFIG],
        useFactory: (config: AppConfig) =>
          new PrismaClient({
            adapter: new PrismaPg({
              connectionString: config.DATABASE_URL as string,
            }),
          }),
      },
    ]
  : [
      {
        provide: DATABASE,
        inject: [APP_CONFIG],
        useFactory: (config: AppConfig) => openDatabase(config.DATABASE_PATH),
      },
    ];

@Module({
  imports: [ConfigModule],
  providers: [...driverProviders, DatabaseLifecycle],
  exports: usePostgres() ? [PRISMA] : [DATABASE],
})
export class DatabaseModule {}
