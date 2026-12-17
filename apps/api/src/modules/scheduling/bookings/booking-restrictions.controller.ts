import { Body, Controller, Get, Inject, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { type BookingRestrictionRules, bookingRestrictionRulesSchema } from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../../common/openapi.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { CurrentActor, RequireAdminRoles } from '../../auth/auth.decorators.js';
import type { Actor } from '../../authz/actor.js';
import { BookingRestrictions } from './booking-restrictions.js';

@ApiTags('admin')
@Controller('admin/booking-restrictions')
@RequireAdminRoles('admin')
@ApiErrors(401, 403)
export class AdminBookingRestrictionsController {
  constructor(@Inject(BookingRestrictions) private readonly service: BookingRestrictions) {}

  @Get()
  @ApiOperation({ summary: 'Regra de pausa de novas reservas (padrão se nunca editada).' })
  @ApiJsonResponse(200, bookingRestrictionRulesSchema)
  rules(): Promise<BookingRestrictionRules> {
    return this.service.rules();
  }

  @Put()
  @ApiOperation({ summary: 'Altera a regra de pausa. Auditado.' })
  @ApiJsonBody(bookingRestrictionRulesSchema)
  @ApiJsonResponse(200, bookingRestrictionRulesSchema)
  @ApiErrors(422)
  save(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(bookingRestrictionRulesSchema)) body: BookingRestrictionRules,
  ): Promise<BookingRestrictionRules> {
    return this.service.save(actor, body);
  }
}
