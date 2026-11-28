import { Body, Controller, HttpCode, Module, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { CurrentUser } from '../common/public.decorator.js';
import type { AuthUser } from '../common/public.decorator.js';
import { ConfigModule } from '../config/config.module.js';
import { UsageModule } from '../usage/usage.service.js';
import { AiService } from './ai.service.js';
import type { ComposeRequest } from './ai.service.js';
import { GeminiClient, GoogleGeminiClient } from './gemini.client.js';

const composeSchema = z
  .object({
    mode: z.enum(['generate', 'modify', 'explain']),
    prompt: z.string().trim().min(1).max(1500),
    composition: z.record(z.string(), z.unknown()).optional(),
    selectedNodeId: z.string().max(40).optional(),
  })
  .strict();

/** Read at request time so tests and deployments can tune it through the environment. */
const aiLimit = () => Number(process.env.AI_THROTTLE_LIMIT ?? 10);
const aiTtl = () => Number(process.env.AI_THROTTLE_TTL_MS ?? 60_000);

@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Throttle({ default: { limit: aiLimit, ttl: aiTtl } })
  @Post('compose')
  @HttpCode(200)
  compose(
    @CurrentUser() user: AuthUser,
    @Body({ schema: composeSchema }) body: z.infer<typeof composeSchema>,
  ) {
    return this.ai.compose(user, body as unknown as ComposeRequest);
  }
}

@Module({
  imports: [ConfigModule, UsageModule],
  controllers: [AiController],
  providers: [
    AiService,
    { provide: GeminiClient, useClass: GoogleGeminiClient },
  ],
})
export class AiModule {}
