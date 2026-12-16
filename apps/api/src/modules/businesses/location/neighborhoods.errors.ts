import { fieldInvalid, notFound } from '../../../common/errors.js';

export const cityNotFound = () => notFound('Cidade não encontrada.');
export const invalidCursor = () => fieldInvalid('cursor', 'invalid_cursor', 'Cursor inválido.');
