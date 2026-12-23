import type { DomainEvent, NotificationDraft } from './events.js';

const appointmentTitles = {
  requested: 'Novo pedido de horário',
  booked: 'Novo horário reservado',
  confirmed: 'Horário confirmado',
  rejected: 'Pedido de horário recusado',
  cancelled: 'Horário cancelado',
  expired: 'Pedido de horário expirou sem resposta',
  reschedule_proposed: 'Proposta de novo horário',
  rescheduled: 'Horário remarcado',
  reschedule_rejected: 'Novo horário não aceito',
  on_the_way: 'Profissional a caminho',
  started: 'Atendimento iniciado',
  reassigned: 'Profissional do horário mudou',
  completed: 'Atendimento concluído',
  no_show: 'Ausência registrada',
  disputed: 'Conclusão contestada',
} as const;

function appointmentDraft(
  event: Extract<DomainEvent, { appointmentId: string }>,
  cityName: string,
): NotificationDraft {
  const kind = event.type.slice('appointment.'.length) as keyof typeof appointmentTitles;
  return {
    userId: event.recipientUserId,
    type: 'appointment_update',
    critical: true,
    title: appointmentTitles[kind],
    body:
      event.audience === 'provider'
        ? `${event.customerName} · ${event.itemName}: ${event.when}.`
        : `${event.businessName} (${cityName}): ${event.itemName}, ${event.when}.`,
    data: {
      route: `/appointments/${event.appointmentId}`,
      subject: `appointment:${event.appointmentId}`,
    },
    cityId: event.cityId,
    deduplicationKey: `${event.type}:${event.appointmentId}:${String(event.version)}`,
  };
}

const requestTitles = {
  not_selected: 'Outra proposta foi escolhida',
  invited: 'Novo pedido de orçamento na sua categoria',
  created: 'Novo pedido de orçamento',
  quoted: 'Você recebeu um orçamento',
  accepted: 'Orçamento aceito',
  declined: 'Pedido recusado',
  cancelled: 'Pedido cancelado',
  expired: 'Pedido expirou sem contratação',
  on_the_way: 'Profissional a caminho',
  started: 'Atendimento iniciado',
  completed: 'Atendimento concluído',
  disputed: 'Conclusão contestada',
} as const;

function requestDraft(
  event: Extract<DomainEvent, { requestId: string }>,
  cityName: string,
): NotificationDraft {
  const kind = event.type.slice('quote_request.'.length) as keyof typeof requestTitles;
  return {
    userId: event.recipientUserId,
    type: kind === 'quoted' || kind === 'accepted' ? 'quote_update' : 'service_request_update',
    critical: true,
    title: requestTitles[kind],
    body: `${event.businessName} (${cityName}): ${event.categoryName}.`,
    data: {
      // Quem não foi escolhido já não vê o pedido: o aviso leva à caixa de oportunidades.
      route: event.inviteeBusinessId
        ? `/business/${event.inviteeBusinessId}/opportunities`
        : `/requests/${event.requestId}`,
      subject: `service_request:${event.requestId}`,
    },
    cityId: event.cityId,
    deduplicationKey: `${event.type}:${event.requestId}:${String(event.version)}`,
  };
}

const orderTitles = {
  created: 'Novo pedido para retirada',
  confirmed: 'Pedido confirmado',
  rejected: 'Pedido recusado',
  preparing: 'Pedido em preparo',
  ready_for_pickup: 'Pedido pronto para retirada',
  completed: 'Pedido concluído',
  cancelled: 'Pedido cancelado',
  expired: 'Pedido expirou sem resposta',
  disputed: 'Conclusão contestada',
} as const;

function orderDraft(
  event: Extract<DomainEvent, { orderId: string }>,
  cityName: string,
): NotificationDraft {
  const kind = event.type.slice('order.'.length) as keyof typeof orderTitles;
  return {
    userId: event.recipientUserId,
    type: 'order_update',
    critical: true,
    title: orderTitles[kind],
    body: `${event.businessName} (${cityName}): pedido ${event.orderNumber}.`,
    data: { route: `/orders/${event.orderId}`, subject: `order:${event.orderId}` },
    cityId: event.cityId,
    deduplicationKey: `${event.type}:${event.orderId}:${String(event.version)}`,
  };
}

const subscriptionTitles = {
  activated: 'Plano ativado',
  renewed: 'Plano renovado',
  cancelled: 'Plano cancelado',
  expired: 'Plano encerrado',
} as const;

function subscriptionDraft(
  event: Extract<DomainEvent, { subscriptionId: string }>,
): NotificationDraft {
  return {
    userId: event.recipientUserId,
    type: 'plan_update',
    critical: false,
    title: subscriptionTitles[event.change],
    body: 'Veja o que o seu plano libera na página Plano.',
    data: { route: '/account/plan', subject: `subscription:${event.subscriptionId}` },
    cityId: null,
    deduplicationKey: `${event.type}:${event.subscriptionId}:${String(event.version)}`,
  };
}

function trackingDraft(
  event: Extract<DomainEvent, { sourceId: string }>,
  cityName: string,
): NotificationDraft {
  const appointment = event.sourceType === 'appointment';
  return {
    userId: event.recipientUserId,
    type: 'tracking_update',
    critical: false,
    title:
      event.type === 'tracking.arrived'
        ? 'Profissional chegou'
        : 'Compartilhamento de localização encerrado',
    body: `${event.businessName} (${cityName}).`,
    data: {
      route: `/${appointment ? 'appointments' : 'requests'}/${event.sourceId}`,
      subject: `${event.sourceType}:${event.sourceId}`,
    },
    cityId: event.cityId,
    deduplicationKey: `${event.type}:${event.sourceId}:${String(event.version)}`,
  };
}

const moderationTitles = {
  hidden: 'Sua avaliação foi ocultada',
  restored: 'Sua avaliação voltou a aparecer',
  upheld: 'Recurso da avaliação negado',
} as const;

function reviewDraft(
  event: Extract<DomainEvent, { reviewId: string }>,
  cityName: string,
): NotificationDraft {
  return {
    userId: event.recipientUserId,
    type: 'review_request',
    // Moderação é essencial para o autor; avaliação nova, não (PRD §14).
    critical: event.type === 'review.moderation_updated',
    title:
      event.type === 'review.received'
        ? 'Você recebeu uma avaliação'
        : moderationTitles[event.outcome ?? 'hidden'],
    body: `${event.businessName} (${cityName}).`,
    data: { route: event.route, subject: `review:${event.reviewId}` },
    cityId: event.cityId,
    deduplicationKey: `${event.type}:${event.reviewId}:${String(event.version)}`,
  };
}

/**
 * Texto de cada evento: compreensível, com cidade, horário local e caminho do registro, sem conteúdo privado na
 * tela bloqueada (FR-NOTIFICATION-003).
 */
export function draftsFor(
  event: DomainEvent,
  context: { readonly cityName: string; readonly localTime: string },
): NotificationDraft[] {
  if ('appointmentId' in event) return [appointmentDraft(event, context.cityName)];
  if ('requestId' in event) return [requestDraft(event, context.cityName)];
  if ('orderId' in event) return [orderDraft(event, context.cityName)];
  if ('subscriptionId' in event) return [subscriptionDraft(event)];
  if ('reviewId' in event) return [reviewDraft(event, context.cityName)];
  if ('sourceId' in event) return [trackingDraft(event, context.cityName)];
  if (!('claimId' in event)) {
    const published = event.type === 'business.approved';
    return [
      {
        userId: event.recipientUserId,
        type: 'security',
        critical: true,
        title: published ? 'Seu perfil foi aprovado' : 'Seu perfil não foi aprovado',
        body: published
          ? `${event.businessName} já aparece para clientes em ${context.cityName}.`
          : `${event.businessName} não foi publicado em ${context.cityName}.`,
        data: { route: `/business/${event.businessId}`, subject: `business:${event.businessId}` },
        cityId: event.cityId,
        deduplicationKey: `${event.type}:${event.businessId}`,
      },
    ];
  }
  const approved = event.type === 'claim.approved';
  return [
    {
      userId: event.recipientUserId,
      type: 'security',
      critical: true,
      title: approved ? 'Reivindicação aprovada' : 'Reivindicação não aprovada',
      body: approved
        ? `Você agora responde por ${event.businessName} (${context.cityName}). ${context.localTime}.`
        : `Não confirmamos seu vínculo com ${event.businessName} (${context.cityName}). ${context.localTime}.`,
      data: { route: `/claims/${event.claimId}`, subject: `claim:${event.claimId}` },
      cityId: event.cityId,
      deduplicationKey: `${event.type}:${event.claimId}:${String(event.version)}`,
    },
  ];
}
