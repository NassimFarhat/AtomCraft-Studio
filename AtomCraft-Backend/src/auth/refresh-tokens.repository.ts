import { Inject, Injectable } from '@nestjs/common';
import type { DatabaseSync } from 'node:sqlite';
import { DATABASE } from '../database/database.module.js';

export interface RefreshTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  revokedAt: string | null;
}

export abstract class RefreshTokensRepository {
  abstract insert(
    record: RefreshTokenRecord & { createdAt: string },
  ): Promise<void>;
  abstract findByHash(
    tokenHash: string,
  ): Promise<RefreshTokenRecord | undefined>;
  /** Returns true only for the request that successfully consumes this refresh token. */
  abstract revoke(id: string, at: string): Promise<boolean>;
  abstract revokeAllForUser(userId: string, at: string): Promise<void>;
}

type Row = {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
};

@Injectable()
export class SqliteRefreshTokensRepository extends RefreshTokensRepository {
  constructor(@Inject(DATABASE) private readonly db: DatabaseSync) {
    super();
  }

  async insert(
    record: RefreshTokenRecord & { createdAt: string },
  ): Promise<void> {
    this.db
      .prepare(
        'INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, revoked_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)',
      )
      .run(
        record.id,
        record.userId,
        record.tokenHash,
        record.expiresAt,
        record.createdAt,
      );
  }

  async findByHash(tokenHash: string): Promise<RefreshTokenRecord | undefined> {
    const row = this.db
      .prepare('SELECT * FROM refresh_tokens WHERE token_hash = ?')
      .get(tokenHash) as Row | undefined;
    return (
      row && {
        id: row.id,
        userId: row.user_id,
        tokenHash: row.token_hash,
        expiresAt: row.expires_at,
        revokedAt: row.revoked_at,
      }
    );
  }

  async revoke(id: string, at: string): Promise<boolean> {
    const result = this.db
      .prepare(
        'UPDATE refresh_tokens SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL',
      )
      .run(at, id);
    return Number(result.changes) > 0;
  }

  async revokeAllForUser(userId: string, at: string): Promise<void> {
    this.db
      .prepare(
        'UPDATE refresh_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL',
      )
      .run(at, userId);
  }
}
