import { Controller, Get, Inject, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { slugSchema, type UnclaimedProfile, unclaimedProfileSchema } from '@bora-marca/contracts';

import { ApiErrors, ApiJsonResponse } from '../../../common/openapi.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { Public } from '../../auth/auth.decorators.js';
import { DiscoveryService } from './discovery.service.js';

@ApiTags('discovery')
@Controller('profiles')
export class ProfilesController {
  constructor(@Inject(DiscoveryService) private readonly service: DiscoveryService) {}

  @Get(':slug')
  @Public()
  @ApiOperation({ summary: 'Página mínima de um perfil não reivindicado.' })
  @ApiJsonResponse(200, unclaimedProfileSchema)
  @ApiErrors(404, 422)
  unclaimed(@Param('slug', new ZodPipe(slugSchema)) slug: string): Promise<UnclaimedProfile> {
    return this.service.unclaimedProfile(slug);
  }
}
