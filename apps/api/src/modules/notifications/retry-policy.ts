/** FR-NOTIFICATION-005/009: críticos até 5 tentativas em 30 min; os demais, 3 em 15 min. */
export const maxAttempts = (critical: boolean) => (critical ? 5 : 3);

/** Espera antes da próxima tentativa: dobra a cada falha, com até 25% de variação. */
export const backoffMs = (attempt: number, random = Math.random()) =>
  Math.round(60_000 * 2 ** (attempt - 1) * (0.75 + random * 0.5));
