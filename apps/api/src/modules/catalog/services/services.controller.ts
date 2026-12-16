import { Body, Controller, Delete, Get, Inject, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type CursorPageQuery,
  cursorPageQuerySchema,
  type ManagedService,
  managedServiceSchema,
  type ServiceInput,
  serviceInputSchema,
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
import { ServicesService } from './services.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('services')
@Controller('businesses/:businessId/services')
@ApiErrors(401, 404)
export class ServicesController {
  constructor(@Inject(ServicesService) private readonly service: ServicesService) {}

  @Get()
  @ApiOperation({ summary: 'Serviços do negócio, inclusive rascunhos (owner ou manager).' })
  @ApiPageResponse(managedServiceSchema)
  @ApiErrors(422)
  list(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<ManagedService>> {
    return this.service.list(actor, businessId, query.limit, query.cursor);
  }

  @Get(':serviceId')
  @ApiOperation({ summary: 'Um serviço do negócio.' })
  @ApiJsonResponse(200, managedServiceSchema)
  get(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('serviceId', id) serviceId: string,
  ): Promise<ManagedService> {
    return this.service.get(actor, businessId, serviceId);
  }

  @Post()
  @ApiOperation({ summary: 'Cadastra um serviço.' })
  @ApiJsonBody(serviceInputSchema)
  @ApiJsonResponse(201, managedServiceSchema)
  @ApiErrors(403, 422)
  create(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Body(new ZodPipe(serviceInputSchema)) body: ServiceInput,
  ): Promise<ManagedService> {
    return this.service.create(actor, businessId, body);
  }

  @Put(':serviceId')
  @ApiOperation({ summary: 'Substitui os dados de um serviço.' })
  @ApiJsonBody(serviceInputSchema)
  @ApiJsonResponse(200, managedServiceSchema)
  @ApiErrors(403, 422)
  update(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('serviceId', id) serviceId: string,
    @Body(new ZodPipe(serviceInputSchema)) body: ServiceInput,
  ): Promise<ManagedService> {
    return this.service.update(actor, businessId, serviceId, body);
  }

  @Delete(':serviceId')
  @ApiOperation({ summary: 'Arquiva um serviço (some do catálogo, sem apagar o histórico).' })
  @ApiJsonResponse(200, managedServiceSchema)
  @ApiErrors(403)
  archive(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('serviceId', id) serviceId: string,
  ): Promise<ManagedService> {
    return this.service.archive(actor, businessId, serviceId);
  }
}
