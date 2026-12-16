import { conflict, fieldInvalid } from '../../common/errors.js';

export const orderActionNotAllowed = () => conflict('Esta ação não vale mais para o pedido.');
export const ownShop = () => conflict('Você administra este negócio.');
export const priceChanged = () =>
  conflict('Os preços mudaram. Recarregue a página e confira o total.');
export const capacityReached = () =>
  conflict('A capacidade desse dia acabou. Escolha outra data ou reduza a quantidade.');
export const itemUnavailable = () =>
  fieldInvalid('items', 'unavailable', 'Um dos itens não pode ser pedido por aqui agora.');
export const invalidOptions = () =>
  fieldInvalid('items', 'invalid_options', 'Confira as opções escolhidas.');
export const tooSoon = () =>
  fieldInvalid('requestedAt', 'too_soon', 'Esse horário não respeita a antecedência dos itens.');
export const orderReasonRequired = () => fieldInvalid('reason', 'required', 'Explique o motivo.');
