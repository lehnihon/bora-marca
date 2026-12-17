import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type CursorPageQuery,
  cursorPageQuerySchema,
  type NearestNeighborhood,
  type NearestNeighborhoodRequest,
  nearestNeighborhoodRequestSchema,
  nearestNeighborhoodSchema,
  type Neighborhood,
  neighborhoodSchema,
  slugSchema,
} from '@bora-marca/contracts';

import {
  ApiErrors,
  ApiJsonBody,
  ApiJsonResponse,
  ApiPageResponse,
} from '../../../common/openapi.js';
import type { PageResult } from '../../../common/page.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { Public } from '../../auth/auth.decorators.js';
import { NeighborhoodsService } from './neighborhoods.service.js';

/** Referência pública para o cliente escolher o bairro sem GPS nem login. */
@ApiTags('locations')
@Controller('cities/:citySlug/neighborhoods')
export class NeighborhoodsController {
  constructor(@Inject(NeighborhoodsService) private readonly service: NeighborhoodsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Bairros ativos de uma cidade ativa (cursor, sem coordenadas).' })
  @ApiPageResponse(neighborhoodSchema)
  @ApiErrors(404, 422)
  list(
    @Param('citySlug', new ZodPipe(slugSchema)) citySlug: string,
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<Neighborhood>> {
    return this.service.list(citySlug, query.limit, query.cursor);
  }

  @Post('nearest')
  @Public()
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Bairro mais próximo da posição do aparelho. A posição não é gravada nem registrada; sem bairro, devolve null.',
  })
  @ApiJsonBody(nearestNeighborhoodRequestSchema)
  @ApiJsonResponse(200, nearestNeighborhoodSchema)
  @ApiErrors(404, 422)
  nearest(
    @Param('citySlug', new ZodPipe(slugSchema)) citySlug: string,
    @Body(new ZodPipe(nearestNeighborhoodRequestSchema)) body: NearestNeighborhoodRequest,
  ): Promise<NearestNeighborhood> {
    return this.service.nearest(citySlug, body);
  }
}
