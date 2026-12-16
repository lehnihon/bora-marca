import { Body, Controller, Get, HttpCode, Inject, Ip, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AdminProfileRequest,
  adminProfileRequestSchema,
  type CursorPageQuery,
  cursorPageQuerySchema,
  type ProfileRequest,
  type ProfileRequestReceipt,
  profileRequestReceiptSchema,
  profileRequestSchema,
  type ReviewDecision,
  reviewDecisionSchema,
  slugSchema,
  uuidSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse, ApiPageResponse } from '../../common/openapi.js';
import type { PageResult } from '../../common/page.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor, Public, RequireAdminRoles } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { PrivacyService } from './privacy.service.js';

@ApiTags('privacy')
@Controller('profiles/:slug/requests')
export class ProfileRequestsController {
  constructor(@Inject(PrivacyService) private readonly service: PrivacyService) {}

  @Post()
  @Public()
  @HttpCode(201)
  @ApiOperation({ summary: 'Pede correção ou remoção de um perfil, sem exigir conta.' })
  @ApiJsonBody(profileRequestSchema)
  @ApiJsonResponse(201, profileRequestReceiptSchema)
  @ApiErrors(404, 422, 429)
  open(
    @Param('slug', new ZodPipe(slugSchema)) slug: string,
    @Body(new ZodPipe(profileRequestSchema)) body: ProfileRequest,
    @Ip() ip: string,
  ): Promise<ProfileRequestReceipt> {
    return this.service.open(slug, body, ip);
  }
}

@ApiTags('admin')
@Controller('admin/profile-requests')
@RequireAdminRoles('moderator', 'admin')
@ApiErrors(401, 403)
export class AdminProfileRequestsController {
  constructor(@Inject(PrivacyService) private readonly service: PrivacyService) {}

  @Get()
  @ApiOperation({ summary: 'Pedidos de correção e remoção em aberto, pelo prazo.' })
  @ApiPageResponse(adminProfileRequestSchema)
  @ApiErrors(422)
  queue(
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<AdminProfileRequest>> {
    return this.service.queue(query.limit, query.cursor);
  }

  @Post(':requestId/decision')
  @HttpCode(200)
  @ApiOperation({ summary: 'Conclui (despublica, se for remoção) ou recusa com motivo.' })
  @ApiJsonBody(reviewDecisionSchema)
  @ApiJsonResponse(200, adminProfileRequestSchema)
  @ApiErrors(404, 409, 422)
  resolve(
    @CurrentActor() actor: Actor,
    @Param('requestId', new ZodPipe(uuidSchema)) requestId: string,
    @Body(new ZodPipe(reviewDecisionSchema)) body: ReviewDecision,
  ): Promise<AdminProfileRequest> {
    return this.service.resolve(actor, requestId, body);
  }
}
