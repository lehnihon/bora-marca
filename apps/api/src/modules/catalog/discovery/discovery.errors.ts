import { fieldInvalid } from '../../../common/errors.js';

export const unknownCategory = () =>
  fieldInvalid('category', 'unknown_category', 'Categoria desconhecida.');
export const unknownNeighborhood = () =>
  fieldInvalid('neighborhood', 'unknown_neighborhood', 'Bairro desconhecido.');
