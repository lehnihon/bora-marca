import { Body, Controller, Delete, Get, Inject, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type CursorPageQuery,
  cursorPageQuerySchema,
  type ManagedProduct,
  managedProductSchema,
  type ProductInput,
  productInputSchema,
  uuidSchema,
} from '@bora-marca/contracts';

import {
  ApiErrors,
  ApiJsonBody,
  ApiJsonResponse,
  ApiPageResponse,
} from '../../../common/openapi.js';
import type { PageResult } from '../../../common/page.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { CurrentActor } from '../../auth/auth.decorators.js';
import type { Actor } from '../../authz/actor.js';
import { ProductsService } from './products.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('products')
@Controller('businesses/:businessId/products')
@ApiErrors(401, 404)
export class ProductsController {
  constructor(@Inject(ProductsService) private readonly service: ProductsService) {}

  @Get()
  @ApiOperation({ summary: 'Produtos do negócio, inclusive rascunhos (owner ou manager).' })
  @ApiPageResponse(managedProductSchema)
  @ApiErrors(422)
  list(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<ManagedProduct>> {
    return this.service.list(actor, businessId, query.limit, query.cursor);
  }

  @Get(':productId')
  @ApiOperation({ summary: 'Um produto do negócio.' })
  @ApiJsonResponse(200, managedProductSchema)
  get(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('productId', id) productId: string,
  ): Promise<ManagedProduct> {
    return this.service.get(actor, businessId, productId);
  }

  @Post()
  @ApiOperation({ summary: 'Cadastra um produto.' })
  @ApiJsonBody(productInputSchema)
  @ApiJsonResponse(201, managedProductSchema)
  @ApiErrors(403, 422)
  create(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Body(new ZodPipe(productInputSchema)) body: ProductInput,
  ): Promise<ManagedProduct> {
    return this.service.create(actor, businessId, body);
  }

  @Put(':productId')
  @ApiOperation({ summary: 'Substitui os dados de um produto.' })
  @ApiJsonBody(productInputSchema)
  @ApiJsonResponse(200, managedProductSchema)
  @ApiErrors(403, 422)
  update(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('productId', id) productId: string,
    @Body(new ZodPipe(productInputSchema)) body: ProductInput,
  ): Promise<ManagedProduct> {
    return this.service.update(actor, businessId, productId, body);
  }

  @Delete(':productId')
  @ApiOperation({ summary: 'Arquiva um produto (some do catálogo, sem apagar o histórico).' })
  @ApiJsonResponse(200, managedProductSchema)
  @ApiErrors(403)
  archive(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('productId', id) productId: string,
  ): Promise<ManagedProduct> {
    return this.service.archive(actor, businessId, productId);
  }
}
