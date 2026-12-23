import { Body, Controller, Delete, Get, Inject, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type CursorPageQuery,
  cursorPageQuerySchema,
  type ManagedItem,
  managedItemSchema,
  type ItemInput,
  itemInputSchema,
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
import { ItemsService } from './items.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('items')
@Controller('businesses/:businessId/items')
@ApiErrors(401, 404)
export class ItemsController {
  constructor(@Inject(ItemsService) private readonly service: ItemsService) {}

  @Get()
  @ApiOperation({ summary: 'Itens do negócio, inclusive rascunhos (owner ou manager).' })
  @ApiPageResponse(managedItemSchema)
  @ApiErrors(422)
  list(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<ManagedItem>> {
    return this.service.list(actor, businessId, query.limit, query.cursor);
  }

  @Get(':itemId')
  @ApiOperation({ summary: 'Um item do negócio.' })
  @ApiJsonResponse(200, managedItemSchema)
  get(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('itemId', id) itemId: string,
  ): Promise<ManagedItem> {
    return this.service.get(actor, businessId, itemId);
  }

  @Post()
  @ApiOperation({ summary: 'Cadastra um item.' })
  @ApiJsonBody(itemInputSchema)
  @ApiJsonResponse(201, managedItemSchema)
  @ApiErrors(403, 422)
  create(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Body(new ZodPipe(itemInputSchema)) body: ItemInput,
  ): Promise<ManagedItem> {
    return this.service.create(actor, businessId, body);
  }

  @Put(':itemId')
  @ApiOperation({ summary: 'Substitui os dados de um item.' })
  @ApiJsonBody(itemInputSchema)
  @ApiJsonResponse(200, managedItemSchema)
  @ApiErrors(403, 422)
  update(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('itemId', id) itemId: string,
    @Body(new ZodPipe(itemInputSchema)) body: ItemInput,
  ): Promise<ManagedItem> {
    return this.service.update(actor, businessId, itemId, body);
  }

  @Delete(':itemId')
  @ApiOperation({ summary: 'Arquiva um item (some do catálogo, sem apagar o histórico).' })
  @ApiJsonResponse(200, managedItemSchema)
  @ApiErrors(403)
  archive(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('itemId', id) itemId: string,
  ): Promise<ManagedItem> {
    return this.service.archive(actor, businessId, itemId);
  }
}
