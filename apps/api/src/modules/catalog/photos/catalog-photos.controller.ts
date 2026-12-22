import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AddCatalogPhoto,
  addCatalogPhotoSchema,
  type CatalogPhotos,
  catalogPhotosSchema,
  uuidSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../../common/openapi.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { CurrentActor } from '../../auth/auth.decorators.js';
import type { Actor } from '../../authz/actor.js';
import { CatalogPhotosService } from './catalog-photos.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('services')
@Controller('businesses/:businessId/services/:itemId/photos')
@ApiErrors(401, 403, 404)
export class ServicePhotosController {
  constructor(@Inject(CatalogPhotosService) private readonly service: CatalogPhotosService) {}

  @Get()
  @ApiOperation({ summary: 'Fotos do serviço (owner ou manager).' })
  @ApiJsonResponse(200, catalogPhotosSchema)
  list(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('itemId', id) itemId: string,
  ): Promise<CatalogPhotos> {
    return this.service.list(actor, 'service', businessId, itemId);
  }

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Vincula uma imagem pronta ao serviço (até 5).' })
  @ApiJsonBody(addCatalogPhotoSchema)
  @ApiJsonResponse(201, catalogPhotosSchema)
  @ApiErrors(409, 422)
  add(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('itemId', id) itemId: string,
    @Body(new ZodPipe(addCatalogPhotoSchema)) body: AddCatalogPhoto,
  ): Promise<CatalogPhotos> {
    return this.service.add(actor, 'service', businessId, itemId, body.mediaId, body.altText);
  }

  @Delete(':mediaId')
  @ApiOperation({ summary: 'Remove e apaga a imagem do serviço.' })
  @ApiJsonResponse(200, catalogPhotosSchema)
  remove(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('itemId', id) itemId: string,
    @Param('mediaId', id) mediaId: string,
  ): Promise<CatalogPhotos> {
    return this.service.remove(actor, 'service', businessId, itemId, mediaId);
  }
}

@ApiTags('products')
@Controller('businesses/:businessId/products/:itemId/photos')
@ApiErrors(401, 403, 404)
export class ProductPhotosController {
  constructor(@Inject(CatalogPhotosService) private readonly service: CatalogPhotosService) {}

  @Get()
  @ApiOperation({ summary: 'Fotos do produto (owner ou manager).' })
  @ApiJsonResponse(200, catalogPhotosSchema)
  list(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('itemId', id) itemId: string,
  ): Promise<CatalogPhotos> {
    return this.service.list(actor, 'product', businessId, itemId);
  }

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Vincula uma imagem pronta ao produto (até 5).' })
  @ApiJsonBody(addCatalogPhotoSchema)
  @ApiJsonResponse(201, catalogPhotosSchema)
  @ApiErrors(409, 422)
  add(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('itemId', id) itemId: string,
    @Body(new ZodPipe(addCatalogPhotoSchema)) body: AddCatalogPhoto,
  ): Promise<CatalogPhotos> {
    return this.service.add(actor, 'product', businessId, itemId, body.mediaId, body.altText);
  }

  @Delete(':mediaId')
  @ApiOperation({ summary: 'Remove e apaga a imagem do produto.' })
  @ApiJsonResponse(200, catalogPhotosSchema)
  remove(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('itemId', id) itemId: string,
    @Param('mediaId', id) mediaId: string,
  ): Promise<CatalogPhotos> {
    return this.service.remove(actor, 'product', businessId, itemId, mediaId);
  }
}
