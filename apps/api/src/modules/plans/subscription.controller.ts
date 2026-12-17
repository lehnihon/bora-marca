import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AdminSubscription,
  adminSubscriptionSchema,
  cancelSubscriptionSchema,
  type GrantPhotoBonus,
  grantPhotoBonusSchema,
  photoBonusGrantedSchema,
  type GrantSubscription,
  grantSubscriptionSchema,
  type MyPlan,
  myPlanSchema,
  affectedIdSchema,
  uuidSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor, RequireAdminRoles } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { EntitlementService } from './entitlement.service.js';
import { SubscriptionService } from './subscription.service.js';

@ApiTags('plans')
@Controller('me/plan')
@ApiErrors(401)
export class PlanController {
  constructor(@Inject(EntitlementService) private readonly service: EntitlementService) {}

  @Get()
  @ApiOperation({ summary: 'Planos vigentes da própria conta.' })
  @ApiJsonResponse(200, myPlanSchema)
  mine(@CurrentActor() actor: Actor): Promise<MyPlan> {
    return this.service.mine(actor);
  }
}

@ApiTags('admin')
@Controller('admin/subscriptions')
@RequireAdminRoles('admin')
@ApiErrors(401, 403)
export class AdminSubscriptionsController {
  constructor(@Inject(SubscriptionService) private readonly service: SubscriptionService) {}

  @Get()
  @ApiOperation({ summary: 'Concessões vigentes, das que vencem primeiro (até 200).' })
  @ApiJsonResponse(200, z.array(adminSubscriptionSchema))
  list(): Promise<AdminSubscription[]> {
    return this.service.list();
  }

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Concede um plano, sem cobrança.' })
  @ApiJsonBody(grantSubscriptionSchema)
  @ApiJsonResponse(201, adminSubscriptionSchema)
  @ApiErrors(409, 422)
  grant(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(grantSubscriptionSchema)) body: GrantSubscription,
  ): Promise<AdminSubscription> {
    return this.service.grant(actor, body);
  }

  @Post('photo-bonus')
  @HttpCode(201)
  @ApiOperation({ summary: 'Fotos extras temporárias (até 2 por até 7 dias) para um negócio.' })
  @ApiJsonBody(grantPhotoBonusSchema)
  @ApiJsonResponse(201, photoBonusGrantedSchema)
  @ApiErrors(409, 422)
  photoBonus(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(grantPhotoBonusSchema)) body: GrantPhotoBonus,
  ): Promise<{ id: string; endsAt: string }> {
    return this.service.grantPhotoBonus(actor, body);
  }

  @Post(':subscriptionId/cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Encerra uma concessão, com motivo.' })
  @ApiJsonBody(cancelSubscriptionSchema)
  @ApiJsonResponse(200, affectedIdSchema)
  @ApiErrors(404, 409, 422)
  cancel(
    @CurrentActor() actor: Actor,
    @Param('subscriptionId', new ZodPipe(uuidSchema)) id: string,
    @Body(new ZodPipe(cancelSubscriptionSchema)) body: { reason: string },
  ): Promise<{ id: string }> {
    return this.service.cancel(actor, id, body.reason);
  }
}
