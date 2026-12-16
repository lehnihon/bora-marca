import { fieldInvalid } from '../../../common/errors.js';

export const duplicateServiceName = () =>
  fieldInvalid('name', 'duplicate_name', 'Já existe um serviço com esse nome.');
export const unknownServiceCategory = () =>
  fieldInvalid('categorySlug', 'unknown_category', 'Categoria desconhecida.');
