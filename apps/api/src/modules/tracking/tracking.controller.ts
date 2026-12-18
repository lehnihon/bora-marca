import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type TrackingPointInput,
  trackingPointInputSchema,
  type TrackingSession,
  trackingSessionSchema,
  uuidSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { TrackingService } from './tracking.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('tracking')
@Controller()
@ApiErrors(401, 404)
export class TrackingController {
  constructor(@Inject(TrackingService) private readonly service: TrackingService) {}

  @Get('appointments/:appointmentId/tracking')
  @ApiOperation({ summary: 'Compartilhamento de localização de um agendamento.' })
  @ApiJsonResponse(200, trackingSessionSchema)
  appointment(
    @CurrentActor() actor: Actor,
    @Param('appointmentId', id) appointmentId: string,
  ): Promise<TrackingSession> {
    return this.service.bySource(actor, { appointmentId });
  }

  @Get('service-requests/:requestId/tracking')
  @ApiOperation({ summary: 'Compartilhamento de localização de um pedido de serviço.' })
  @ApiJsonResponse(200, trackingSessionSchema)
  request(
    @CurrentActor() actor: Actor,
    @Param('requestId', id) serviceRequestId: string,
  ): Promise<TrackingSession> {
    return this.service.bySource(actor, { serviceRequestId });
  }

  @Post('tracking-sessions/:sessionId/points')
  @HttpCode(200)
  @ApiOperation({ summary: 'Envia uma posição; repetir o mesmo evento não duplica.' })
  @ApiJsonBody(trackingPointInputSchema)
  @ApiJsonResponse(200, trackingSessionSchema)
  @ApiErrors(409, 422)
  point(
    @CurrentActor() actor: Actor,
    @Param('sessionId', id) sessionId: string,
    @Body(new ZodPipe(trackingPointInputSchema)) body: TrackingPointInput,
  ): Promise<TrackingSession> {
    return this.service.addPoint(actor, sessionId, body);
  }

  @Post('tracking-sessions/:sessionId/revoke')
  @HttpCode(200)
  @ApiOperation({ summary: 'Para de compartilhar a localização deste deslocamento.' })
  @ApiJsonResponse(200, trackingSessionSchema)
  revoke(
    @CurrentActor() actor: Actor,
    @Param('sessionId', id) sessionId: string,
  ): Promise<TrackingSession> {
    return this.service.revoke(actor, sessionId);
  }
}
