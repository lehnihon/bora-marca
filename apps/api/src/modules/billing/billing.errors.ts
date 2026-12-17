import { conflict, DomainError } from '../../common/errors.js';

export const billingUnavailable = () =>
  new DomainError(
    'service_unavailable',
    'A cobrança está indisponível agora. Tente de novo em instantes.',
  );
export const priceNotSet = () => conflict('Este plano ainda não tem preço definido.');
export const notBilled = () =>
  conflict('Esta assinatura não é cobrada e não pode ser cancelada aqui.');
export const alreadyCancelling = () => conflict('O cancelamento já foi pedido.');
