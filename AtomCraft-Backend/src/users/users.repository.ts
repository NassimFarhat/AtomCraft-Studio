import { Inject, Injectable } from '@nestjs/common';
import type { DatabaseSync } from 'node:sqlite';
import type { PlanId } from '@atomcraft-studio/shared';
import { DATABASE } from '../database/database.module.js';

export interface UserRecord {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  plan: PlanId;
  createdAt: string;
}

/** What the rest of the app may ask of user storage. Implementations decide how. */
export abstract class UsersRepository {
  abstract create(user: UserRecord): Promise<UserRecord>;
  abstract findById(id: string): Promise<UserRecord | undefined>;
  abstract findByEmail(email: string): Promise<UserRecord | undefined>;
  abstract setPlan(id: string, plan: PlanId): Promise<UserRecord | undefined>;
}

type UserRow = {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  plan: PlanId;
  created_at: string;
};

const toRecord = (row: UserRow): UserRecord => ({
  id: row.id,
  email: row.email,
  displayName: row.display_name,
  passwordHash: row.password_hash,
  plan: row.plan,
  createdAt: row.created_at,
});

@Injectable()
export class SqliteUsersRepository extends UsersRepository {
  constructor(@Inject(DATABASE) private readonly db: DatabaseSync) {
    super();
  }

  async create(user: UserRecord): Promise<UserRecord> {
    this.db
      .prepare(
        'INSERT INTO users (id, email, display_name, password_hash, plan, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(
        user.id,
        user.email,
        user.displayName,
        user.passwordHash,
        user.plan,
        user.createdAt,
      );
    return user;
  }

  async findById(id: string): Promise<UserRecord | undefined> {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as
      UserRow | undefined;
    return row && toRecord(row);
  }

  async findByEmail(email: string): Promise<UserRecord | undefined> {
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as UserRow | undefined;
    return row && toRecord(row);
  }

  async setPlan(id: string, plan: PlanId): Promise<UserRecord | undefined> {
    this.db.prepare('UPDATE users SET plan = ? WHERE id = ?').run(plan, id);
    return this.findById(id);
  }
}
