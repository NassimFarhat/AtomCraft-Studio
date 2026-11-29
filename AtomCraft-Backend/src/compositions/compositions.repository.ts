import { Inject, Injectable } from '@nestjs/common';
import type { DatabaseSync } from 'node:sqlite';
import type { Composition } from '@atomcraft-studio/shared';
import { DATABASE } from '../database/database.module.js';

export interface CompositionRecord {
  id: string;
  userId: string;
  name: string;
  composition: Composition;
  createdAt: string;
  updatedAt: string;
}

/**
 * Every method takes the owner's id and filters by it, so there is no way to read or change
 * another user's composition through this class: ownership is part of the query, not a check
 * somebody has to remember.
 */
export abstract class CompositionsRepository {
  abstract listByUser(userId: string): Promise<CompositionRecord[]>;
  abstract countByUser(userId: string): Promise<number>;
  abstract findOwned(
    userId: string,
    id: string,
  ): Promise<CompositionRecord | undefined>;
  abstract insert(record: CompositionRecord): Promise<CompositionRecord>;
  /** Insert only if the owner is still below their plan limit, atomically. */
  abstract insertIfBelowLimit(
    record: CompositionRecord,
    limit: number,
  ): Promise<CompositionRecord | undefined>;
  abstract updateOwned(
    userId: string,
    id: string,
    changes: { name?: string; composition?: Composition; updatedAt: string },
  ): Promise<CompositionRecord | undefined>;
  abstract deleteOwned(userId: string, id: string): Promise<boolean>;
}

type Row = {
  id: string;
  user_id: string;
  name: string;
  data: string;
  created_at: string;
  updated_at: string;
};

const toRecord = (row: Row): CompositionRecord => ({
  id: row.id,
  userId: row.user_id,
  name: row.name,
  composition: JSON.parse(row.data) as Composition,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const insertSqliteRecord = (db: DatabaseSync, record: CompositionRecord) => {
  db.prepare(
    'INSERT INTO compositions (id, user_id, name, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(
    record.id,
    record.userId,
    record.name,
    JSON.stringify(record.composition),
    record.createdAt,
    record.updatedAt,
  );
};

@Injectable()
export class SqliteCompositionsRepository extends CompositionsRepository {
  constructor(@Inject(DATABASE) private readonly db: DatabaseSync) {
    super();
  }

  async listByUser(userId: string): Promise<CompositionRecord[]> {
    const rows = this.db
      .prepare(
        'SELECT * FROM compositions WHERE user_id = ? ORDER BY updated_at DESC',
      )
      .all(userId) as Row[];
    return rows.map(toRecord);
  }

  async countByUser(userId: string): Promise<number> {
    const row = this.db
      .prepare('SELECT COUNT(*) AS n FROM compositions WHERE user_id = ?')
      .get(userId) as { n: number };
    return row.n;
  }

  async findOwned(
    userId: string,
    id: string,
  ): Promise<CompositionRecord | undefined> {
    const row = this.db
      .prepare('SELECT * FROM compositions WHERE id = ? AND user_id = ?')
      .get(id, userId) as Row | undefined;
    return row && toRecord(row);
  }

  async insert(record: CompositionRecord): Promise<CompositionRecord> {
    insertSqliteRecord(this.db, record);
    return record;
  }

  async insertIfBelowLimit(
    record: CompositionRecord,
    limit: number,
  ): Promise<CompositionRecord | undefined> {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const count = this.db
        .prepare('SELECT COUNT(*) AS n FROM compositions WHERE user_id = ?')
        .get(record.userId) as { n: number };
      if (count.n >= limit) {
        this.db.exec('ROLLBACK');
        return undefined;
      }
      insertSqliteRecord(this.db, record);
      this.db.exec('COMMIT');
      return record;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  async updateOwned(
    userId: string,
    id: string,
    changes: { name?: string; composition?: Composition; updatedAt: string },
  ): Promise<CompositionRecord | undefined> {
    const current = await this.findOwned(userId, id);
    if (!current) return undefined;
    this.db
      .prepare(
        'UPDATE compositions SET name = ?, data = ?, updated_at = ? WHERE id = ? AND user_id = ?',
      )
      .run(
        changes.name ?? current.name,
        JSON.stringify(changes.composition ?? current.composition),
        changes.updatedAt,
        id,
        userId,
      );
    return this.findOwned(userId, id);
  }

  async deleteOwned(userId: string, id: string): Promise<boolean> {
    const result = this.db
      .prepare('DELETE FROM compositions WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return Number(result.changes) > 0;
  }
}
