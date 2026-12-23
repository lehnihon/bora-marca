import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type CreateOrder,
  createOrderSchema,
  type Order,
  orderDisputeSchema,
  orderSchema,
  type OrderTransition,
  orderTransitionSchema,
  type Shop,
  shopSchema,
  slugSchema,
  uuidSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { IdempotencyKey } from '../../common/idempotency.decorator.js';
import {
  ApiErrors,
  ApiIdempotencyKey,
  ApiJsonBody,
  ApiJsonResponse,
} from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor, RequireAccountType } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { OrderService } from './order.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('orders')
@Controller()
@ApiErrors(401, 404)
export class OrderController {
  constructor(@Inject(OrderService) private readonly service: OrderService) {}

  @Get('profiles/:slug/shop')
  @ApiOperation({ summary: 'Produtos de um negócio para montar o carrinho.' })
  @ApiJsonResponse(200, shopSchema)
  shop(
    @CurrentActor() actor: Actor,
    @Param('slug', new ZodPipe(slugSchema)) slug: string,
  ): Promise<Shop> {
    return this.service.shop(actor, slug);
  }

  @RequireAccountType('customer')
  @Post('orders')
  @HttpCode(201)
  @ApiOperation({ summary: 'Registra um pedido para retirada, com total recalculado.' })
  @ApiIdempotencyKey()
  @ApiJsonBody(createOrderSchema)
  @ApiJsonResponse(201, orderSchema)
  @ApiErrors(409, 422)
  create(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createOrderSchema)) body: CreateOrder,
    @IdempotencyKey() key: string,
  ): Promise<Order> {
    return this.service.create(actor, body, key);
  }

  @Get('me/orders')
  @ApiOperation({ summary: 'Pedidos da própria conta (até 100).' })
  @ApiJsonResponse(200, z.array(orderSchema))
  mine(@CurrentActor() actor: Actor): Promise<Order[]> {
    return this.service.mine(actor);
  }

  @Get('businesses/:businessId/orders')
  @ApiOperation({ summary: 'Pedidos recebidos pelo negócio (até 100).' })
  @ApiJsonResponse(200, z.array(orderSchema))
  inbox(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
  ): Promise<Order[]> {
    return this.service.inbox(actor, businessId);
  }

  @Get('orders/:orderId')
  @ApiOperation({ summary: 'Um pedido de quem participa dele.' })
  @ApiJsonResponse(200, orderSchema)
  get(@CurrentActor() actor: Actor, @Param('orderId', id) orderId: string): Promise<Order> {
    return this.service.get(actor, orderId);
  }

  @Post('orders/:orderId/transitions')
  @HttpCode(200)
  @ApiOperation({ summary: 'Confirma, recusa, prepara, conclui ou cancela.' })
  @ApiJsonBody(orderTransitionSchema)
  @ApiJsonResponse(200, orderSchema)
  @ApiErrors(409, 422)
  transition(
    @CurrentActor() actor: Actor,
    @Param('orderId', id) orderId: string,
    @Body(new ZodPipe(orderTransitionSchema)) body: OrderTransition,
  ): Promise<Order> {
    return this.service.transition(actor, orderId, body);
  }

  @Post('orders/:orderId/payment-report')
  @HttpCode(200)
  @ApiOperation({ summary: 'O cliente declara que pagou direto ao negócio.' })
  @ApiJsonResponse(200, orderSchema)
  @ApiErrors(409)
  reportPayment(
    @CurrentActor() actor: Actor,
    @Param('orderId', id) orderId: string,
  ): Promise<Order> {
    return this.service.reportPayment(actor, orderId);
  }

  @Post('orders/:orderId/dispute')
  @HttpCode(200)
  @ApiOperation({ summary: 'Contesta a conclusão.' })
  @ApiJsonBody(orderDisputeSchema)
  @ApiJsonResponse(200, orderSchema)
  @ApiErrors(409, 422)
  dispute(
    @CurrentActor() actor: Actor,
    @Param('orderId', id) orderId: string,
    @Body(new ZodPipe(orderDisputeSchema)) body: { reason: string },
  ): Promise<Order> {
    return this.service.dispute(actor, orderId, body.reason);
  }
}
