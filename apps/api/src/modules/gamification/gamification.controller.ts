import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { type PointsSummary, pointsSummarySchema } from '@bora-marca/contracts';

import { ApiErrors, ApiJsonResponse } from '../../common/openapi.js';
import { CurrentActor } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { GamificationService } from './gamification.service.js';

@ApiTags('gamification')
@Controller('me/points')
@ApiErrors(401)
export class GamificationController {
  constructor(@Inject(GamificationService) private readonly service: GamificationService) {}

  @Get()
  @ApiOperation({ summary: 'Pontos, nível e os últimos 50 lançamentos da própria conta.' })
  @ApiJsonResponse(200, pointsSummarySchema)
  summary(@CurrentActor() actor: Actor): Promise<PointsSummary> {
    return this.service.summary(actor);
  }
}
