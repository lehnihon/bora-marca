import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AcceptQuote,
  acceptQuoteSchema,
  type CreateQuote,
  createQuoteSchema,
  type CreateServiceRequest,
  createServiceRequestSchema,
  requestDisputeSchema,
  type RequestOptions,
  requestOptionsSchema,
  type RequestTransition,
  requestTransitionSchema,
  type ServiceRequest,
  serviceRequestSchema,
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
import { CurrentActor } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { RequestService } from './request.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('service-requests')
@Controller()
@ApiErrors(401, 404)
export class RequestController {
  constructor(@Inject(RequestService) private readonly service: RequestService) {}

  @Get('profiles/:slug/request-options')
  @ApiOperation({ summary: 'O que se pode pedir a um negócio.' })
  @ApiJsonResponse(200, requestOptionsSchema)
  @ApiErrors(409)
  options(
    @CurrentActor() actor: Actor,
    @Param('slug', new ZodPipe(slugSchema)) slug: string,
  ): Promise<RequestOptions> {
    return this.service.options(actor, slug);
  }

  @Post('service-requests')
  @HttpCode(201)
  @ApiOperation({ summary: 'Pede um orçamento a um negócio.' })
  @ApiIdempotencyKey()
  @ApiJsonBody(createServiceRequestSchema)
  @ApiJsonResponse(201, serviceRequestSchema)
  @ApiErrors(409, 422)
  create(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createServiceRequestSchema)) body: CreateServiceRequest,
    @IdempotencyKey() key: string,
  ): Promise<ServiceRequest> {
    return this.service.create(actor, body, key);
  }

  @Get('me/service-requests')
  @ApiOperation({ summary: 'Pedidos da própria conta (até 100).' })
  @ApiJsonResponse(200, z.array(serviceRequestSchema))
  mine(@CurrentActor() actor: Actor): Promise<ServiceRequest[]> {
    return this.service.mine(actor);
  }

  @Get('businesses/:businessId/service-requests')
  @ApiOperation({ summary: 'Pedidos recebidos pelo negócio (até 100).' })
  @ApiJsonResponse(200, z.array(serviceRequestSchema))
  inbox(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
  ): Promise<ServiceRequest[]> {
    return this.service.inbox(actor, businessId);
  }

  @Get('service-requests/:requestId')
  @ApiOperation({ summary: 'Um pedido de quem participa dele.' })
  @ApiJsonResponse(200, serviceRequestSchema)
  get(@CurrentActor() actor: Actor, @Param('requestId', id) key: string): Promise<ServiceRequest> {
    return this.service.get(actor, key);
  }

  @Post('service-requests/:requestId/quotes')
  @HttpCode(201)
  @ApiOperation({ summary: 'Envia uma proposta; uma nova substitui a anterior.' })
  @ApiIdempotencyKey()
  @ApiJsonBody(createQuoteSchema)
  @ApiJsonResponse(201, serviceRequestSchema)
  @ApiErrors(409, 422)
  quote(
    @CurrentActor() actor: Actor,
    @Param('requestId', id) key: string,
    @Body(new ZodPipe(createQuoteSchema)) body: CreateQuote,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<ServiceRequest> {
    return this.service.quote(actor, key, body, idempotencyKey);
  }

  @Post('service-requests/:requestId/quotes/:quoteId/accept')
  @HttpCode(200)
  @ApiOperation({ summary: 'Aceita uma versão da proposta.' })
  @ApiJsonBody(acceptQuoteSchema)
  @ApiJsonResponse(200, serviceRequestSchema)
  @ApiErrors(409, 422)
  accept(
    @CurrentActor() actor: Actor,
    @Param('requestId', id) key: string,
    @Param('quoteId', id) quoteId: string,
    @Body(new ZodPipe(acceptQuoteSchema)) body: AcceptQuote,
  ): Promise<ServiceRequest> {
    return this.service.accept(actor, key, quoteId, body);
  }

  @Post('service-requests/:requestId/quotes/:quoteId/withdraw')
  @HttpCode(200)
  @ApiOperation({ summary: 'Retira a proposta em aberto.' })
  @ApiJsonResponse(200, serviceRequestSchema)
  @ApiErrors(409)
  withdraw(
    @CurrentActor() actor: Actor,
    @Param('requestId', id) key: string,
    @Param('quoteId', id) quoteId: string,
  ): Promise<ServiceRequest> {
    return this.service.withdraw(actor, key, quoteId);
  }

  @Post('service-requests/:requestId/transitions')
  @HttpCode(200)
  @ApiOperation({ summary: 'Recusa, cancela ou avança o atendimento.' })
  @ApiJsonBody(requestTransitionSchema)
  @ApiJsonResponse(200, serviceRequestSchema)
  @ApiErrors(409, 422)
  transition(
    @CurrentActor() actor: Actor,
    @Param('requestId', id) key: string,
    @Body(new ZodPipe(requestTransitionSchema)) body: RequestTransition,
  ): Promise<ServiceRequest> {
    return this.service.transition(actor, key, body);
  }

  @Post('service-requests/:requestId/payment-report')
  @HttpCode(200)
  @ApiOperation({ summary: 'O cliente declara que pagou direto ao profissional.' })
  @ApiJsonResponse(200, serviceRequestSchema)
  @ApiErrors(409)
  reportPayment(
    @CurrentActor() actor: Actor,
    @Param('requestId', id) key: string,
  ): Promise<ServiceRequest> {
    return this.service.reportPayment(actor, key);
  }

  @Post('service-requests/:requestId/dispute')
  @HttpCode(200)
  @ApiOperation({ summary: 'Contesta a conclusão.' })
  @ApiJsonBody(requestDisputeSchema)
  @ApiJsonResponse(200, serviceRequestSchema)
  @ApiErrors(409, 422)
  dispute(
    @CurrentActor() actor: Actor,
    @Param('requestId', id) key: string,
    @Body(new ZodPipe(requestDisputeSchema)) body: { reason: string },
  ): Promise<ServiceRequest> {
    return this.service.dispute(actor, key, body.reason);
  }
}
