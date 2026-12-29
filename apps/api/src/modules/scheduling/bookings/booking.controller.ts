import { Body, Controller, Get, HttpCode, Inject, Param, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type Agenda,
  type AgendaQuery,
  agendaQuerySchema,
  agendaSchema,
  type Appointment,
  appointmentSchema,
  type AppointmentTransition,
  appointmentTransitionSchema,
  availableDaysSchema,
  type BookingDaysQuery,
  bookingDaysQuerySchema,
  type BookingOptions,
  bookingOptionsSchema,
  type CreateAppointment,
  createAppointmentSchema,
  type Dispute,
  disputeSchema,
  type OperationalAlerts,
  operationalAlertsSchema,
  type Reassign,
  reassignSchema,
  type Reschedule,
  type RescheduleDecision,
  rescheduleDecisionSchema,
  rescheduleSchema,
  type Slot,
  slotQuerySchema,
  type SlotQuery,
  slotSchema,
  slugSchema,
  uuidSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { IdempotencyKey } from '../../../common/idempotency.decorator.js';
import {
  ApiErrors,
  ApiIdempotencyKey,
  ApiJsonBody,
  ApiJsonResponse,
} from '../../../common/openapi.js';
import { ZodPipe } from '../../../common/zod.pipe.js';
import { CurrentActor, Public, RequireAccountType } from '../../auth/auth.decorators.js';
import type { Actor } from '../../authz/actor.js';
import { BookingService } from './booking.service.js';

const id = new ZodPipe(uuidSchema);
const slug = new ZodPipe(slugSchema);

@ApiTags('booking')
@Controller()
@ApiErrors(401, 404)
export class BookingController {
  constructor(@Inject(BookingService) private readonly service: BookingService) {}

  @Get('profiles/:slug/booking')
  @ApiOperation({ summary: 'Itens que podem ser marcados ou pedidos num negócio.' })
  @ApiJsonResponse(200, bookingOptionsSchema)
  options(@Param('slug', slug) value: string): Promise<BookingOptions> {
    return this.service.options(value);
  }

  @Public()
  @Get('profiles/:slug/booking/slots')
  @ApiOperation({ summary: 'Horários livres de um dia.' })
  @ApiJsonResponse(200, z.array(slotSchema))
  @ApiErrors(409, 422)
  slots(
    @Param('slug', slug) value: string,
    @Query(new ZodPipe(slotQuerySchema)) query: SlotQuery,
  ): Promise<Slot[]> {
    return this.service.slots(value, query);
  }

  @Public()
  @Get('profiles/:slug/booking/days')
  @ApiOperation({ summary: 'Datas com horário livre, num intervalo de até 42 dias.' })
  @ApiJsonResponse(200, availableDaysSchema)
  @ApiErrors(409, 422)
  days(
    @Param('slug', slug) value: string,
    @Query(new ZodPipe(bookingDaysQuerySchema)) query: BookingDaysQuery,
  ): Promise<string[]> {
    return this.service.days(value, query);
  }

  @RequireAccountType('customer')
  @Post('appointments')
  @HttpCode(201)
  @ApiOperation({ summary: 'Reserva um horário livre; nasce confirmado.' })
  @ApiIdempotencyKey()
  @ApiJsonBody(createAppointmentSchema)
  @ApiJsonResponse(201, appointmentSchema)
  @ApiErrors(409, 422)
  create(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createAppointmentSchema)) body: CreateAppointment,
    @IdempotencyKey() key: string,
  ): Promise<Appointment> {
    return this.service.create(actor, body, key);
  }

  @Get('me/appointments')
  @ApiOperation({ summary: 'Agendamentos da própria conta (até 100).' })
  @ApiJsonResponse(200, z.array(appointmentSchema))
  mine(@CurrentActor() actor: Actor): Promise<Appointment[]> {
    return this.service.mine(actor);
  }

  @Get('appointments/:appointmentId')
  @ApiOperation({ summary: 'Um agendamento de quem participa dele.' })
  @ApiJsonResponse(200, appointmentSchema)
  get(@CurrentActor() actor: Actor, @Param('appointmentId', id) key: string): Promise<Appointment> {
    return this.service.get(actor, key);
  }

  @Post('appointments/:appointmentId/transitions')
  @HttpCode(200)
  @ApiOperation({ summary: 'Confirma, recusa, cancela ou avança o atendimento.' })
  @ApiJsonBody(appointmentTransitionSchema)
  @ApiJsonResponse(200, appointmentSchema)
  @ApiErrors(409, 422)
  transition(
    @CurrentActor() actor: Actor,
    @Param('appointmentId', id) key: string,
    @Body(new ZodPipe(appointmentTransitionSchema)) body: AppointmentTransition,
  ): Promise<Appointment> {
    return this.service.transition(
      actor,
      key,
      body.action,
      body.reason,
      body.trackingConsentVersion,
    );
  }

  @Post('appointments/:appointmentId/reschedule')
  @HttpCode(200)
  @ApiOperation({ summary: 'Propõe um novo horário à outra parte.' })
  @ApiJsonBody(rescheduleSchema)
  @ApiJsonResponse(200, appointmentSchema)
  @ApiErrors(409, 422)
  propose(
    @CurrentActor() actor: Actor,
    @Param('appointmentId', id) key: string,
    @Body(new ZodPipe(rescheduleSchema)) body: Reschedule,
  ): Promise<Appointment> {
    return this.service.propose(actor, key, body.startsAt);
  }

  @Post('appointments/:appointmentId/reschedule/decision')
  @HttpCode(200)
  @ApiOperation({ summary: 'Aceita ou recusa o horário proposto.' })
  @ApiJsonBody(rescheduleDecisionSchema)
  @ApiJsonResponse(200, appointmentSchema)
  @ApiErrors(409, 422)
  decide(
    @CurrentActor() actor: Actor,
    @Param('appointmentId', id) key: string,
    @Body(new ZodPipe(rescheduleDecisionSchema)) body: RescheduleDecision,
  ): Promise<Appointment> {
    return this.service.decide(actor, key, body.decision === 'accept');
  }

  @Post('appointments/:appointmentId/staff')
  @HttpCode(200)
  @ApiOperation({ summary: 'Troca o profissional do atendimento.' })
  @ApiJsonBody(reassignSchema)
  @ApiJsonResponse(200, appointmentSchema)
  @ApiErrors(409, 422)
  reassign(
    @CurrentActor() actor: Actor,
    @Param('appointmentId', id) key: string,
    @Body(new ZodPipe(reassignSchema)) body: Reassign,
  ): Promise<Appointment> {
    return this.service.reassign(actor, key, body.staffId);
  }

  @Post('appointments/:appointmentId/payment-report')
  @HttpCode(200)
  @ApiOperation({ summary: 'Declara que o pagamento direto foi feito.' })
  @ApiJsonResponse(200, appointmentSchema)
  @ApiErrors(409)
  reportPaid(
    @CurrentActor() actor: Actor,
    @Param('appointmentId', id) key: string,
  ): Promise<Appointment> {
    return this.service.reportPaid(actor, key);
  }

  @Post('appointments/:appointmentId/dispute')
  @HttpCode(200)
  @ApiOperation({ summary: 'O cliente contesta a conclusão.' })
  @ApiJsonBody(disputeSchema)
  @ApiJsonResponse(200, appointmentSchema)
  @ApiErrors(409, 422)
  dispute(
    @CurrentActor() actor: Actor,
    @Param('appointmentId', id) key: string,
    @Body(new ZodPipe(disputeSchema)) body: Dispute,
  ): Promise<Appointment> {
    return this.service.dispute(actor, key, body.reason);
  }

  @Get('me/businesses/:businessId/agenda')
  @ApiOperation({ summary: 'Agenda do negócio no intervalo, no fuso dele.' })
  @ApiJsonResponse(200, agendaSchema)
  @ApiErrors(422)
  agenda(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Query(new ZodPipe(agendaQuerySchema)) query: AgendaQuery,
  ): Promise<Agenda> {
    return this.service.agenda(actor, businessId, query);
  }

  @Put('me/businesses/:businessId/operational-alerts')
  @ApiOperation({ summary: 'Quem administra liga os lembretes dos atendimentos da equipe.' })
  @ApiJsonBody(operationalAlertsSchema)
  @ApiJsonResponse(200, operationalAlertsSchema)
  @ApiErrors(422)
  operationalAlerts(
    @CurrentActor() actor: Actor,
    @Param('businessId', id) businessId: string,
    @Body(new ZodPipe(operationalAlertsSchema)) body: OperationalAlerts,
  ): Promise<OperationalAlerts> {
    return this.service.setOperationalAlerts(actor, businessId, body.enabled);
  }
}
