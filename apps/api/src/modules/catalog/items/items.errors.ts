import { fieldInvalid } from '../../../common/errors.js';

export const duplicateItemName = () =>
  fieldInvalid('name', 'duplicate_name', 'Já existe um item com esse nome.');
export const unknownItemCategory = () =>
  fieldInvalid('categorySlug', 'unknown_category', 'Categoria desconhecida.');
