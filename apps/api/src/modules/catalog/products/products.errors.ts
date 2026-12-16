import { fieldInvalid } from '../../../common/errors.js';

export const duplicateProductName = () =>
  fieldInvalid('name', 'duplicate_name', 'Já existe um produto com esse nome.');
export const unknownProductCategory = () =>
  fieldInvalid('categorySlug', 'unknown_category', 'Categoria desconhecida.');
