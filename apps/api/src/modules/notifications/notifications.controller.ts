import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type InboxQuery,
  inboxQuerySchema,
  type UnreadCount,
  unreadCountSchema,
  type DeviceTokenInput,
  deviceTokenInputSchema,
  deviceTokenSchema,
  type DeliverySummary,
  deliverySummarySchema,
  type FailedDelivery,
  failedDeliverySchema,
  type NotificationItem,
  notificationItemSchema,
  type NotificationPreferences,
  notificationPreferencesSchema,
  uuidSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { ApiErrors, ApiJsonBody, ApiJsonResponse, ApiPageResponse } from '../../common/openapi.js';
import type { PageResult } from '../../common/page.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CurrentActor, RequireAdminRoles } from '../auth/auth.decorators.js';
import type { Actor } from '../authz/actor.js';
import { NotificationsService } from './notifications.service.js';

const id = new ZodPipe(uuidSchema);

@ApiTags('notifications')
@Controller('me')
@ApiErrors(401)
export class NotificationsController {
  constructor(@Inject(NotificationsService) private readonly service: NotificationsService) {}

  @Get('notifications')
  @ApiOperation({ summary: 'Avisos da própria conta, dos mais recentes.' })
  @ApiPageResponse(notificationItemSchema)
  @ApiErrors(422)
  inbox(
    @CurrentActor() actor: Actor,
    @Query(new ZodPipe(inboxQuerySchema)) query: InboxQuery,
  ): Promise<PageResult<NotificationItem>> {
    return this.service.inbox(actor, query.limit, query.cursor, query.unread === 'true');
  }

  @Get('notifications/unread-count')
  @ApiOperation({ summary: 'Quantos avisos ainda não foram lidos.' })
  @ApiJsonResponse(200, unreadCountSchema)
  unread(@CurrentActor() actor: Actor): Promise<UnreadCount> {
    return this.service.unreadCount(actor);
  }

  @Post('notifications/read-all')
  @HttpCode(200)
  @ApiOperation({ summary: 'Marca todos os avisos da própria conta como lidos.' })
  @ApiJsonResponse(200, unreadCountSchema)
  readAll(@CurrentActor() actor: Actor): Promise<UnreadCount> {
    return this.service.markAllRead(actor);
  }

  @Post('notifications/:notificationId/read')
  @HttpCode(200)
  @ApiOperation({ summary: 'Marca um aviso da própria conta como lido.' })
  @ApiJsonResponse(200, deviceTokenSchema)
  @ApiErrors(404, 422)
  read(
    @CurrentActor() actor: Actor,
    @Param('notificationId', id) notificationId: string,
  ): Promise<{ id: string }> {
    return this.service.markRead(actor, notificationId);
  }

  @Get('notification-preferences')
  @ApiOperation({ summary: 'Preferências de lembrete por canal.' })
  @ApiJsonResponse(200, notificationPreferencesSchema)
  preferences(@CurrentActor() actor: Actor): Promise<NotificationPreferences> {
    return this.service.preferences(actor);
  }

  @Put('notification-preferences')
  @ApiOperation({ summary: 'Altera as preferências de lembrete.' })
  @ApiJsonBody(notificationPreferencesSchema)
  @ApiJsonResponse(200, notificationPreferencesSchema)
  @ApiErrors(422)
  save(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(notificationPreferencesSchema)) body: NotificationPreferences,
  ): Promise<NotificationPreferences> {
    return this.service.savePreferences(actor, body);
  }

  @Post('device-tokens')
  @HttpCode(200)
  @ApiOperation({ summary: 'Registra o aparelho para push. O token fica cifrado.' })
  @ApiJsonBody(deviceTokenInputSchema)
  @ApiJsonResponse(200, deviceTokenSchema)
  @ApiErrors(422)
  register(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(deviceTokenInputSchema)) body: DeviceTokenInput,
  ): Promise<{ id: string }> {
    return this.service.registerDevice(actor, body);
  }

  @Delete('device-tokens/:tokenId')
  @ApiOperation({ summary: 'Para de enviar push para um aparelho.' })
  @ApiJsonResponse(200, deviceTokenSchema)
  @ApiErrors(404, 422)
  revoke(
    @CurrentActor() actor: Actor,
    @Param('tokenId', id) tokenId: string,
  ): Promise<{ id: string }> {
    return this.service.revokeDevice(actor, tokenId);
  }
}

@ApiTags('admin')
@Controller('admin/notification-deliveries')
@RequireAdminRoles('support_agent', 'admin')
@ApiErrors(401, 403)
export class AdminDeliveriesController {
  constructor(@Inject(NotificationsService) private readonly service: NotificationsService) {}

  @Get('failed')
  @ApiOperation({
    summary: 'Últimas 100 entregas que falharam, sem destino nem conteúdo completo.',
  })
  @ApiJsonResponse(200, z.array(failedDeliverySchema))
  failed(): Promise<FailedDelivery[]> {
    return this.service.failed();
  }

  @Get('summary')
  @ApiOperation({ summary: 'Contagens de entregas das últimas 24 horas e idade da fila.' })
  @ApiJsonResponse(200, deliverySummarySchema)
  summary(): Promise<DeliverySummary> {
    return this.service.summary();
  }

  @Post(':deliveryId/replay')
  @HttpCode(200)
  @ApiOperation({ summary: 'Recoloca uma entrega falha na fila. Auditado.' })
  @ApiJsonResponse(200, deviceTokenSchema)
  @ApiErrors(409, 422)
  replay(
    @CurrentActor() actor: Actor,
    @Param('deliveryId', id) deliveryId: string,
  ): Promise<{ id: string }> {
    return this.service.replay(actor, deliveryId);
  }
}
