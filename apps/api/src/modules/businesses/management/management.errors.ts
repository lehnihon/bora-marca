import { conflict, fieldInvalid } from '../../../common/errors.js';

export const staleBusiness = () =>
  conflict('O negócio foi alterado por outra pessoa. Recarregue e tente novamente.');
export const unknownQuoteCategory = () =>
  fieldInvalid('quoteCategorySlugs', 'unknown_category', 'Categoria desconhecida.');
export const pendingBusinessExists = () => conflict('Você já tem um perfil aguardando aprovação.');
export const unknownCity = () => fieldInvalid('citySlug', 'unknown_city', 'Cidade indisponível.');
export const unknownNeighborhood = () =>
  fieldInvalid('neighborhoodSlug', 'unknown_neighborhood', 'Bairro desconhecido.');
export const alreadyDecided = () => conflict('Este perfil já foi analisado.');
