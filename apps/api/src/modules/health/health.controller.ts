import { Controller, Get, HttpCode, Inject } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { type HealthResponse, healthResponseSchema } from '@bora-marca/contracts';

import { serviceUnavailable } from '../../common/errors.js';
import { ApiErrors, ApiJsonResponse } from '../../common/openapi.js';
import { DatabaseHealth } from '../../database/health.js';
import { Public } from '../auth/auth.decorators.js';

const ok = (): HealthResponse => ({
  status: 'ok',
  service: 'api',
  timestamp: new Date().toISOString(),
});

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(@Inject(DatabaseHealth) private readonly database: DatabaseHealth) {}

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Liveness: o processo responde (não consulta dependências).' })
  @ApiJsonResponse(200, healthResponseSchema)
  health(): HealthResponse {
    return ok();
  }

  @Public()
  @Get('ready')
  @HttpCode(200)
  @ApiOperation({ summary: 'Readiness: o PostgreSQL responde.' })
  @ApiJsonResponse(200, healthResponseSchema)
  @ApiErrors(503)
  async ready(): Promise<HealthResponse> {
    if (!(await this.database.isReachable())) {
      throw serviceUnavailable('Banco de dados indisponível.');
    }
    return ok();
  }
}
