import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AdminClaim,
  adminClaimSchema,
  type CursorPageQuery,
  cursorPageQuerySchema,
  type ReviewDecision,
  reviewDecisionSchema,
  uuidSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse, ApiPageResponse } from '../../common/openapi.js';
import type { PageResult } from '../../common/page.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor, RequireAdminRoles } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { ClaimReviewService } from './claim-review.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('admin')
@Controller('admin/claims')
@RequireAdminRoles('moderator', 'admin')
@ApiErrors(401, 403)
export class AdminClaimsController {
  constructor(@Inject(ClaimReviewService) private readonly service: ClaimReviewService) {}

  @Get()
  @ApiOperation({ summary: 'Reivindicações aguardando revisão, das mais antigas.' })
  @ApiPageResponse(adminClaimSchema)
  @ApiErrors(422)
  queue(
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<AdminClaim>> {
    return this.service.queue(query.limit, query.cursor);
  }

  @Get(':claimId')
  @ApiOperation({ summary: 'Detalhe com CNPJ e comprovante. Acesso auditado.' })
  @ApiJsonResponse(200, adminClaimSchema)
  @ApiErrors(404)
  detail(@CurrentActor() actor: Actor, @Param('claimId', id) claimId: string): Promise<AdminClaim> {
    return this.service.detail(actor, claimId);
  }

  @Post(':claimId/decision')
  @HttpCode(200)
  @ApiOperation({ summary: 'Aprova ou rejeita com motivo.' })
  @ApiJsonBody(reviewDecisionSchema)
  @ApiJsonResponse(200, adminClaimSchema)
  @ApiErrors(404, 409, 422)
  decide(
    @CurrentActor() actor: Actor,
    @Param('claimId', id) claimId: string,
    @Body(new ZodPipe(reviewDecisionSchema)) body: ReviewDecision,
  ): Promise<AdminClaim> {
    return this.service.decide(actor, claimId, body);
  }
}
