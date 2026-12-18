import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  activateProviderUnlockSchema,
  type AdminPointLedger,
  adminPointLedgerSchema,
  type PointLookup,
  pointLookupSchema,
  type PointReversal,
  pointReversalSchema,
  uuidSchema,
  type ActivateProviderUnlock,
  type PointsSummary,
  pointsSummarySchema,
  type ProviderUnlock,
  providerUnlocksSchema,
} from '@bora-marca/contracts';

import { ZodPipe } from '../../common/zod.pipe.js';
import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../common/openapi.js';
import { CurrentActor, RequireAdminRoles } from '../auth/auth.decorators.js';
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

@ApiTags('admin')
@Controller('admin')
@RequireAdminRoles('admin')
@ApiErrors(401, 403)
export class AdminPointsController {
  constructor(@Inject(GamificationService) private readonly service: GamificationService) {}

  @Post('point-lookups')
  @HttpCode(200)
  @ApiOperation({ summary: 'Extrato de pontos de uma conta, pelo e-mail (no corpo).' })
  @ApiJsonBody(pointLookupSchema)
  @ApiJsonResponse(200, adminPointLedgerSchema)
  @ApiErrors(422)
  lookup(@Body(new ZodPipe(pointLookupSchema)) body: PointLookup): Promise<AdminPointLedger> {
    return this.service.adminLedger(body.userEmail);
  }

  @Post('point-reversals')
  @HttpCode(200)
  @ApiOperation({ summary: 'Estorna um lançamento de pontos, com motivo.' })
  @ApiJsonBody(pointReversalSchema)
  @ApiJsonResponse(200, adminPointLedgerSchema)
  @ApiErrors(404, 409, 422)
  reverse(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(pointReversalSchema)) body: PointReversal,
  ): Promise<AdminPointLedger> {
    return this.service.reverse(actor, body);
  }
}
