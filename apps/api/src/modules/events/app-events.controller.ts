import { Body, Controller, HttpCode, Inject, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { type AppEventRequest, appEventRequestSchema } from '@bora-marca/contracts';
import { z } from 'zod';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { AppEventsService } from './app-events.service.js';

@ApiTags('events')
@Controller('events')
@ApiErrors(401)
export class AppEventsController {
  constructor(@Inject(AppEventsService) private readonly service: AppEventsService) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Registra, no máximo uma vez, a abertura do atalho do WhatsApp.' })
  @ApiJsonBody(appEventRequestSchema)
  @ApiJsonResponse(200, z.object({ recorded: z.literal(true) }))
  @ApiErrors(404, 422)
  record(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(appEventRequestSchema)) body: AppEventRequest,
  ): Promise<{ recorded: true }> {
    return this.service.record(actor, body);
  }
}
