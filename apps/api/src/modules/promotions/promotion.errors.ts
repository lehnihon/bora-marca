import { PROMOTION_ACTIVE_LIMIT } from '@bora-marca/contracts';

import { conflict, fieldInvalid } from '../../common/errors.js';

export const notEligible = () =>
  conflict('Só negócios aprovados em uma cidade ativa publicam promoções.');
export const activeLimit = () =>
  conflict(`Cada negócio tem até ${String(PROMOTION_ACTIVE_LIMIT)} promoções no ar.`);
export const transitionNotAllowed = () => conflict('Essa promoção não permite essa ação.');
export const alreadyReported = () => conflict('Você já denunciou essa promoção.');
export const reportClosed = () => conflict('Essa denúncia já foi decidida.');
export const unknownItem = (path: 'serviceId' | 'productId') =>
  fieldInvalid(path, 'unknown_item', 'Escolha um item publicado do seu negócio.');
export const unknownCategory = () =>
  fieldInvalid('categorySlug', 'unknown_category', 'Escolha uma categoria da lista.');
