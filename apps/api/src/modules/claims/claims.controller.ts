import { Body, Controller, Get, HttpCode, Inject, Ip, Param, Post, Req, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type Claim,
  type ClaimAppeal,
  claimAppealSchema,
  claimSchema,
  type ManualEvidence,
  manualEvidenceSchema,
  type SendClaimCode,
  sendClaimCodeSchema,
  slugSchema,
  uuidSchema,
  type VerifyClaimCode,
  verifyClaimCodeSchema,
} from '@bora-marca/contracts';
import type { Request, Response } from 'express';
import { z } from 'zod';

import { ApiErrors, ApiJsonBody, ApiJsonResponse } from '../../common/openapi.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { APP_CONFIG, type AppConfig } from '../../config/env.js';
import { CurrentActor, RequireAccountType } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { ClaimsService } from './claims.service.js';
import { deviceId } from './device-id.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('claims')
@Controller()
@ApiErrors(401, 404)
export class ClaimsController {
  constructor(
    @Inject(ClaimsService) private readonly service: ClaimsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @RequireAccountType('professional')
  @Post('profiles/:slug/claims')
  @HttpCode(201)
  @ApiOperation({ summary: 'Abre (ou retoma) a reivindicação de um perfil.' })
  @ApiJsonResponse(201, claimSchema)
  @ApiErrors(409, 422)
  start(
    @CurrentActor() actor: Actor,
    @Param('slug', new ZodPipe(slugSchema)) slug: string,
  ): Promise<Claim> {
    return this.service.start(actor, slug);
  }

  @Get('me/claims')
  @ApiOperation({ summary: 'Reivindicações da própria conta (até 50, mais recentes).' })
  @ApiJsonResponse(200, z.array(claimSchema))
  mine(@CurrentActor() actor: Actor): Promise<Claim[]> {
    return this.service.mine(actor);
  }

  @Get('claims/:claimId')
  @ApiOperation({ summary: 'Uma reivindicação da própria conta.' })
  @ApiJsonResponse(200, claimSchema)
  get(@CurrentActor() actor: Actor, @Param('claimId', id) claimId: string): Promise<Claim> {
    return this.service.get(actor, claimId);
  }

  @Post('claims/:claimId/codes')
  @HttpCode(200)
  @ApiOperation({ summary: 'Envia um código ao contato comercial do perfil.' })
  @ApiJsonBody(sendClaimCodeSchema)
  @ApiJsonResponse(200, claimSchema)
  @ApiErrors(409, 422, 429, 503)
  sendCode(
    @CurrentActor() actor: Actor,
    @Param('claimId', id) claimId: string,
    @Body(new ZodPipe(sendClaimCodeSchema)) body: SendClaimCode,
    @Ip() ip: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<Claim> {
    const device = deviceId(req, res, !this.config.isLocal);
    return this.service.sendCode(actor, claimId, body.channel, ip, device);
  }

  @Post('claims/:claimId/verify')
  @HttpCode(200)
  @ApiOperation({ summary: 'Confere o código e, se correto, torna a conta responsável.' })
  @ApiJsonBody(verifyClaimCodeSchema)
  @ApiJsonResponse(200, claimSchema)
  @ApiErrors(409, 422)
  verify(
    @CurrentActor() actor: Actor,
    @Param('claimId', id) claimId: string,
    @Body(new ZodPipe(verifyClaimCodeSchema)) body: VerifyClaimCode,
  ): Promise<Claim> {
    return this.service.verifyCode(actor, claimId, body.code);
  }

  @Post('claims/:claimId/evidence')
  @HttpCode(200)
  @ApiOperation({ summary: 'Envia CNPJ e comprovante para revisão manual.' })
  @ApiJsonBody(manualEvidenceSchema)
  @ApiJsonResponse(200, claimSchema)
  @ApiErrors(409, 422)
  evidence(
    @CurrentActor() actor: Actor,
    @Param('claimId', id) claimId: string,
    @Body(new ZodPipe(manualEvidenceSchema)) body: ManualEvidence,
  ): Promise<Claim> {
    return this.service.submitEvidence(actor, claimId, body);
  }

  @Post('claims/:claimId/cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Desiste da reivindicação em andamento.' })
  @ApiJsonResponse(200, claimSchema)
  @ApiErrors(409)
  cancel(@CurrentActor() actor: Actor, @Param('claimId', id) claimId: string): Promise<Claim> {
    return this.service.cancel(actor, claimId);
  }

  @Post('claims/:claimId/appeal')
  @HttpCode(200)
  @ApiOperation({ summary: 'Recorre de uma rejeição, uma única vez.' })
  @ApiJsonBody(claimAppealSchema)
  @ApiJsonResponse(200, claimSchema)
  @ApiErrors(409, 422)
  appeal(
    @CurrentActor() actor: Actor,
    @Param('claimId', id) claimId: string,
    @Body(new ZodPipe(claimAppealSchema)) body: ClaimAppeal,
  ): Promise<Claim> {
    return this.service.appeal(actor, claimId, body.reason);
  }
}
