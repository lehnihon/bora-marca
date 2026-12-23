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

@ApiTags('items')
@Controller('businesses/:businessId/items/:itemId/photos')
@ApiErrors(401, 403, 404)
export class ItemPhotosController {
  constructor(@Inject(CatalogPhotosService) private readonly service: CatalogPhotosService) {}

  @Get()
  @ApiOperation({ summary: 'Fotos do item (owner ou manager).' })
  @ApiJsonResponse(200, catalogPhotosSchema)
  list(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('itemId', id) itemId: string,
  ): Promise<CatalogPhotos> {
    return this.service.list(actor, businessId, itemId);
  }

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Vincula uma imagem pronta ao item (até 5).' })
  @ApiJsonBody(addCatalogPhotoSchema)
  @ApiJsonResponse(201, catalogPhotosSchema)
  @ApiErrors(409, 422)
  add(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('itemId', id) itemId: string,
    @Body(new ZodPipe(addCatalogPhotoSchema)) body: AddCatalogPhoto,
  ): Promise<CatalogPhotos> {
    return this.service.add(actor, businessId, itemId, body.mediaId, body.altText);
  }

  @Delete(':mediaId')
  @ApiOperation({ summary: 'Remove e apaga a imagem do item.' })
  @ApiJsonResponse(200, catalogPhotosSchema)
  remove(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('itemId', id) itemId: string,
    @Param('mediaId', id) mediaId: string,
  ): Promise<CatalogPhotos> {
    return this.service.remove(actor, businessId, itemId, mediaId);
  }
}
