import { conflict, fieldInvalid } from '../../../common/errors.js';

export const staleBusiness = () =>
  conflict('O negócio foi alterado por outra pessoa. Recarregue e tente novamente.');
export const unknownQuoteCategory = () =>
  fieldInvalid('quoteCategorySlugs', 'unknown_category', 'Categoria desconhecida.');
