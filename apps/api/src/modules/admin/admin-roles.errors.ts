import { conflict, fieldInvalid } from '../../common/errors.js';

/** Erros de regra do módulo admin-roles (ADR 0014): mensagens PT-BR num só lugar. */
export const targetUserNotFound = () =>
  fieldInvalid('userId', 'not_found', 'Usuário não encontrado.');
export const roleAlreadyActive = () => conflict('Papel já está ativo para este usuário.');
export const roleAlreadyRevoked = () => conflict('Papel já está revogado.');
export const lastActiveAdmin = () => conflict('Não é possível revogar o último admin ativo.');
export const invalidCursor = () => fieldInvalid('cursor', 'invalid_cursor', 'Cursor inválido.');
