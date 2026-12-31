import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AcceptQuote,
  acceptQuoteSchema,
  type CreateOpenRequest,
  createOpenRequestSchema,
  type LeadPreference,
  leadPreferenceSchema,
  leadPreferenceOptionSchema,
  type LeadPreferenceOption,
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
import { CurrentActor, RequireAccountType } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { OpenRequestService } from './open-request.service.js';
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

  @RequireAccountType('customer')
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

@ApiTags('service-requests')
@Controller()
@ApiErrors(401, 404)
export class OpenRequestController {
  constructor(@Inject(OpenRequestService) private readonly service: OpenRequestService) {}

  @RequireAccountType('customer')
  @Post('open-service-requests')
  @HttpCode(201)
  @ApiOperation({ summary: 'Pede orçamentos a todos os elegíveis de uma categoria.' })
  @ApiIdempotencyKey()
  @ApiJsonBody(createOpenRequestSchema)
  @ApiJsonResponse(201, serviceRequestSchema)
  @ApiErrors(409, 422)
  create(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createOpenRequestSchema)) body: CreateOpenRequest,
    @IdempotencyKey() key: string,
  ): Promise<ServiceRequest> {
    return this.service.create(actor, body, key);
  }

  @Get('businesses/:businessId/opportunities')
  @ApiOperation({ summary: 'Pedidos abertos em que o negócio foi convidado.' })
  @ApiJsonResponse(200, z.array(serviceRequestSchema))
  list(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
  ): Promise<ServiceRequest[]> {
    return this.service.opportunities(actor, businessId);
  }

  @Get('businesses/:businessId/opportunities/:requestId')
  @ApiOperation({ summary: 'Uma oportunidade, sem dados pessoais do cliente.' })
  @ApiJsonResponse(200, serviceRequestSchema)
  get(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('requestId', id) requestId: string,
  ): Promise<ServiceRequest> {
    return this.service.opportunity(actor, businessId, requestId);
  }

  @Post('businesses/:businessId/opportunities/:requestId/quotes')
  @HttpCode(201)
  @ApiOperation({ summary: 'Proposta de um convidado; uma nova substitui a própria.' })
  @ApiIdempotencyKey()
  @ApiJsonBody(createQuoteSchema)
  @ApiJsonResponse(201, serviceRequestSchema)
  @ApiErrors(409, 422)
  quote(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('requestId', id) requestId: string,
    @Body(new ZodPipe(createQuoteSchema)) body: CreateQuote,
    @IdempotencyKey() key: string,
  ): Promise<ServiceRequest> {
    return this.service.quote(actor, businessId, requestId, body, key);
  }

  @Post('businesses/:businessId/opportunities/:requestId/quotes/:quoteId/withdraw')
  @HttpCode(200)
  @ApiOperation({ summary: 'Retira a própria proposta.' })
  @ApiJsonResponse(200, serviceRequestSchema)
  @ApiErrors(409)
  withdraw(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('requestId', id) requestId: string,
    @Param('quoteId', id) quoteId: string,
  ): Promise<ServiceRequest> {
    return this.service.withdraw(actor, businessId, requestId, quoteId);
  }

  @Post('businesses/:businessId/opportunities/:requestId/decline')
  @HttpCode(200)
  @ApiOperation({ summary: 'Dispensa o convite.' })
  @ApiJsonResponse(200, serviceRequestSchema)
  @ApiErrors(409)
  decline(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Param('requestId', id) requestId: string,
  ): Promise<ServiceRequest> {
    return this.service.decline(actor, businessId, requestId);
  }

  @Get('businesses/:businessId/lead-preferences')
  @ApiOperation({ summary: 'Categorias que o negócio orça e quais mandam convite.' })
  @ApiJsonResponse(200, z.array(leadPreferenceOptionSchema))
  preferences(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
  ): Promise<LeadPreferenceOption[]> {
    return this.service.preferences(actor, businessId);
  }

  @Post('businesses/:businessId/lead-preferences')
  @HttpCode(200)
  @ApiOperation({ summary: 'Liga ou desliga convites de uma categoria.' })
  @ApiJsonBody(leadPreferenceSchema)
  @ApiJsonResponse(200, leadPreferenceSchema)
  @ApiErrors(422)
  preference(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Body(new ZodPipe(leadPreferenceSchema)) body: LeadPreference,
  ): Promise<LeadPreference> {
    return this.service.preference(actor, businessId, body);
  }
}
