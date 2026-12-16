import type { Appointment, AppointmentStatus, DirectPaymentMethod } from '@bora-marca/contracts';

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  pending_provider: 'Aguardando confirmação',
  confirmed: 'Confirmado',
  on_the_way: 'A caminho',
  in_progress: 'Em atendimento',
  completed: 'Concluído',
  rejected: 'Recusado',
  cancelled: 'Cancelado',
  expired: 'Expirado sem resposta',
  no_show: 'Ausência registrada',
};

export const PAYMENT_LABEL: Record<DirectPaymentMethod, string> = {
  pix: 'Pix',
  cash: 'Dinheiro',
  provider_card_machine: 'Cartão na maquininha do profissional',
  other_direct: 'Outra forma combinada',
};

/** Os horários são sempre exibidos no fuso do negócio, não no do aparelho. */
export const formatDay = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    timeZone,
  }).format(new Date(instant));

export const formatTime = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone }).format(
    new Date(instant),
  );

export const formatWhen = (instant: string, timeZone: string) =>
  `${formatDay(instant, timeZone)}, às ${formatTime(instant, timeZone)}`;

export const statusText = (item: Appointment) =>
  [
    item.awaitingUpdate ? 'Aguardando atualização do profissional' : STATUS_LABEL[item.status],
    item.proposal ? 'com proposta de novo horário' : null,
    item.conflict ? 'conflita com um bloqueio' : null,
    item.disputed ? 'conclusão contestada' : null,
  ]
    .filter(Boolean)
    .join(' · ');

/** Só compartilha o que já está marcado; abrir o WhatsApp não muda nada na Bora Marca. */
export const shareUrl = (item: Appointment) =>
  `https://wa.me/?text=${encodeURIComponent(
    `Marquei ${item.serviceName} com ${item.businessName}: ${formatWhen(item.startsAt, item.timezone)}.`,
  )}`;
