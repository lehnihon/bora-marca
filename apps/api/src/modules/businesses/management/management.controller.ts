import { Body, Controller, Get, Inject, Param, Patch, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type BusinessTools,
  businessToolsSchema,
  type CursorPageQuery,
  cursorPageQuerySchema,
  type ManagedBusiness,
  managedBusinessSchema,
  type ManagedBusinessSummary,
  managedBusinessSummarySchema,
  type UpdateBusinessRequest,
  updateBusinessRequestSchema,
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
import { CurrentActor } from '../../auth/auth.decorators.js';
import type { Actor } from '../../authz/actor.js';
import { ManagementService } from './management.service.js';

@ApiTags('businesses')
@Controller()
@ApiErrors(401)
export class ManagementController {
  constructor(@Inject(ManagementService) private readonly service: ManagementService) {}

  @Get('me/businesses')
  @ApiOperation({ summary: 'Negócios que a conta administra (owner ou manager).' })
  @ApiPageResponse(managedBusinessSummarySchema)
  @ApiErrors(422)
  list(
    @CurrentActor() actor: Actor,
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<ManagedBusinessSummary>> {
    return this.service.list(actor, query.limit, query.cursor);
  }

  @Get('businesses/:businessId/management')
  @ApiOperation({ summary: 'Dados editáveis do negócio.' })
  @ApiJsonResponse(200, managedBusinessSchema)
  @ApiErrors(404, 422)
  get(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
  ): Promise<ManagedBusiness> {
    return this.service.get(actor, businessId);
  }

  @Put('businesses/:businessId/tools')
  @ApiOperation({ summary: 'Liga ou desliga marcar horário, catálogo e WhatsApp.' })
  @ApiJsonBody(businessToolsSchema)
  @ApiJsonResponse(200, managedBusinessSchema)
  @ApiErrors(404, 422)
  updateTools(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
    @Body(new ZodPipe(businessToolsSchema)) body: BusinessTools,
  ): Promise<ManagedBusiness> {
    return this.service.updateTools(actor, businessId, body);
  }

  @Patch('businesses/:businessId')
  @ApiOperation({ summary: 'Atualiza apresentação, telefone comercial e categorias de orçamento.' })
  @ApiJsonBody(updateBusinessRequestSchema)
  @ApiJsonResponse(200, managedBusinessSchema)
  @ApiErrors(403, 404, 409, 422)
  update(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
    @Body(new ZodPipe(updateBusinessRequestSchema)) body: UpdateBusinessRequest,
  ): Promise<ManagedBusiness> {
    return this.service.update(actor, businessId, body);
  }
}
