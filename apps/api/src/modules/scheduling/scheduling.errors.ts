import { fieldInvalid } from '../../common/errors.js';

export const unknownService = () =>
  fieldInvalid('itemIds', 'unknown_service', 'Item desconhecido.');
export const unknownStaff = () =>
  fieldInvalid('staffId', 'unknown_staff', 'Profissional desconhecido.');
export const alreadySelf = () =>
  fieldInvalid('isSelf', 'already_linked', 'Sua conta já está ligada a outro profissional.');
