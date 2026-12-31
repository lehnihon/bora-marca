import { Body, Controller, Get, HttpCode, Inject, Param, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AddressReverse,
  addressReverseSchema,
  type AddressSearch,
  type AddressSearchRequest,
  addressSearchRequestSchema,
  addressSearchSchema,
  type BusinessLocation,
  type Coordinates,
  coordinatesSchema,
  businessLocationSchema,
  type UpdateBusinessLocation,
  updateBusinessLocationSchema,
  uuidSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../../common/openapi.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { CurrentActor } from '../../auth/auth.decorators.js';
import type { Actor } from '../../authz/actor.js';
import { AddressLookupService } from './address-lookup.service.js';
import { BusinessLocationService } from './business-location.service.js';

@ApiTags('businesses')
@Controller('businesses/:businessId/location')
@ApiErrors(401)
export class BusinessLocationController {
  constructor(
    @Inject(BusinessLocationService) private readonly service: BusinessLocationService,
    @Inject(AddressLookupService) private readonly lookup: AddressLookupService,
  ) {}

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

  // POST para o endereço e a coordenada não irem na URL.
  @Post('search')
  @HttpCode(200)
  @ApiOperation({ summary: 'Ponto aproximado do endereço digitado, para abrir o mapa.' })
  @ApiJsonBody(addressSearchRequestSchema)
  @ApiJsonResponse(200, addressSearchSchema)
  @ApiErrors(403, 404, 422)
  search(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
    @Body(new ZodPipe(addressSearchRequestSchema)) body: AddressSearchRequest,
  ): Promise<AddressSearch> {
    return this.lookup.search(actor, businessId, body.addressLine1);
  }

  @Post('reverse')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rua, CEP e bairro do ponto marcado no mapa.' })
  @ApiJsonBody(coordinatesSchema)
  @ApiJsonResponse(200, addressReverseSchema)
  @ApiErrors(403, 404, 422)
  reverse(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
    @Body(new ZodPipe(coordinatesSchema)) body: Coordinates,
  ): Promise<AddressReverse> {
    return this.lookup.reverse(actor, businessId, body);
  }
}
