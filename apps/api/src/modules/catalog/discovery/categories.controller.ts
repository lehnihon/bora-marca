import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type CategoryListQuery,
  categoryListQuerySchema,
  type ServiceCategory,
  serviceCategorySchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiPageResponse } from '../../../common/openapi.js';
import type { PageResult } from '../../../common/page.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { Public } from '../../auth/auth.decorators.js';
import { DiscoveryService } from './discovery.service.js';

/** Referência pública: os nomes das categorias não expõem nenhum perfil. */
@ApiTags('discovery')
@Controller('categories')
export class CategoriesController {
  constructor(@Inject(DiscoveryService) private readonly service: DiscoveryService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Categorias ativas de serviço (padrão) ou produto (cursor).' })
  @ApiPageResponse(serviceCategorySchema)
  @ApiErrors(422)
  list(
    @Query(new ZodPipe(categoryListQuerySchema)) query: CategoryListQuery,
  ): Promise<PageResult<ServiceCategory>> {
    return this.service.listCategories(query.kind, query.limit, query.cursor);
  }
}
