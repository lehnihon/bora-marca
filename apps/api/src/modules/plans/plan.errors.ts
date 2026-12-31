import { conflict, fieldInvalid } from '../../common/errors.js';

export const alreadySubscribed = () => conflict('Já existe um plano vigente para este titular.');
export const subscriptionClosed = () => conflict('Esta concessão já foi encerrada.');
export const unknownHolder = () =>
  fieldInvalid('userEmail', 'unknown_user', 'Não há conta com este e-mail.');
export const notAManager = () =>
  fieldInvalid('businessSlug', 'not_a_manager', 'A conta não administra esse negócio.');
export const bonusLimit = () =>
  conflict('O negócio já tem fotos extras vigentes; o limite é de 2 ao mesmo tempo.');
export const unknownBusiness = () =>
  fieldInvalid('businessSlug', 'unknown_business', 'Não há negócio com este endereço.');
export const catalogLimit = (limit: number) =>
  conflict(`Seu plano permite ${String(limit)} itens publicados. Arquive um para publicar outro.`);
export const businessLimit = (limit: number) =>
  conflict(
    limit === 1
      ? 'Seu plano permite 1 negócio. Com o Profissional Plus 3 você pode ter até 3.'
      : `Seu plano permite ${String(limit)} negócios.`,
  );
