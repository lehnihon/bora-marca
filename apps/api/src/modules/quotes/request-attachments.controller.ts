import { Body, Controller, Delete, Get, Inject, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AddRequestAttachment,
  addRequestAttachmentSchema,
  type RequestAttachments,
  requestAttachmentsSchema,
  uuidSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { RequestAttachmentsService } from './request-attachments.service.js';

@ApiTags('service-requests')
@Controller('service-requests/:requestId/attachments')
@ApiErrors(401)
export class RequestAttachmentsController {
  constructor(
    @Inject(RequestAttachmentsService) private readonly service: RequestAttachmentsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Fotos do pedido, visíveis ao cliente e ao negócio que atende.' })
  @ApiJsonResponse(200, requestAttachmentsSchema)
  @ApiErrors(404, 422)
  list(
    @CurrentActor() actor: Actor,
    @Param('requestId', new ZodPipe(uuidSchema)) requestId: string,
  ): Promise<RequestAttachments> {
    return this.service.list(actor, requestId);
  }

  @Post()
  @ApiOperation({ summary: 'Anexa uma foto já processada, antes do aceite (até 3).' })
  @ApiJsonBody(addRequestAttachmentSchema)
  @ApiJsonResponse(201, requestAttachmentsSchema)
  @ApiErrors(404, 409, 422)
  add(
    @CurrentActor() actor: Actor,
    @Param('requestId', new ZodPipe(uuidSchema)) requestId: string,
    @Body(new ZodPipe(addRequestAttachmentSchema)) body: AddRequestAttachment,
  ): Promise<RequestAttachments> {
    return this.service.add(actor, requestId, body.mediaId);
  }

  @Delete(':mediaId')
  @ApiOperation({ summary: 'Remove uma foto do pedido, antes do aceite.' })
  @ApiJsonResponse(200, requestAttachmentsSchema)
  @ApiErrors(404, 409, 422)
  remove(
    @CurrentActor() actor: Actor,
    @Param('requestId', new ZodPipe(uuidSchema)) requestId: string,
    @Param('mediaId', new ZodPipe(uuidSchema)) mediaId: string,
  ): Promise<RequestAttachments> {
    return this.service.remove(actor, requestId, mediaId);
  }
}
