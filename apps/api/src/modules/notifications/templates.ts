import type { DomainEvent, NotificationDraft } from './events.js';

/**
 * Texto de cada evento: compreensível, com cidade, horário local e caminho do registro, sem conteúdo privado na
 * tela bloqueada (FR-NOTIFICATION-003).
 */
export function draftsFor(
  event: DomainEvent,
  context: { readonly cityName: string; readonly localTime: string },
): NotificationDraft[] {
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
