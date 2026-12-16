import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type CursorPageQuery,
  cursorPageQuerySchema,
  type Neighborhood,
  neighborhoodSchema,
  slugSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiPageResponse } from '../../../common/openapi.js';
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
}
