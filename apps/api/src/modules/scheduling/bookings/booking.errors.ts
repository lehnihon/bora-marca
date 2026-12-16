import { conflict, fieldInvalid } from '../../../common/errors.js';

export const slotTaken = () =>
  conflict('Este horário acabou de ser ocupado ou não está mais disponível. Escolha outro.');
export const actionNotAllowed = () => conflict('Esta ação não vale mais para o agendamento.');
export const staffUnavailable = () =>
  fieldInvalid('staffId', 'unavailable_staff', 'Este profissional não faz o serviço.');
export const unbookable = () => conflict('Este serviço não está aceitando agendamentos.');
