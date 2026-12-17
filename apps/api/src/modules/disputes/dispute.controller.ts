import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AdminDispute,
  adminDisputeSchema,
  affectedIdSchema,
  disputeSourceSchema,
  type DisputeSource,
  type ResolveDispute,
  uuidSchema,
  resolveDisputeSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor, RequireAdminRoles } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { DisputeService } from './dispute.service.js';

@ApiTags('admin')
@Controller('admin/disputes')
@RequireAdminRoles('support_agent', 'admin')
@ApiErrors(401, 403)
export class AdminDisputesController {
  constructor(@Inject(DisputeService) private readonly service: DisputeService) {}

  @Get()
  @ApiOperation({ summary: 'Contestações de conclusão em aberto, das mais antigas (até 100).' })
  @ApiJsonResponse(200, z.array(adminDisputeSchema))
  queue(): Promise<AdminDispute[]> {
    return this.service.queue();
  }

  @Post(':sourceType/:sourceId/resolution')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rejeita a contestação ou reverte a conclusão, com motivo. Auditado.' })
  @ApiJsonBody(resolveDisputeSchema)
  @ApiJsonResponse(200, affectedIdSchema)
  @ApiErrors(404, 409, 422)
  resolve(
    @CurrentActor() actor: Actor,
    @Param('sourceType', new ZodPipe(disputeSourceSchema)) sourceType: DisputeSource,
    @Param('sourceId', new ZodPipe(uuidSchema)) sourceId: string,
    @Body(new ZodPipe(resolveDisputeSchema)) body: ResolveDispute,
  ): Promise<{ id: string }> {
    return this.service.resolve(actor, sourceType, sourceId, body);
  }
}
