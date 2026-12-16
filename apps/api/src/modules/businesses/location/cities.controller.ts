import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type City,
  citySchema,
  type CursorPageQuery,
  cursorPageQuerySchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiPageResponse } from '../../../common/openapi.js';
import type { PageResult } from '../../../common/page.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { Public } from '../../auth/auth.decorators.js';
import { NeighborhoodsService } from './neighborhoods.service.js';

@ApiTags('locations')
@Controller('cities')
export class CitiesController {
  constructor(@Inject(NeighborhoodsService) private readonly service: NeighborhoodsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Cidades ativas (cursor).' })
  @ApiPageResponse(citySchema)
  @ApiErrors(422)
  list(
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<City>> {
    return this.service.listCities(query.limit, query.cursor);
  }
}
