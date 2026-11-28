import { PrismaCompositionsRepository } from '../database/prisma-repositories.js';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Module,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser } from '../common/public.decorator.js';
import type { AuthUser } from '../common/public.decorator.js';
import { DatabaseModule, repository } from '../database/database.module.js';
import { PlansModule } from '../plans/plans.service.js';
import {
  CompositionsRepository,
  SqliteCompositionsRepository,
} from './compositions.repository.js';
import { CompositionsService } from './compositions.service.js';

const name = z.string().trim().min(1).max(80);
// The composition's content is checked by the shared validator in the service; here it only has to exist.
const composition = z.record(z.string(), z.unknown());

const createSchema = z.object({ name, composition });
const updateSchema = z
  .object({ name: name.optional(), composition: composition.optional() })
  .refine((v) => v.name !== undefined || v.composition !== undefined, {
    message: 'Send a name, a composition or both.',
  });
const idSchema = z.string().uuid();

@Controller('compositions')
export class CompositionsController {
  constructor(private readonly compositions: CompositionsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.compositions.list(user);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createSchema }) body: z.infer<typeof createSchema>,
  ) {
    return this.compositions.create(user, body);
  }

  @Get(':id')
  get(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.compositions.get(user, id);
  }

  @Put(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: updateSchema }) body: z.infer<typeof updateSchema>,
  ) {
    return this.compositions.update(user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: idSchema }) id: string,
  ): Promise<void> {
    return this.compositions.remove(user, id);
  }
}

@Module({
  imports: [DatabaseModule, PlansModule],
  controllers: [CompositionsController],
  providers: [
    CompositionsService,
    repository(
      CompositionsRepository,
      SqliteCompositionsRepository,
      PrismaCompositionsRepository,
    ),
  ],
  exports: [CompositionsRepository],
})
export class CompositionsModule {}
