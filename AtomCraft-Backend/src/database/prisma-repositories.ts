import { Inject, Injectable } from '@nestjs/common';
import type { Composition, PlanId } from '@atomcraft-studio/shared';
import { RefreshTokensRepository } from '../auth/refresh-tokens.repository.js';
import type { RefreshTokenRecord } from '../auth/refresh-tokens.repository.js';
import { CompositionsRepository } from '../compositions/compositions.repository.js';
import type { CompositionRecord } from '../compositions/compositions.repository.js';
import { AiUsageRepository } from '../usage/ai-usage.repository.js';
import { UsersRepository } from '../users/users.repository.js';
import type { UserRecord } from '../users/users.repository.js';
import { PRISMA } from './database.module.js';
import type { PrismaClient } from '../generated/prisma/client.js';

/**
 * PostgreSQL implementations of the repository classes, used when DATABASE_URL is set.
 * They mirror the SQLite ones: ownership is part of every composition query.
 */
type UserRow = {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  plan: string;
  createdAt: Date;
};
const toUser = (row: UserRow): UserRecord => ({
  ...row,
  plan: row.plan as PlanId,
  createdAt: row.createdAt.toISOString(),
});

@Injectable()
export class PrismaUsersRepository extends UsersRepository {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {
    super();
  }

  async create(user: UserRecord): Promise<UserRecord> {
    const row = await this.prisma.user.create({
      data: { ...user, createdAt: new Date(user.createdAt) },
    });
    return toUser(row);
  }

  async findById(id: string): Promise<UserRecord | undefined> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? toUser(row) : undefined;
  }

  async findByEmail(email: string): Promise<UserRecord | undefined> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row ? toUser(row) : undefined;
  }

  async setPlan(id: string, plan: PlanId): Promise<UserRecord | undefined> {
    const result = await this.prisma.user.updateMany({
      where: { id },
      data: { plan },
    });
    return result.count ? this.findById(id) : undefined;
  }
}

type CompositionRow = {
  id: string;
  userId: string;
  name: string;
  data: unknown;
  createdAt: Date;
  updatedAt: Date;
};
const toComposition = (row: CompositionRow): CompositionRecord => ({
  id: row.id,
  userId: row.userId,
  name: row.name,
  composition: row.data as Composition,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

@Injectable()
export class PrismaCompositionsRepository extends CompositionsRepository {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {
    super();
  }

  async listByUser(userId: string): Promise<CompositionRecord[]> {
    const rows = await this.prisma.composition.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map(toComposition);
  }

  countByUser(userId: string): Promise<number> {
    return this.prisma.composition.count({ where: { userId } });
  }

  async findOwned(
    userId: string,
    id: string,
  ): Promise<CompositionRecord | undefined> {
    const row = await this.prisma.composition.findFirst({
      where: { id, userId },
    });
    return row ? toComposition(row) : undefined;
  }

  async insert(record: CompositionRecord): Promise<CompositionRecord> {
    const row = await this.prisma.composition.create({
      data: {
        id: record.id,
        userId: record.userId,
        name: record.name,
        data: record.composition as unknown as object,
        createdAt: new Date(record.createdAt),
        updatedAt: new Date(record.updatedAt),
      },
    });
    return toComposition(row);
  }

  async insertIfBelowLimit(
    record: CompositionRecord,
    limit: number,
  ): Promise<CompositionRecord | undefined> {
    return this.prisma.$transaction(
      async (tx) => {
        // Serialize creates for one account; then count rows committed by earlier transactions.
        await tx.$queryRaw`SELECT id FROM users WHERE id = ${record.userId} FOR UPDATE`;
        const count = await tx.composition.count({
          where: { userId: record.userId },
        });
        if (count >= limit) return undefined;
        const row = await tx.composition.create({
          data: {
            id: record.id,
            userId: record.userId,
            name: record.name,
            data: record.composition as unknown as object,
            createdAt: new Date(record.createdAt),
            updatedAt: new Date(record.updatedAt),
          },
        });
        return toComposition(row);
      },
      { isolationLevel: 'ReadCommitted' },
    );
  }

  async updateOwned(
    userId: string,
    id: string,
    changes: { name?: string; composition?: Composition; updatedAt: string },
  ): Promise<CompositionRecord | undefined> {
    const result = await this.prisma.composition.updateMany({
      where: { id, userId },
      data: {
        ...(changes.name !== undefined ? { name: changes.name } : {}),
        ...(changes.composition !== undefined
          ? { data: changes.composition as unknown as object }
          : {}),
        updatedAt: new Date(changes.updatedAt),
      },
    });
    return result.count ? this.findOwned(userId, id) : undefined;
  }

  async deleteOwned(userId: string, id: string): Promise<boolean> {
    const result = await this.prisma.composition.deleteMany({
      where: { id, userId },
    });
    return result.count > 0;
  }
}

@Injectable()
export class PrismaRefreshTokensRepository extends RefreshTokensRepository {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {
    super();
  }

  async insert(
    record: RefreshTokenRecord & { createdAt: string },
  ): Promise<void> {
    await this.prisma.refreshToken.create({
      data: {
        id: record.id,
        userId: record.userId,
        tokenHash: record.tokenHash,
        expiresAt: new Date(record.expiresAt),
        createdAt: new Date(record.createdAt),
      },
    });
  }

  async findByHash(tokenHash: string): Promise<RefreshTokenRecord | undefined> {
    const row = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });
    return row
      ? {
          id: row.id,
          userId: row.userId,
          tokenHash: row.tokenHash,
          expiresAt: row.expiresAt.toISOString(),
          revokedAt: row.revokedAt?.toISOString() ?? null,
        }
      : undefined;
  }

  async revoke(id: string, at: string): Promise<boolean> {
    const result = await this.prisma.refreshToken.updateMany({
      where: { id, revokedAt: null },
      data: { revokedAt: new Date(at) },
    });
    return result.count > 0;
  }

  async revokeAllForUser(userId: string, at: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date(at) },
    });
  }
}

@Injectable()
export class PrismaAiUsageRepository extends AiUsageRepository {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaClient) {
    super();
  }

  async get(userId: string, day: string): Promise<number> {
    const row = await this.prisma.aiUsage.findUnique({
      where: { userId_day: { userId, day } },
    });
    return row?.count ?? 0;
  }

  async tryConsume(
    userId: string,
    day: string,
    limit: number,
  ): Promise<boolean> {
    await this.prisma.aiUsage.upsert({
      where: { userId_day: { userId, day } },
      create: { userId, day, count: 0 },
      update: {},
    });
    const result = await this.prisma.aiUsage.updateMany({
      where: { userId, day, count: { lt: limit } },
      data: { count: { increment: 1 } },
    });
    return result.count > 0;
  }

  async refund(userId: string, day: string): Promise<void> {
    await this.prisma.aiUsage.updateMany({
      where: { userId, day, count: { gt: 0 } },
      data: { count: { decrement: 1 } },
    });
  }
}
