import { type AdminAlerts, adminAlertsSchema } from '@bora-marca/contracts';
import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ApiErrors, ApiJsonResponse } from '../../common/openapi.js';
import { CurrentActor, RequireAdminRoles } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { AdminAlertsService } from './admin-alerts.service.js';

@ApiTags('admin')
@Controller('admin/alerts')
@RequireAdminRoles('support_agent', 'moderator', 'admin')
@ApiErrors(401, 403)
export class AdminAlertsController {
  constructor(@Inject(AdminAlertsService) private readonly service: AdminAlertsService) {}

  @Get()
  @ApiOperation({ summary: 'Pendências das filas que o papel enxerga, só contagens.' })
  @ApiJsonResponse(200, adminAlertsSchema)
  alerts(@CurrentActor() actor: Actor): Promise<AdminAlerts> {
    return this.service.alerts(actor);
  }
}
