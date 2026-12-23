import { Controller, Delete, Get, Inject, Param, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { type FavoriteBusiness, favoriteBusinessSchema, uuidSchema } from '@bora-marca/contracts';
import { z } from 'zod';

import { ApiErrors, ApiJsonResponse } from '../../../common/openapi.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { CurrentActor, RequireAccountType } from '../../auth/auth.decorators.js';
import type { Actor } from '../../authz/actor.js';
import { FavoritesService } from './favorites.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('favorites')
@Controller('me/favorites')
@ApiErrors(401)
export class FavoritesController {
  constructor(@Inject(FavoritesService) private readonly service: FavoritesService) {}

  @Get()
  @ApiOperation({ summary: 'Negócios favoritos do próprio usuário.' })
  @ApiJsonResponse(200, z.array(favoriteBusinessSchema))
  list(@CurrentActor() actor: Actor): Promise<FavoriteBusiness[]> {
    return this.service.list(actor);
  }

  @RequireAccountType('customer')
  @Put(':businessId')
  @ApiOperation({ summary: 'Favorita um negócio; repetir é seguro.' })
  @ApiJsonResponse(200, z.array(favoriteBusinessSchema))
  @ApiErrors(403, 404, 422)
  add(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
  ): Promise<FavoriteBusiness[]> {
    return this.service.add(actor, businessId);
  }

  @Delete(':businessId')
  @ApiOperation({ summary: 'Remove dos favoritos; repetir é seguro.' })
  @ApiJsonResponse(200, z.array(favoriteBusinessSchema))
  @ApiErrors(403, 422)
  remove(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
  ): Promise<FavoriteBusiness[]> {
    return this.service.remove(actor, businessId);
  }
}
