import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type BusinessSearchQuery,
  businessSearchQuerySchema,
  type BusinessSummary,
  businessSummarySchema,
  slugSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiPageResponse } from '../../../common/openapi.js';
import type { PageResult } from '../../../common/page.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { DiscoveryService } from './discovery.service.js';

/** Exige sessão: perfis gratuitos só aparecem a quem está autenticado (ADR 0009). */
@ApiTags('discovery')
@Controller('cities/:citySlug/businesses')
export class DiscoveryController {
  constructor(@Inject(DiscoveryService) private readonly service: DiscoveryService) {}

  @Get()
  @ApiOperation({ summary: 'Negócios publicáveis da cidade, ordenados pelo score orgânico.' })
  @ApiPageResponse(businessSummarySchema)
  @ApiErrors(401, 404, 422)
  search(
    @Param('citySlug', new ZodPipe(slugSchema)) citySlug: string,
    @Query(new ZodPipe(businessSearchQuerySchema)) query: BusinessSearchQuery,
  ): Promise<PageResult<BusinessSummary>> {
    return this.service.search(citySlug, query);
  }
}
