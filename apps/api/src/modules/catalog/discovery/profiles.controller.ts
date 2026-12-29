import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type BusinessProfile,
  businessProfileSchema,
  type PublicProfileIndex,
  publicProfileIndexSchema,
  slugSchema,
  type UnclaimedProfile,
  unclaimedProfileSchema,
  type ViewerOriginQuery,
  viewerOriginQuerySchema,
  type WhatsappLink,
  type WhatsappLinkQuery,
  whatsappLinkQuerySchema,
  whatsappLinkSchema,
} from '@bora-marca/contracts';

import { ApiErrors, ApiJsonResponse } from '../../../common/openapi.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { Public } from '../../auth/auth.decorators.js';
import { DiscoveryService } from './discovery.service.js';

@ApiTags('discovery')
@Controller('profiles')
export class ProfilesController {
  constructor(@Inject(DiscoveryService) private readonly service: DiscoveryService) {}

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Perfis com página pública (plano profissional vigente), para o sitemap.',
  })
  @ApiJsonResponse(200, publicProfileIndexSchema)
  index(): Promise<PublicProfileIndex> {
    return this.service.publicProfileIndex();
  }

  @Get(':slug')
  @Public()
  @ApiOperation({ summary: 'Página mínima de um perfil não reivindicado.' })
  @ApiJsonResponse(200, unclaimedProfileSchema)
  @ApiErrors(404, 422)
  unclaimed(@Param('slug', new ZodPipe(slugSchema)) slug: string): Promise<UnclaimedProfile> {
    return this.service.unclaimedProfile(slug);
  }

  @Get(':slug/public')
  @Public()
  @ApiOperation({ summary: 'Página pública de negócio com plano profissional vigente.' })
  @ApiJsonResponse(200, businessProfileSchema)
  @ApiErrors(404, 422)
  publicProfile(@Param('slug', new ZodPipe(slugSchema)) slug: string): Promise<BusinessProfile> {
    return this.service.profile(slug, { visitor: true });
  }

  /** Perfil gratuito completo só para quem está autenticado. */
  @Get(':slug/details')
  @ApiOperation({ summary: 'Página de um negócio com responsável.' })
  @ApiJsonResponse(200, businessProfileSchema)
  @ApiErrors(401, 404, 422)
  details(
    @Param('slug', new ZodPipe(slugSchema)) slug: string,
    @Query(new ZodPipe(viewerOriginQuerySchema)) query: ViewerOriginQuery,
  ): Promise<BusinessProfile> {
    return this.service.profile(slug, { visitor: false, from: query.from });
  }

  /** Exige sessão: contato de perfil não é exposto a visitante. */
  @Get(':slug/whatsapp')
  @ApiOperation({ summary: 'Atalho para conversar no WhatsApp do negócio.' })
  @ApiJsonResponse(200, whatsappLinkSchema)
  @ApiErrors(401, 404, 422)
  whatsapp(
    @Param('slug', new ZodPipe(slugSchema)) slug: string,
    @Query(new ZodPipe(whatsappLinkQuerySchema)) query: WhatsappLinkQuery,
  ): Promise<WhatsappLink> {
    return this.service.whatsappLink(slug, query.item);
  }
}
