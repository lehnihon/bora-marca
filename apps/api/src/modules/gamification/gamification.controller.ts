import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  activateProviderUnlockSchema,
  uuidSchema,
  type ActivateProviderUnlock,
  type PointsSummary,
  pointsSummarySchema,
  type ProviderUnlock,
  providerUnlocksSchema,
} from '@bora-marca/contracts';

import { ZodPipe } from '../../common/zod.pipe.js';
import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../common/openapi.js';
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

  @Get('/unlocks')
  @ApiOperation({ summary: 'Liberações temporárias de fornecedor da própria conta.' })
  @ApiJsonResponse(200, providerUnlocksSchema)
  unlocks(@CurrentActor() actor: Actor): Promise<ProviderUnlock[]> {
    return this.service.unlocks(actor);
  }

  @Post('/unlocks/:id/activate')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Ativa 2 fotos extras por 7 dias em um negócio que a conta administra.',
  })
  @ApiJsonBody(activateProviderUnlockSchema)
  @ApiErrors(404, 409, 422)
  activate(
    @CurrentActor() actor: Actor,
    @Param('id', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(activateProviderUnlockSchema)) body: ActivateProviderUnlock,
  ) {
    return this.service.activateUnlock(actor, id, body);
  }
}
