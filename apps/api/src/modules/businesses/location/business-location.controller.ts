import { Body, Controller, Get, Inject, Param, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type BusinessLocation,
  businessLocationSchema,
  type UpdateBusinessLocation,
  updateBusinessLocationSchema,
  uuidSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../../common/openapi.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { CurrentActor } from '../../auth/auth.decorators.js';
import type { Actor } from '../../authz/actor.js';
import { BusinessLocationService } from './business-location.service.js';

@ApiTags('businesses')
@Controller('businesses/:businessId/location')
@ApiErrors(401)
export class BusinessLocationController {
  constructor(@Inject(BusinessLocationService) private readonly service: BusinessLocationService) {}

  @Get()
  @ApiOperation({ summary: 'Endereço e bairro do negócio, para quem o administra.' })
  @ApiJsonResponse(200, businessLocationSchema)
  @ApiErrors(404, 422)
  get(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
  ): Promise<BusinessLocation> {
    return this.service.get(actor, businessId);
  }

  @Put()
  @ApiOperation({ summary: 'Grava o endereço, o bairro e, se enviada, a posição do aparelho.' })
  @ApiJsonBody(updateBusinessLocationSchema)
  @ApiJsonResponse(200, businessLocationSchema)
  @ApiErrors(403, 404, 422)
  save(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
    @Body(new ZodPipe(updateBusinessLocationSchema)) body: UpdateBusinessLocation,
  ): Promise<BusinessLocation> {
    return this.service.save(actor, businessId, body);
  }
}
