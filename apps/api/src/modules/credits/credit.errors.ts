import { conflict, DomainError, fieldInvalid } from '../../common/errors.js';

export const insufficientCredits = () => new DomainError('insufficient_credits');
export const balanceFull = () => conflict('O saldo dessa conta já está no limite.');
export const unknownAccount = () =>
  fieldInvalid('userEmail', 'unknown_user', 'Não há conta com esse e-mail.');
