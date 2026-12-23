import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AdminBusiness,
  adminBusinessSchema,
  type BusinessSuggestionQuery,
  businessSuggestionQuerySchema,
  type BusinessSuggestions,
  businessSuggestionsSchema,
  type CreateBusinessRequest,
  createBusinessRequestSchema,
  type CursorPageQuery,
  cursorPageQuerySchema,
  type ManagedBusiness,
  managedBusinessSchema,
  type ReviewDecision,
  reviewDecisionSchema,
  uuidSchema,
} from '@bora-marca/contracts';

import {
  ApiErrors,
  ApiJsonBody,
  ApiJsonResponse,
  ApiPageResponse,
} from '../../../common/openapi.js';
import type { PageResult } from '../../../common/page.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { CurrentActor, RequireAccountType, RequireAdminRoles } from '../../auth/auth.decorators.js';
import type { Actor } from '../../authz/actor.js';
import { RegistrationService } from './registration.service.js';

@ApiTags('businesses')
@Controller('me')
@ApiErrors(401, 403)
export class RegistrationController {
  constructor(@Inject(RegistrationService) private readonly service: RegistrationService) {}

  @Get('business-suggestions')
  @RequireAccountType('professional')
  @ApiOperation({ summary: 'Perfis sem responsável parecidos, para reivindicar.' })
  @ApiJsonResponse(200, businessSuggestionsSchema)
  @ApiErrors(422)
  suggestions(
    @Query(new ZodPipe(businessSuggestionQuerySchema)) query: BusinessSuggestionQuery,
  ): Promise<BusinessSuggestions> {
    return this.service.suggestions(query);
  }

  @Post('businesses')
  @RequireAccountType('professional')
  @ApiOperation({ summary: 'Cria um perfil do zero, aguardando aprovação.' })
  @ApiJsonBody(createBusinessRequestSchema)
  @ApiJsonResponse(201, managedBusinessSchema)
  @ApiErrors(409, 422)
  create(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createBusinessRequestSchema)) body: CreateBusinessRequest,
  ): Promise<ManagedBusiness> {
    return this.service.create(actor, body);
  }
}

@ApiTags('admin')
@Controller('admin/businesses')
@RequireAdminRoles('moderator', 'admin')
@ApiErrors(401, 403)
export class AdminBusinessesController {
  constructor(@Inject(RegistrationService) private readonly service: RegistrationService) {}

  @Get('pending')
  @ApiOperation({ summary: 'Perfis criados por profissionais aguardando aprovação.' })
  @ApiPageResponse(adminBusinessSchema)
  @ApiErrors(422)
  queue(
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<AdminBusiness>> {
    return this.service.queue(query.limit, query.cursor);
  }

  @Post(':businessId/decision')
  @HttpCode(200)
  @ApiOperation({ summary: 'Aprova ou recusa com motivo.' })
  @ApiJsonBody(reviewDecisionSchema)
  @ApiJsonResponse(200, adminBusinessSchema)
  @ApiErrors(404, 409, 422)
  decide(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
    @Body(new ZodPipe(reviewDecisionSchema)) body: ReviewDecision,
  ): Promise<AdminBusiness> {
    return this.service.decide(actor, businessId, body);
  }
}
