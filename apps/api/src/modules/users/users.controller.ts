import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type ConsentEventResponse,
  consentEventResponseSchema,
  type ConsentStateResponse,
  consentStateResponseSchema,
  idempotencyKeySchema,
  type MeResponse,
  meResponseSchema,
  type RecordConsentRequest,
  recordConsentRequestSchema,
  type UpdateUserProfileRequest,
  updateUserProfileRequestSchema,
  type UserProfile,
  userProfileSchema,
} from '@bora-marca/contracts';
import type { Response } from 'express';
import { z } from 'zod';

import { AppHttpError, notFound, validationFailed } from '../../common/http-errors.js';
import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { canViewUserProfile } from '../authz/policies.js';
import { toConsentEvent, UserConsentsRepository } from './user-consents.repository.js';
import { toUserProfile, UserProfilesRepository } from './user-profiles.repository.js';

const userIdParamSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);

@ApiTags('users')
@Controller()
@ApiErrors(401)
export class UsersController {
  constructor(
    @Inject(UserProfilesRepository) private readonly profiles: UserProfilesRepository,
    @Inject(UserConsentsRepository) private readonly consents: UserConsentsRepository,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Conta autenticada, perfil e capacidades.' })
  @ApiJsonResponse(200, meResponseSchema)
  async me(@CurrentActor() actor: Actor): Promise<MeResponse> {
    const profile = await this.profiles.ensureForUser(actor.userId, actor.name);
    return {
      user: {
        id: actor.userId,
        email: actor.email,
        emailVerified: actor.emailVerified,
        name: actor.name,
      },
      profile: toUserProfile(profile),
      capabilities: { customer: true, adminRoles: [...actor.adminRoles] },
    };
  }

  @Patch('me/profile')
  @ApiOperation({
    summary:
      'Atualiza o próprio perfil (nome de exibição, telefone E.164, timezone, horário silencioso).',
  })
  @ApiJsonBody(updateUserProfileRequestSchema)
  @ApiJsonResponse(200, userProfileSchema)
  @ApiErrors(403, 422)
  async updateProfile(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(updateUserProfileRequestSchema)) body: UpdateUserProfileRequest,
  ): Promise<UserProfile> {
    await this.profiles.ensureForUser(actor.userId, actor.name);
    const result = await this.profiles.update(actor.userId, body);
    if (result === 'invalid_quiet_hours') {
      throw validationFailed([
        {
          path: 'quietHoursEndLocal',
          code: 'custom',
          message: 'Início e fim do horário silencioso devem ser diferentes',
        },
      ]);
    }
    if (!result) throw notFound();
    return toUserProfile(result);
  }

  @Get('users/:userId/profile')
  @ApiOperation({ summary: 'Perfil de um usuário: só o titular, suporte ou admin.' })
  @ApiJsonResponse(200, userProfileSchema)
  @ApiErrors(404)
  async profileOf(
    @CurrentActor() actor: Actor,
    @Param('userId', new ZodPipe(userIdParamSchema)) userId: string,
  ): Promise<UserProfile> {
    // Sem permissão responde 404, como para usuário inexistente: não revela quem existe.
    if (!canViewUserProfile(actor, userId)) throw notFound();
    const row = await this.profiles.findRow(userId);
    if (!row) throw notFound();
    return toUserProfile(row);
  }

  @Get('me/consents')
  @ApiOperation({ summary: 'Estado atual dos consentimentos (evento mais recente por tipo).' })
  @ApiJsonResponse(200, consentStateResponseSchema)
  async consentState(@CurrentActor() actor: Actor): Promise<ConsentStateResponse> {
    const rows = await this.consents.currentState(actor.userId);
    return { current: rows.map(toConsentEvent) };
  }

  @Post('me/consents')
  @HttpCode(201)
  @ApiOperation({
    summary: 'Registra concessão ou revogação de consentimento (append-only, idempotente).',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: 'Chave única por intenção (8–128 caracteres).',
  })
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
    @Headers('idempotency-key') rawKey: string | undefined,
    @Body(new ZodPipe(recordConsentRequestSchema)) body: RecordConsentRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ConsentEventResponse> {
    const key = idempotencyKeySchema.safeParse(rawKey);
    if (!key.success) {
      throw validationFailed([
        {
          path: '',
          code: 'idempotency_key',
          message: 'Header Idempotency-Key ausente ou inválido.',
        },
      ]);
    }
    const result = await this.consents.record(actor.userId, key.data, body);
    if (result.status === 'key_reused') {
      throw new AppHttpError(
        HttpStatus.CONFLICT,
        'idempotency_key_reused',
        'Idempotency-Key já usada com outro conteúdo.',
      );
    }
    if (result.status === 'replayed') res.status(200);
    return toConsentEvent(result.row);
  }
}
