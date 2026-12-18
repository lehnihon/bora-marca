import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AdminPromotionReport,
  adminPromotionReportSchema,
  affectedIdSchema,
  type CreatePromotion,
  createPromotionSchema,
  type Promotion,
  type PromotionDecision,
  promotionDecisionSchema,
  promotionSchema,
  type PromotionTransition,
  promotionTransitionSchema,
  type PublicPromotion,
  publicPromotionSchema,
  type ReportPromotion,
  reportPromotionSchema,
  slugSchema,
  uuidSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { IdempotencyKey } from '../../common/idempotency.decorator.js';
import {
  ApiErrors,
  ApiIdempotencyKey,
  ApiJsonBody,
  ApiJsonResponse,
} from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor, Public, RequireAdminRoles } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { PromotionService } from './promotion.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('promotions')
@Controller()
@ApiErrors(404)
export class PromotionController {
  constructor(@Inject(PromotionService) private readonly service: PromotionService) {}

  @Public()
  @Get('cities/:citySlug/promotions')
  @ApiOperation({ summary: 'Promoções no ar na cidade (até 30, em ordem que muda por dia).' })
  @ApiJsonResponse(200, z.array(publicPromotionSchema))
  home(
    @Param('citySlug', new ZodPipe(slugSchema)) slug: string,
    @Query('neighborhood', new ZodPipe(slugSchema.optional())) neighborhood?: string,
  ): Promise<PublicPromotion[]> {
    return this.service.home(slug, neighborhood);
  }

  @Public()
  @Get('promotions/:promotionId')
  @ApiOperation({ summary: 'Uma promoção no ar.' })
  @ApiJsonResponse(200, publicPromotionSchema)
  show(@Param('promotionId', id) promotionId: string): Promise<PublicPromotion> {
    return this.service.show(promotionId);
  }

  @Post('promotions/:promotionId/reports')
  @HttpCode(200)
  @ApiOperation({ summary: 'Denuncia uma promoção.' })
  @ApiJsonBody(reportPromotionSchema)
  @ApiJsonResponse(200, affectedIdSchema)
  @ApiErrors(401, 409, 422)
  report(
    @CurrentActor() actor: Actor,
    @Param('promotionId', id) promotionId: string,
    @Body(new ZodPipe(reportPromotionSchema)) body: ReportPromotion,
  ): Promise<{ id: string }> {
    return this.service.report(actor, promotionId, body);
  }

  @Get('businesses/:businessId/promotions')
  @ApiOperation({ summary: 'As 50 promoções mais recentes do negócio.' })
  @ApiJsonResponse(200, z.array(promotionSchema))
  @ApiErrors(401)
  mine(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
  ): Promise<Promotion[]> {
    return this.service.mine(actor, businessId);
  }

  @Post('businesses/:businessId/promotions')
  @HttpCode(201)
  @ApiOperation({ summary: 'Publica uma promoção, consumindo 1 crédito.' })
  @ApiIdempotencyKey()
  @ApiJsonBody(createPromotionSchema)
  @ApiJsonResponse(201, promotionSchema)
  @ApiErrors(401, 409, 422)
  publish(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Body(new ZodPipe(createPromotionSchema)) body: CreatePromotion,
    @IdempotencyKey() key: string,
  ): Promise<Promotion> {
    return this.service.publish(actor, businessId, body, key);
  }

  @Post('businesses/:businessId/promotions/:promotionId/transitions')
  @HttpCode(200)
  @ApiOperation({ summary: 'Pausa, retoma ou encerra. Não devolve o crédito.' })
  @ApiJsonBody(promotionTransitionSchema)
  @ApiJsonResponse(200, promotionSchema)
  @ApiErrors(401, 409, 422)
  transition(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('promotionId', id) promotionId: string,
    @Body(new ZodPipe(promotionTransitionSchema)) body: PromotionTransition,
  ): Promise<Promotion> {
    return this.service.transition(actor, businessId, promotionId, body);
  }
}

@ApiTags('admin')
@Controller('admin/promotion-reports')
@RequireAdminRoles('moderator', 'admin')
@ApiErrors(401, 403)
export class AdminPromotionsController {
  constructor(@Inject(PromotionService) private readonly service: PromotionService) {}

  @Get()
  @ApiOperation({ summary: 'Denúncias abertas, das mais antigas (até 100).' })
  @ApiJsonResponse(200, z.array(adminPromotionReportSchema))
  queue(): Promise<AdminPromotionReport[]> {
    return this.service.queue();
  }

  @Post(':reportId/decision')
  @HttpCode(200)
  @ApiOperation({ summary: 'Mantém, pausa ou remove a promoção, com motivo.' })
  @ApiJsonBody(promotionDecisionSchema)
  @ApiJsonResponse(200, affectedIdSchema)
  @ApiErrors(404, 409, 422)
  decide(
    @CurrentActor() actor: Actor,
    @Param('reportId', id) reportId: string,
    @Body(new ZodPipe(promotionDecisionSchema)) body: PromotionDecision,
  ): Promise<{ id: string }> {
    return this.service.decide(actor, reportId, body);
  }
}
