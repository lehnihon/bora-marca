import { Body, Controller, Get, HttpCode, Inject, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type CreditAdjustment,
  creditAdjustmentSchema,
  type CreditBalance,
  creditBalanceSchema,
} from '@bora-marca/contracts';

import { IdempotencyKey } from '../../common/idempotency.decorator.js';
import {
  ApiErrors,
  ApiIdempotencyKey,
  ApiJsonBody,
  ApiJsonResponse,
} from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor, RequireAdminRoles } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { CreditService } from './credit.service.js';

@ApiTags('credits')
@Controller('me/credits')
@ApiErrors(401)
export class CreditController {
  constructor(@Inject(CreditService) private readonly service: CreditService) {}

  @Get()
  @ApiOperation({ summary: 'Saldo de créditos de ação da própria conta.' })
  @ApiJsonResponse(200, creditBalanceSchema)
  mine(@CurrentActor() actor: Actor): Promise<CreditBalance> {
    return this.service.mine(actor);
  }
}

@ApiTags('admin')
@Controller('admin/credit-adjustments')
@RequireAdminRoles('admin')
@ApiErrors(401, 403)
export class AdminCreditsController {
  constructor(@Inject(CreditService) private readonly service: CreditService) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Compensa um erro ou revoga o saldo não usado, com motivo.' })
  @ApiIdempotencyKey()
  @ApiJsonBody(creditAdjustmentSchema)
  @ApiJsonResponse(200, creditBalanceSchema)
  @ApiErrors(409, 422)
  adjust(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(creditAdjustmentSchema)) body: CreditAdjustment,
    @IdempotencyKey() key: string,
  ): Promise<CreditBalance> {
    return this.service.adjust(actor, body, key);
  }
}
