import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { type AuthOptions, authOptionsSchema } from '@bora-marca/contracts';

import { APP_CONFIG, type AppConfig } from '../../config/env.js';
import { ApiJsonResponse } from '../../common/openapi.js';
import { Public } from './auth.decorators.js';

@ApiTags('auth')
@Controller('auth-options')
export class AuthOptionsController {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Formas de entrada disponíveis neste ambiente.' })
  @ApiJsonResponse(200, authOptionsSchema)
  options(): AuthOptions {
    return { google: this.config.google !== null };
  }
}
