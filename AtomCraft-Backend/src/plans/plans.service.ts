import { Inject, Injectable, Module } from '@nestjs/common';
import { PLANS } from '@atomcraft-studio/shared';
import type {
  PlanDefinition,
  PlanId,
  PlanLimits,
} from '@atomcraft-studio/shared';
import { APP_CONFIG, ConfigModule } from '../config/config.module.js';
import type { AppConfig } from '../config/app-config.js';

/** Plan definitions with the limits taken from configuration, so numbers live in one place. */
@Injectable()
export class PlansService {
  private readonly plans: Record<PlanId, PlanDefinition>;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    const limits: Record<PlanId, PlanLimits> = {
      free: {
        maxCompositions: config.FREE_MAX_COMPOSITIONS,
        aiRequestsPerDay: config.FREE_AI_REQUESTS_PER_DAY,
      },
      pro: {
        maxCompositions: config.PRO_MAX_COMPOSITIONS,
        aiRequestsPerDay: config.PRO_AI_REQUESTS_PER_DAY,
      },
    };
    this.plans = {
      free: withLimits(PLANS.free, limits.free),
      pro: withLimits(PLANS.pro, limits.pro),
    };
  }

  list(): PlanDefinition[] {
    return Object.values(this.plans);
  }

  limitsFor(plan: PlanId): PlanLimits {
    return this.plans[plan].limits;
  }
}

/** Copy of a plan whose limits, and the feature lines that mention them, match the configuration. */
function withLimits(plan: PlanDefinition, limits: PlanLimits): PlanDefinition {
  const features = plan.features.map((line) =>
    line
      .replace(
        /\d+ saved compositions/,
        `${limits.maxCompositions} saved compositions`,
      )
      .replace(
        /\d+ AI requests per day/,
        `${limits.aiRequestsPerDay} AI requests per day`,
      ),
  );
  return { ...plan, limits, features };
}

@Module({
  imports: [ConfigModule],
  providers: [PlansService],
  exports: [PlansService],
})
export class PlansModule {}
