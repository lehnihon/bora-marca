import type { OrderAction, OrderStatus } from '@bora-marca/contracts';

export const ORDER_STATUS: Record<OrderStatus, string> = {
  pending_provider: 'Aguardando confirmação',
  confirmed: 'Confirmado',
  preparing: 'Em preparo',
  ready_for_pickup: 'Pronto para retirada',
  ready_for_delivery: 'Pronto para entrega',
  out_for_delivery: 'Saiu para entrega',
  completed: 'Concluído',
  rejected: 'Recusado',
  cancelled: 'Cancelado',
  expired: 'Expirado sem resposta',
};

export const ORDER_BUTTONS: Partial<Record<OrderAction, string>> = {
  confirm: 'Confirmar pedido',
  prepare: 'Iniciar preparo',
  ready: 'Marcar como pronto',
  complete: 'Registrar retirada',
  report_paid: 'Declarar pagamento feito',
};

export const formatWhen = (instant: string, timeZone: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(instant));
