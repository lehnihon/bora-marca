import { Body, Controller, Delete, Get, Inject, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AddBusinessGalleryItem,
  addBusinessGalleryItemSchema,
  type BusinessGallery,
  businessGallerySchema,
  uuidSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../../common/openapi.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { CurrentActor } from '../../auth/auth.decorators.js';
import type { Actor } from '../../authz/actor.js';
import { BusinessGalleryService } from './business-gallery.service.js';

@ApiTags('businesses')
@Controller('businesses/:businessId/gallery')
@ApiErrors(401)
export class BusinessGalleryController {
  constructor(@Inject(BusinessGalleryService) private readonly service: BusinessGalleryService) {}

  @Get()
  @ApiOperation({ summary: 'Capa e galeria do negócio, com a cota do plano.' })
  @ApiJsonResponse(200, businessGallerySchema)
  @ApiErrors(404, 422)
  get(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
  ): Promise<BusinessGallery> {
    return this.service.get(actor, businessId);
  }

  @Post()
  @ApiOperation({ summary: 'Inclui uma imagem já processada na capa ou na galeria.' })
  @ApiJsonBody(addBusinessGalleryItemSchema)
  @ApiJsonResponse(201, businessGallerySchema)
  @ApiErrors(403, 404, 409, 422)
  add(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
    @Body(new ZodPipe(addBusinessGalleryItemSchema)) body: AddBusinessGalleryItem,
  ): Promise<BusinessGallery> {
    return this.service.add(actor, businessId, body.mediaId, body.role, body.altText);
  }

  @Delete(':mediaId')
  @ApiOperation({ summary: 'Remove uma imagem da capa ou da galeria.' })
  @ApiJsonResponse(200, businessGallerySchema)
  @ApiErrors(403, 404, 422)
  remove(
    @CurrentActor() actor: Actor,
    @Param('businessId', new ZodPipe(uuidSchema)) businessId: string,
    @Param('mediaId', new ZodPipe(uuidSchema)) mediaId: string,
  ): Promise<BusinessGallery> {
    return this.service.remove(actor, businessId, mediaId);
  }
}
