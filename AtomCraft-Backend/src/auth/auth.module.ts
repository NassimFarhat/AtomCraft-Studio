import { PrismaRefreshTokensRepository } from '../database/prisma-repositories.js';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '../config/config.module.js';
import { DatabaseModule, repository } from '../database/database.module.js';
import { UsageModule } from '../usage/usage.service.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import {
  RefreshTokensRepository,
  SqliteRefreshTokensRepository,
} from './refresh-tokens.repository.js';

@Module({
  imports: [ConfigModule, DatabaseModule, UsersModule, UsageModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    repository(
      RefreshTokensRepository,
      SqliteRefreshTokensRepository,
      PrismaRefreshTokensRepository,
    ),
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AuthModule {}
