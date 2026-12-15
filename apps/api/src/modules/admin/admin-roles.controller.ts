import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AdminRoleAssignment,
  adminRoleAssignmentSchema,
  type CursorPageQuery,
  cursorPageQuerySchema,
  type GrantAdminRoleRequest,
  grantAdminRoleRequestSchema,
  type RevokeAdminRoleRequest,
  revokeAdminRoleRequestSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { ApiErrors, ApiJsonBody, ApiJsonResponse, ApiPageResponse } from '../../common/openapi.js';
import type { PageResult } from '../../common/page.js';
import { RequestId } from '../../common/request-context.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor, RequireAdminRoles } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { AdminRolesService } from './admin-roles.service.js';

@ApiTags('admin')
@Controller('admin/role-assignments')
@RequireAdminRoles('admin')
@ApiErrors(401, 403)
export class AdminRolesController {
  constructor(@Inject(AdminRolesService) private readonly service: AdminRolesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista concessões administrativas (cursor, ordem estável).' })
  @ApiPageResponse(adminRoleAssignmentSchema)
  @ApiErrors(422)
  list(
    @Query(new ZodPipe(cursorPageQuerySchema)) query: CursorPageQuery,
  ): Promise<PageResult<AdminRoleAssignment>> {
    return this.service.list(query.limit, query.cursor);
  }

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Concede (ou reativa) papel administrativo. Auditado.' })
  @ApiJsonBody(grantAdminRoleRequestSchema)
  @ApiJsonResponse(201, adminRoleAssignmentSchema)
  @ApiErrors(409, 422)
  grant(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(grantAdminRoleRequestSchema)) body: GrantAdminRoleRequest,
    @RequestId() requestId: string,
  ): Promise<AdminRoleAssignment> {
    return this.service.grant(actor, body, requestId);
  }

  @Post(':id/revoke')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Revoga papel administrativo; o último admin ativo não pode ser revogado. Auditado.',
  })
  @ApiJsonBody(revokeAdminRoleRequestSchema)
  @ApiJsonResponse(200, adminRoleAssignmentSchema)
  @ApiErrors(404, 409, 422)
  revoke(
    @CurrentActor() actor: Actor,
    @Param('id', new ZodPipe(z.uuid())) id: string,
    @Body(new ZodPipe(revokeAdminRoleRequestSchema)) body: RevokeAdminRoleRequest,
    @RequestId() requestId: string,
  ): Promise<AdminRoleAssignment> {
    return this.service.revoke(actor, id, body.reason, requestId);
  }
}
