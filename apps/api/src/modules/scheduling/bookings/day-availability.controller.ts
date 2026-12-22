import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type DayAvailability,
  type DayAvailabilityQuery,
  dayAvailabilityQuerySchema,
  dayAvailabilitySchema,
  slugSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { ApiErrors, ApiJsonResponse } from '../../../common/openapi.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { CurrentActor } from '../../auth/auth.decorators.js';
import type { Actor } from '../../authz/actor.js';
import { DayAvailabilityService } from './day-availability.service.js';

/** Exige sessão, como a busca: perfis gratuitos só aparecem a quem está autenticado. */
@ApiTags('booking')
@Controller('cities/:citySlug/availability')
export class DayAvailabilityController {
  constructor(@Inject(DayAvailabilityService) private readonly service: DayAvailabilityService) {}

  @Get()
  @ApiOperation({ summary: 'Negócios com horário livre numa categoria e dia.' })
  @ApiJsonResponse(200, z.array(dayAvailabilitySchema))
  @ApiErrors(401, 404, 422)
  find(
    @CurrentActor() actor: Actor,
    @Param('citySlug', new ZodPipe(slugSchema)) citySlug: string,
    @Query(new ZodPipe(dayAvailabilityQuerySchema)) query: DayAvailabilityQuery,
  ): Promise<DayAvailability[]> {
    return this.service.find(actor.userId, citySlug, query);
  }
}
