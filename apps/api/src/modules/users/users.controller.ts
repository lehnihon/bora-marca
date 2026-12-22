import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type ConsentEventResponse,
  consentEventResponseSchema,
  type ConsentStateResponse,
  consentStateResponseSchema,
  type MeResponse,
  meResponseSchema,
  type RecordConsentRequest,
  recordConsentRequestSchema,
  type UpdateUserPhoto,
  updateUserPhotoSchema,
  type UpdateUserProfileRequest,
  updateUserProfileRequestSchema,
  type UserProfile,
  userProfileSchema,
} from '@bora-marca/contracts';
import type { Response } from 'express';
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
import { UsersService } from './users.service.js';

const userIdParamSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);

/** Controller fino (ADR 0014): valida entrada, delega ao `UsersService` e serializa. */
@ApiTags('users')
@Controller()
@ApiErrors(401)
export class UsersController {
  constructor(@Inject(UsersService) private readonly users: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Conta autenticada, perfil e capacidades.' })
  @ApiJsonResponse(200, meResponseSchema)
  me(@CurrentActor() actor: Actor): Promise<MeResponse> {
    return this.users.me(actor);
  }

  @Patch('me/profile')
  @ApiOperation({
    summary:
      'Atualiza o próprio perfil (nome de exibição, telefone E.164, timezone, horário silencioso).',
  })
  @ApiJsonBody(updateUserProfileRequestSchema)
  @ApiJsonResponse(200, userProfileSchema)
  @ApiErrors(403, 422)
  updateProfile(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(updateUserProfileRequestSchema)) body: UpdateUserProfileRequest,
  ): Promise<UserProfile> {
    return this.users.updateProfile(actor, body);
  }

  @Put('me/photo')
  @ApiOperation({ summary: 'Define ou remove a própria foto de perfil (mídia `customer_photo`).' })
  @ApiJsonBody(updateUserPhotoSchema)
  @ApiJsonResponse(200, userProfileSchema)
  @ApiErrors(403, 422)
  setPhoto(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(updateUserPhotoSchema)) body: UpdateUserPhoto,
  ): Promise<UserProfile> {
    return this.users.setPhoto(actor, body.mediaId);
  }

  @Get('users/:userId/profile')
  @ApiOperation({ summary: 'Perfil de um usuário: só o titular, suporte ou admin.' })
  @ApiJsonResponse(200, userProfileSchema)
  @ApiErrors(404)
  profileOf(
    @CurrentActor() actor: Actor,
    @Param('userId', new ZodPipe(userIdParamSchema)) userId: string,
  ): Promise<UserProfile> {
    return this.users.profileOf(actor, userId);
  }

  @Get('me/consents')
  @ApiOperation({ summary: 'Estado atual dos consentimentos (evento mais recente por tipo).' })
  @ApiJsonResponse(200, consentStateResponseSchema)
  consentState(@CurrentActor() actor: Actor): Promise<ConsentStateResponse> {
    return this.users.consentState(actor);
  }

  @Post('me/consents')
  @HttpCode(201)
  @ApiOperation({
    summary: 'Registra concessão ou revogação de consentimento (append-only, idempotente).',
  })
  @ApiIdempotencyKey()
  @ApiJsonBody(recordConsentRequestSchema)
  @ApiJsonResponse(201, consentEventResponseSchema, 'Evento criado.')
  @ApiJsonResponse(
    200,
    consentEventResponseSchema,
    'Repetição da mesma chave e conteúdo: evento original.',
  )
  @ApiErrors(403, 409, 422)
  async recordConsent(
    @CurrentActor() actor: Actor,
    @IdempotencyKey() idempotencyKey: string,
    @Body(new ZodPipe(recordConsentRequestSchema)) body: RecordConsentRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ConsentEventResponse> {
    const { event, replayed } = await this.users.recordConsent(actor, idempotencyKey, body);
    if (replayed) res.status(200);
    return event;
  }
}
