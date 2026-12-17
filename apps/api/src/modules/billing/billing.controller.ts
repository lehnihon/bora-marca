import { Body, Controller, Get, HttpCode, Inject, Param, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AdminPlanPrice,
  adminPlanPriceSchema,
  affectedIdSchema,
  type CheckoutRequest,
  checkoutRequestSchema,
  type CheckoutResponse,
  checkoutResponseSchema,
  type PlanOffer,
  planOfferSchema,
  type SetPlanPrice,
  setPlanPriceSchema,
  uuidSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor, RequireAdminRoles } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { BillingService } from './billing.service.js';

@ApiTags('plans')
@Controller('billing')
@ApiErrors(401)
export class BillingController {
  constructor(@Inject(BillingService) private readonly service: BillingService) {}

  @Get('plans')
  @ApiOperation({ summary: 'Planos à venda e o preço mensal vigente.' })
  @ApiJsonResponse(200, z.array(planOfferSchema))
  offers(): Promise<PlanOffer[]> {
    return this.service.offers();
  }

  @Post('checkout')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Abre o checkout hospedado da assinatura; repetir devolve o mesmo link enquanto pendente.',
  })
  @ApiJsonBody(checkoutRequestSchema)
  @ApiJsonResponse(200, checkoutResponseSchema)
  @ApiErrors(404, 409, 422, 503)
  checkout(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(checkoutRequestSchema)) body: CheckoutRequest,
  ): Promise<CheckoutResponse> {
    return this.service.checkout(actor, body);
  }

  @Post('subscriptions/:subscriptionId/cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cancela a renovação; o direito segue até o fim do período pago.' })
  @ApiJsonResponse(200, affectedIdSchema)
  @ApiErrors(404, 409, 503)
  cancel(
    @CurrentActor() actor: Actor,
    @Param('subscriptionId', new ZodPipe(uuidSchema)) id: string,
  ): Promise<{ id: string }> {
    return this.service.cancel(actor, id);
  }
}

@ApiTags('admin')
@Controller('admin/plan-prices')
@RequireAdminRoles('admin')
@ApiErrors(401, 403)
export class AdminPlanPricesController {
  constructor(@Inject(BillingService) private readonly service: BillingService) {}

  @Get()
  @ApiOperation({ summary: 'Preços vigentes e histórico (até 100).' })
  @ApiJsonResponse(200, z.array(adminPlanPriceSchema))
  list(): Promise<AdminPlanPrice[]> {
    return this.service.prices();
  }

  @Put()
  @ApiOperation({ summary: 'Define o preço mensal; vale só para novas assinaturas. Auditado.' })
  @ApiJsonBody(setPlanPriceSchema)
  @ApiJsonResponse(200, affectedIdSchema)
  @ApiErrors(404, 422)
  set(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(setPlanPriceSchema)) body: SetPlanPrice,
  ): Promise<{ id: string }> {
    return this.service.setPrice(actor, body);
  }
}
