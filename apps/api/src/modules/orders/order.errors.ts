import { conflict, fieldInvalid } from '../../common/errors.js';

export const orderActionNotAllowed = () => conflict('Esta ação não vale mais para o pedido.');
export const ownShop = () => conflict('Você administra este negócio.');
export const priceChanged = () =>
  conflict('Os preços mudaram. Recarregue a página e confira o total.');
export const itemUnavailable = () =>
  fieldInvalid('items', 'unavailable', 'Um dos itens não pode ser pedido por aqui agora.');
export const tooSoon = () =>
  fieldInvalid('requestedAt', 'too_soon', 'Escolha uma data e um horário mais adiante.');
export const outsideHours = () =>
  fieldInvalid(
    'requestedAt',
    'outside_hours',
    'Escolha um horário em que o negócio está atendendo.',
  );
export const orderReasonRequired = () => fieldInvalid('reason', 'required', 'Explique o motivo.');
