/** Tarefa de tempo executada junto com a outbox (ex.: expirar pedidos sem resposta). */
export interface Sweep {
  run(now: Date): Promise<void>;
}

export const SWEEPS = Symbol('SWEEPS');
