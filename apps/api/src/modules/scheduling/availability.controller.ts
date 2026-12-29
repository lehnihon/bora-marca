import { Body, Controller, Delete, Get, Inject, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AvailabilityException,
  type AvailabilityExceptionInput,
  availabilityExceptionInputSchema,
  availabilityExceptionSchema,
  type BookingSettings,
  type BookingSettingsInput,
  bookingSettingsInputSchema,
  bookingSettingsSchema,
  type CursorPageQuery,
  cursorPageQuerySchema,
  uuidSchema,
  type WeeklyHours,
  type WeeklyHoursInput,
  weeklyHoursInputSchema,
  weeklyHoursSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { ApiErrors, ApiJsonBody, ApiJsonResponse, ApiPageResponse } from '../../common/openapi.js';
import type { PageResult } from '../../common/page.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { AvailabilityService } from './availability.service.js';

const id = new ZodPipe(uuidSchema);
const hoursQuery = z.object({ staffId: uuidSchema.optional() });

@ApiTags('availability')
@Controller('businesses/:businessId/availability')
@ApiErrors(401, 404)
export class AvailabilityController {
  constructor(@Inject(AvailabilityService) private readonly service: AvailabilityService) {}

  @Get('hours')
  @ApiOperation({ summary: 'Expediente semanal do negócio ou de um profissional.' })
  @ApiJsonResponse(200, weeklyHoursSchema)
  hours(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Query(new ZodPipe(hoursQuery)) query: z.infer<typeof hoursQuery>,
  ): Promise<WeeklyHours> {
    return this.service.hours(actor, businessId, query.staffId ?? null);
  }

  @Put('hours')
  @ApiOperation({ summary: 'Substitui o expediente semanal.' })
  @ApiJsonBody(weeklyHoursInputSchema)
  @ApiJsonResponse(200, weeklyHoursSchema)
  @ApiErrors(403, 422)
  replaceHours(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Body(new ZodPipe(weeklyHoursInputSchema)) body: WeeklyHoursInput,
  ): Promise<WeeklyHours> {
    return this.service.replaceHours(actor, businessId, body);
  }

  @Get('settings')
  @ApiOperation({ summary: 'Antecedência mínima e o que falta para receber marcações.' })
  @ApiJsonResponse(200, bookingSettingsSchema)
  settings(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
  ): Promise<BookingSettings> {
    return this.service.settings(actor, businessId);
  }

  @Put('settings')
  @ApiOperation({ summary: 'Muda a antecedência mínima das marcações.' })
  @ApiJsonBody(bookingSettingsInputSchema)
  @ApiJsonResponse(200, bookingSettingsSchema)
  @ApiErrors(403, 422)
  saveSettings(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Body(new ZodPipe(bookingSettingsInputSchema)) body: BookingSettingsInput,
  ): Promise<BookingSettings> {
    return this.service.saveSettings(actor, businessId, body);
  }

  @Get('exceptions')
  @ApiOperation({ summary: 'Bloqueios e aberturas extras que ainda não terminaram.' })
  @ApiPageResponse(availabilityExceptionSchema)
  @ApiErrors(422)
  exceptions(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<AvailabilityException>> {
    return this.service.exceptions(actor, businessId, query.limit, query.cursor);
  }

  @Post('exceptions')
  @ApiOperation({ summary: 'Bloqueia ou abre um período.' })
  @ApiJsonBody(availabilityExceptionInputSchema)
  @ApiJsonResponse(201, availabilityExceptionSchema)
  @ApiErrors(403, 422)
  addException(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Body(new ZodPipe(availabilityExceptionInputSchema)) body: AvailabilityExceptionInput,
  ): Promise<AvailabilityException> {
    return this.service.addException(actor, businessId, body);
  }

  @Delete('exceptions/:exceptionId')
  @ApiOperation({ summary: 'Remove um bloqueio ou abertura extra.' })
  @ApiJsonResponse(200, availabilityExceptionSchema)
  @ApiErrors(403)
  removeException(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('exceptionId', id) exceptionId: string,
  ): Promise<AvailabilityException> {
    return this.service.removeException(actor, businessId, exceptionId);
  }
}
