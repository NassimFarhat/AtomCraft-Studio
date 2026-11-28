import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { createObserveModule } from '@nestjs/observe';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AiModule } from './ai/ai.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CompositionsModule } from './compositions/compositions.controller.js';
import { APP_CONFIG, ConfigModule } from './config/config.module.js';
import type { AppConfig } from './config/app-config.js';
import { PlansHttpModule } from './plans/plans.controller.js';
import { UsersModule } from './users/users.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Telemetry stays off until OBSERVE_APP_KEY is set. Logs here never contain prompts or tokens.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'atom-craft-backend',
    }),
    ConfigModule,
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => [
        { limit: config.THROTTLE_LIMIT, ttl: config.THROTTLE_TTL_MS },
      ],
    }),
    AuthModule,
    UsersModule,
    PlansHttpModule,
    CompositionsModule,
    AiModule,
  ],
  // Registered as a provider plus an alias so tests can override the throttler.
  providers: [
    ThrottlerGuard,
    { provide: APP_GUARD, useExisting: ThrottlerGuard },
  ],
})
export class AppModule {}
