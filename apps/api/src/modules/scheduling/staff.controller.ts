import { Body, Controller, Delete, Get, Inject, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type CursorPageQuery,
  cursorPageQuerySchema,
  type ManagedStaff,
  managedStaffSchema,
  type StaffInput,
  staffInputSchema,
  uuidSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse, ApiPageResponse } from '../../common/openapi.js';
import type { PageResult } from '../../common/page.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { StaffService } from './staff.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('staff')
@Controller('businesses/:businessId/staff')
@ApiErrors(401, 404)
export class StaffController {
  constructor(@Inject(StaffService) private readonly service: StaffService) {}

  @Get()
  @ApiOperation({ summary: 'Equipe do negócio (owner ou manager).' })
  @ApiPageResponse(managedStaffSchema)
  @ApiErrors(422)
  list(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<ManagedStaff>> {
    return this.service.list(actor, businessId, query.limit, query.cursor);
  }

  @Get(':staffId')
  @ApiOperation({ summary: 'Um profissional da equipe.' })
  @ApiJsonResponse(200, managedStaffSchema)
  get(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('staffId', id) staffId: string,
  ): Promise<ManagedStaff> {
    return this.service.get(actor, businessId, staffId);
  }

  @Post()
  @ApiOperation({ summary: 'Cadastra um profissional.' })
  @ApiJsonBody(staffInputSchema)
  @ApiJsonResponse(201, managedStaffSchema)
  @ApiErrors(403, 422)
  create(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Body(new ZodPipe(staffInputSchema)) body: StaffInput,
  ): Promise<ManagedStaff> {
    return this.service.create(actor, businessId, body);
  }

  @Put(':staffId')
  @ApiOperation({ summary: 'Substitui os dados de um profissional.' })
  @ApiJsonBody(staffInputSchema)
  @ApiJsonResponse(200, managedStaffSchema)
  @ApiErrors(403, 422)
  update(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('staffId', id) staffId: string,
    @Body(new ZodPipe(staffInputSchema)) body: StaffInput,
  ): Promise<ManagedStaff> {
    return this.service.update(actor, businessId, staffId, body);
  }

  @Delete(':staffId')
  @ApiOperation({ summary: 'Retira um profissional da equipe, sem apagar o histórico.' })
  @ApiJsonResponse(200, managedStaffSchema)
  @ApiErrors(403)
  remove(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('staffId', id) staffId: string,
  ): Promise<ManagedStaff> {
    return this.service.remove(actor, businessId, staffId);
  }
}
