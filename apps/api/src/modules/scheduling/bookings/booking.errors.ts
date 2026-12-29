import { DomainError, conflict, fieldInvalid } from '../../../common/errors.js';

export const slotTaken = () =>
  conflict('Este horário acabou de ser ocupado ou não está mais disponível. Escolha outro.');
export const actionNotAllowed = () => conflict('Esta ação não vale mais para o agendamento.');
export const staffUnavailable = () =>
  fieldInvalid('staffId', 'unavailable_staff', 'Este profissional não faz o serviço.');
export const priceChanged = () =>
  conflict('Os preços mudaram. Recarregue a página e confira o total.');
export const unbookable = () => conflict('Este serviço não está aceitando agendamentos.');

/** Limites anti-abuso (TASK-023): só contam horários que ainda não terminaram. */
export const sameProviderLimit = () =>
  new DomainError(
    'booking_limit_reached',
    'Você já tem um horário marcado com este profissional. Cancele para marcar outro.',
  );
export const futureLimit = () =>
  new DomainError(
    'booking_limit_reached',
    'Você já tem 3 horários marcados. Cancele um para marcar outro.',
  );
