import { conflict, fieldInvalid } from '../../common/errors.js';

export const alreadySubscribed = () => conflict('Já existe um plano vigente para este titular.');
export const subscriptionClosed = () => conflict('Esta concessão já foi encerrada.');
export const unknownHolder = () =>
  fieldInvalid('userEmail', 'unknown_user', 'Não há conta com este e-mail.');
export const notAManager = () =>
  fieldInvalid('businessSlug', 'not_a_manager', 'A conta não administra esse negócio.');
export const catalogLimit = (limit: number) =>
  conflict(`Seu plano permite ${String(limit)} itens publicados. Arquive um para publicar outro.`);
