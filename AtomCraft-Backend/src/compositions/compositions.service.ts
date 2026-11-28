import { randomUUID } from 'node:crypto';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { formatIssues, getRegistry, validateComposition } from '@atomcraft-studio/shared';
import type { Composition } from '@atomcraft-studio/shared';
import type { AuthUser } from '../common/public.decorator.js';
import { PlansService } from '../plans/plans.service.js';
import { CompositionsRepository } from './compositions.repository.js';
import type { CompositionRecord } from './compositions.repository.js';

export interface CompositionSummary {
  id: string;
  name: string;
  updatedAt: string;
}

export interface SavedComposition extends CompositionSummary {
  composition: Composition;
}

const registry = getRegistry();

const summarize = (record: CompositionRecord): CompositionSummary => ({ id: record.id, name: record.name, updatedAt: record.updatedAt });
const present = (record: CompositionRecord): SavedComposition => ({ ...summarize(record), composition: record.composition });

/** The same validator the frontend and the AI use decides what may be stored. */
function assertValid(composition: unknown): asserts composition is Composition {
  const result = validateComposition(composition, registry);
  if (!result.ok) {
    throw new BadRequestException({
      code: 'INVALID_COMPOSITION',
      message: `The composition is not valid. ${formatIssues(result.issues.slice(0, 3))}`,
      details: result.issues.slice(0, 20),
    });
  }
}

@Injectable()
export class CompositionsService {
  constructor(
    private readonly repository: CompositionsRepository,
    private readonly plans: PlansService,
  ) {}

  list(user: AuthUser): CompositionSummary[] {
    return this.repository.listByUser(user.id).map(summarize);
  }

  get(user: AuthUser, id: string): SavedComposition {
    return present(this.owned(user, id));
  }

  create(user: AuthUser, input: { name: string; composition: unknown }): SavedComposition {
    const limit = this.plans.limitsFor(user.plan).maxCompositions;
    if (this.repository.countByUser(user.id) >= limit) {
      throw new ForbiddenException({
        code: 'PLAN_LIMIT',
        message: `Your ${user.plan} plan keeps up to ${limit} saved compositions.`,
        details: { limit: 'compositions', max: limit },
      });
    }
    assertValid(input.composition);
    const now = new Date().toISOString();
    return present(
      this.repository.insert({ id: randomUUID(), userId: user.id, name: input.name, composition: input.composition, createdAt: now, updatedAt: now }),
    );
  }

  update(user: AuthUser, id: string, changes: { name?: string; composition?: unknown }): SavedComposition {
    if (changes.composition !== undefined) assertValid(changes.composition);
    const updated = this.repository.updateOwned(user.id, id, {
      ...(changes.name !== undefined ? { name: changes.name } : {}),
      ...(changes.composition !== undefined ? { composition: changes.composition as Composition } : {}),
      updatedAt: new Date().toISOString(),
    });
    if (!updated) throw this.notFound();
    return present(updated);
  }

  remove(user: AuthUser, id: string): void {
    if (!this.repository.deleteOwned(user.id, id)) throw this.notFound();
  }

  /** Another user's composition looks exactly like a missing one: 404, never 403. */
  private owned(user: AuthUser, id: string): CompositionRecord {
    const record = this.repository.findOwned(user.id, id);
    if (!record) throw this.notFound();
    return record;
  }

  private notFound(): NotFoundException {
    return new NotFoundException({ code: 'NOT_FOUND', message: 'Composition not found.' });
  }
}
