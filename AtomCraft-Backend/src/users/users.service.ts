import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable } from '@nestjs/common';
import type { PlanId } from '@atomcraft-studio/shared';
import type { AuthUser } from '../common/public.decorator.js';
import { UsersRepository } from './users.repository.js';
import type { UserRecord } from './users.repository.js';

/** Public view of a user: never includes the password hash. */
export const toAuthUser = (user: UserRecord): AuthUser => ({
  id: user.id,
  email: user.email,
  displayName: user.displayName,
  plan: user.plan,
  createdAt: user.createdAt,
});

@Injectable()
export class UsersService {
  constructor(private readonly repository: UsersRepository) {}

  async create(input: {
    email: string;
    displayName: string;
    passwordHash: string;
  }): Promise<UserRecord> {
    const email = input.email.trim().toLowerCase();
    if (await this.repository.findByEmail(email))
      throw new ConflictException({
        code: 'EMAIL_TAKEN',
        message: 'An account with this email already exists.',
      });
    return this.repository.create({
      id: randomUUID(),
      email,
      displayName: input.displayName.trim(),
      passwordHash: input.passwordHash,
      plan: 'free',
      createdAt: new Date().toISOString(),
    });
  }

  findById(id: string): Promise<UserRecord | undefined> {
    return this.repository.findById(id);
  }

  findByEmail(email: string): Promise<UserRecord | undefined> {
    return this.repository.findByEmail(email.trim().toLowerCase());
  }

  changePlan(id: string, plan: PlanId): Promise<UserRecord | undefined> {
    return this.repository.setPlan(id, plan);
  }
}
