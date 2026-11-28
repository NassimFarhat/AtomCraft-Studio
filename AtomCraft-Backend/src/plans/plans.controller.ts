import { Controller, Get, Module } from '@nestjs/common';
import { Public } from '../common/public.decorator.js';
import { PlansModule, PlansService } from './plans.service.js';

@Controller('plans')
export class PlansController {
  constructor(private readonly plans: PlansService) {}

  /** Public: the pricing page shows plans to visitors who are not signed in. */
  @Public()
  @Get()
  list() {
    return this.plans.list();
  }
}

@Module({ imports: [PlansModule], controllers: [PlansController] })
export class PlansHttpModule {}
