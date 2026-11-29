import { PrismaUsersRepository } from '../database/prisma-repositories.js';
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Inject,
  Module,
  NotFoundException,
  Patch,
} from '@nestjs/common';
import { z } from 'zod';
import { PLAN_IDS } from '@atomcraft-studio/shared';
import type { PlanId } from '@atomcraft-studio/shared';
import { APP_CONFIG, ConfigModule } from '../config/config.module.js';
import type { AppConfig } from '../config/app-config.js';
import { CurrentUser } from '../common/public.decorator.js';
import type { AuthUser } from '../common/public.decorator.js';
import { DatabaseModule, repository } from '../database/database.module.js';
import { UsageModule, UsageService } from '../usage/usage.service.js';
import { SqliteUsersRepository, UsersRepository } from './users.repository.js';
import { UsersService, toAuthUser } from './users.service.js';

const planSchema = z.object({
  plan: z.enum(PLAN_IDS as [PlanId, ...PlanId[]]),
});

@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly usage: UsageService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Get('me')
  async me(@CurrentUser() user: AuthUser) {
    return { user, usage: await this.usage.forUser(user) };
  }

  /**
   * Demo upgrade: changes the plan and its limits. No payment exists in this project.
   * Moving to Free keeps saved compositions; the user just cannot add more until under the limit.
   */
  @Patch('me/plan')
  async changePlan(
    @CurrentUser() user: AuthUser,
    @Body({ schema: planSchema }) body: z.infer<typeof planSchema>,
  ) {
    if (this.config.NODE_ENV === 'production')
      throw new ForbiddenException({
        code: 'DEMO_PLAN_SWITCH_DISABLED',
        message: 'Plan changes require a verified billing subscription.',
      });
    const updated = await this.users.changePlan(user.id, body.plan);
    if (!updated)
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'User not found.',
      });
    const next = toAuthUser(updated);
    return { user: next, usage: await this.usage.forUser(next) };
  }
}

@Module({
  imports: [ConfigModule, DatabaseModule, UsageModule],
  controllers: [UsersController],
  providers: [
    UsersService,
    repository(UsersRepository, SqliteUsersRepository, PrismaUsersRepository),
  ],
  exports: [UsersService],
})
export class UsersModule {}
