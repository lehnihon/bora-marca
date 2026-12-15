import { invalidQuietHours } from './users.errors.js';

/**
 * Regras puras de perfil, sem banco: testáveis isoladamente e reutilizáveis por qualquer caso de uso.
 * Horário silencioso pode cruzar a meia-noite (`22:00`–`07:30`), mas início e fim não podem coincidir.
 */
export function assertValidQuietHours(startLocal: string, endLocal: string): void {
  if (startLocal === endLocal) throw invalidQuietHours();
}
