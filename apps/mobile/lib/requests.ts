import type { ServiceRequestStatus } from '@bora-marca/contracts';

export const REQUEST_STATUS: Record<ServiceRequestStatus, string> = {
  submitted: 'Enviado',
  viewed: 'Visto pelo negócio',
  quoted: 'Com orçamento',
  accepted: 'Orçamento aceito',
  in_progress: 'Em atendimento',
  completed: 'Concluído',
  declined: 'Recusado',
  cancelled: 'Cancelado',
  expired: 'Expirado sem contratação',
};

const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const formatAmount = (minor: number) => money.format(minor / 100);

export const formatShortDate = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone }).format(
    new Date(instant),
  );

export const formatDateTime = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(instant));
