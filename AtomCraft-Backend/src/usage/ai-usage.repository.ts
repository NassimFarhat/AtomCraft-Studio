import { Inject, Injectable } from '@nestjs/common';
import type { DatabaseSync } from 'node:sqlite';
import { DATABASE } from '../database/database.module.js';

/** AI usage counters, one row per user and UTC day. */
export abstract class AiUsageRepository {
  abstract get(userId: string, day: string): Promise<number>;
  /** Adds one request if the count is below `limit`. Returns false when the limit is reached. */
  abstract tryConsume(
    userId: string,
    day: string,
    limit: number,
  ): Promise<boolean>;
  abstract refund(userId: string, day: string): Promise<void>;
}

@Injectable()
export class SqliteAiUsageRepository extends AiUsageRepository {
  constructor(@Inject(DATABASE) private readonly db: DatabaseSync) {
    super();
  }

  async get(userId: string, day: string): Promise<number> {
    const row = this.db
      .prepare('SELECT count FROM ai_usage WHERE user_id = ? AND day = ?')
      .get(userId, day) as { count: number } | undefined;
    return row?.count ?? 0;
  }

  async tryConsume(
    userId: string,
    day: string,
    limit: number,
  ): Promise<boolean> {
    this.db
      .prepare(
        'INSERT OR IGNORE INTO ai_usage (user_id, day, count) VALUES (?, ?, 0)',
      )
      .run(userId, day);
    const result = this.db
      .prepare(
        'UPDATE ai_usage SET count = count + 1 WHERE user_id = ? AND day = ? AND count < ?',
      )
      .run(userId, day, limit);
    return Number(result.changes) > 0;
  }

  async refund(userId: string, day: string): Promise<void> {
    this.db
      .prepare(
        'UPDATE ai_usage SET count = count - 1 WHERE user_id = ? AND day = ? AND count > 0',
      )
      .run(userId, day);
  }
}
