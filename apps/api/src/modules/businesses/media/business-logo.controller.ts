import { Body, Controller, Delete, Get, Inject, Param, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type BusinessLogo,
  businessLogoSchema,
  type SetBusinessLogo,
  setBusinessLogoSchema,
  uuidSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../../common/openapi.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { CurrentActor } from '../../auth/auth.decorators.js';
import type { Actor } from '../../authz/actor.js';
import { BusinessLogoService } from './business-logo.service.js';

@ApiTags('businesses')
@Controller('businesses/:businessId/logo')
@ApiErrors(401)
export class BusinessLogoController {
  constructor(@Inject(BusinessLogoService) private readonly service: BusinessLogoService) {}

  @Get()
  @ApiOperation({ summary: 'Logo atual do negócio.' })
  @ApiJsonResponse(200, businessLogoSchema)
  @ApiErrors(404, 422)
  get(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
  ): Promise<BusinessLogo> {
    return this.service.get(actor, businessId);
  }

  @Put()
  @ApiOperation({ summary: 'Define a logo com uma imagem já processada; a anterior é apagada.' })
  @ApiJsonBody(setBusinessLogoSchema)
  @ApiJsonResponse(200, businessLogoSchema)
  @ApiErrors(403, 404, 422)
  set(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
    @Body(new ZodPipe(setBusinessLogoSchema)) body: SetBusinessLogo,
  ): Promise<BusinessLogo> {
    return this.service.set(actor, businessId, body.mediaId);
  }

  @Delete()
  @ApiOperation({ summary: 'Remove a logo.' })
  @ApiJsonResponse(200, businessLogoSchema)
  @ApiErrors(403, 404, 422)
  remove(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
  ): Promise<BusinessLogo> {
    return this.service.set(actor, businessId, null);
  }
}
