import { Inject, Injectable, Module } from '@nestjs/common';
import type { DatabaseSync } from 'node:sqlite';
import type { AuthUser } from '../common/public.decorator.js';
import { CompositionsModule } from '../compositions/compositions.controller.js';
import { CompositionsRepository } from '../compositions/compositions.repository.js';
import { DATABASE, DatabaseModule } from '../database/database.module.js';
import { PlansModule, PlansService } from '../plans/plans.service.js';

export interface Usage {
  compositions: { used: number; limit: number };
  ai: { used: number; limit: number; resetsAt: string };
}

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

export const utcDay = (date = new Date()): string =>
  date.toISOString().slice(0, 10);

const nextUtcMidnight = (date = new Date()): string =>
  new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1),
  ).toISOString();

@Injectable()
export class UsageService {
  constructor(
    private readonly plans: PlansService,
    private readonly compositions: CompositionsRepository,
    private readonly ai: AiUsageRepository,
  ) {}

  async forUser(user: AuthUser): Promise<Usage> {
    const limits = this.plans.limitsFor(user.plan);
    return {
      compositions: {
        used: await this.compositions.countByUser(user.id),
        limit: limits.maxCompositions,
      },
      ai: {
        used: await this.ai.get(user.id, utcDay()),
        limit: limits.aiRequestsPerDay,
        resetsAt: nextUtcMidnight(),
      },
    };
  }

  /** Reserves one AI request for today, or returns false when the plan's daily quota is used. */
  consumeAi(user: AuthUser): Promise<boolean> {
    return this.ai.tryConsume(
      user.id,
      utcDay(),
      this.plans.limitsFor(user.plan).aiRequestsPerDay,
    );
  }

  refundAi(user: AuthUser): Promise<void> {
    return this.ai.refund(user.id, utcDay());
  }
}

@Module({
  imports: [DatabaseModule, PlansModule, CompositionsModule],
  providers: [
    UsageService,
    { provide: AiUsageRepository, useClass: SqliteAiUsageRepository },
  ],
  exports: [UsageService],
})
export class UsageModule {}
