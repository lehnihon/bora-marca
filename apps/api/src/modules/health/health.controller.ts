import { Controller, Get, HttpCode, HttpStatus, Inject } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { type HealthResponse, healthResponseSchema } from '@bora-marca/contracts';
import { sql } from 'drizzle-orm';

import { AppHttpError } from '../../common/http-errors.js';
import { ApiErrors, ApiJsonResponse } from '../../common/openapi.js';
import { DATABASE, type Database } from '../../database/client.js';
import { Public } from '../auth/auth.decorators.js';

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Liveness: o processo responde (não consulta dependências).' })
  @ApiJsonResponse(200, healthResponseSchema)
  health(): HealthResponse {
    return { status: 'ok', service: 'api', timestamp: new Date().toISOString() };
  }

  @Public()
  @Get('ready')
  @HttpCode(200)
  @ApiOperation({ summary: 'Readiness: o PostgreSQL responde.' })
  @ApiJsonResponse(200, healthResponseSchema)
  @ApiErrors(503)
  async ready(): Promise<HealthResponse> {
    try {
      await this.db.execute(sql`select 1`);
    } catch {
      throw new AppHttpError(
        HttpStatus.SERVICE_UNAVAILABLE,
        'internal_error',
        'Banco de dados indisponível.',
      );
    }
    return { status: 'ok', service: 'api', timestamp: new Date().toISOString() };
  }
}
