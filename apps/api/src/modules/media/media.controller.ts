import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type CreateMediaUploadRequest,
  createMediaUploadRequestSchema,
  type MediaAsset,
  mediaAssetSchema,
  type MediaUploadIntent,
  mediaUploadIntentSchema,
  uuidSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { MediaService } from './media.service.js';

/** Controller fino (ADR 0014): valida entrada, delega ao `MediaService` e serializa. */
@ApiTags('media')
@Controller('media')
@ApiErrors(401)
export class MediaController {
  constructor(@Inject(MediaService) private readonly media: MediaService) {}

  @Post('uploads')
  @HttpCode(201)
  @ApiOperation({
    summary:
      'Intenção de upload direto: valida finalidade, contexto, formato e tamanho e devolve URL pré-assinada curta.',
  })
  @ApiJsonBody(createMediaUploadRequestSchema)
  @ApiJsonResponse(201, mediaUploadIntentSchema)
  @ApiErrors(403, 404, 409, 422)
  createUpload(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createMediaUploadRequestSchema)) body: CreateMediaUploadRequest,
  ): Promise<MediaUploadIntent> {
    return this.media.createUpload(actor, body);
  }

  @Post(':mediaId/complete')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'Confirma o upload e enfileira o processamento; repetir é seguro. A mídia só é usável em `ready`.',
  })
  @ApiJsonResponse(200, mediaAssetSchema)
  @ApiErrors(404, 409)
  complete(
    @CurrentActor() actor: Actor,
    @Param('mediaId', new ZodPipe(uuidSchema)) mediaId: string,
  ): Promise<MediaAsset> {
    return this.media.complete(actor, mediaId);
  }

  @Get(':mediaId')
  @ApiOperation({ summary: 'Estado da mídia e, em `ready`, URLs assinadas curtas dos derivados.' })
  @ApiJsonResponse(200, mediaAssetSchema)
  @ApiErrors(404)
  get(
    @CurrentActor() actor: Actor,
    @Param('mediaId', new ZodPipe(uuidSchema)) mediaId: string,
  ): Promise<MediaAsset> {
    return this.media.get(actor, mediaId);
  }
}
