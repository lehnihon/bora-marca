/**
 * Fila de processamento de mídia (ARCHITECTURE §5.2). Local e testes usam a execução inline (AGENTS §10); o
 * consumer BullMQ com Redis real chega com a `TASK-007`, dona dos consumers do worker. O processamento é
 * idempotente: reenfileirar o mesmo `mediaId` não duplica variantes.
 */
export interface MediaProcessingQueue {
  enqueue(mediaId: string): Promise<void>;
}

export const MEDIA_PROCESSING_QUEUE = Symbol('MEDIA_PROCESSING_QUEUE');

/** Executor inline: processa fora da requisição (sem bloquear a resposta), na mesma instância. */
export class InlineMediaProcessingQueue implements MediaProcessingQueue {
  private readonly running = new Set<Promise<void>>();

  constructor(
    private readonly process: (mediaId: string) => Promise<void>,
    private readonly onError: (mediaId: string, error: unknown) => void,
  ) {}

  enqueue(mediaId: string): Promise<void> {
    const job = new Promise<void>((resolve) => {
      setImmediate(resolve);
    })
      .then(() => this.process(mediaId))
      .catch((error: unknown) => {
        this.onError(mediaId, error);
      })
      .finally(() => {
        this.running.delete(job);
      });
    this.running.add(job);
    return Promise.resolve();
  }

  /** Aguarda os jobs em andamento (testes e desligamento). */
  async drain(): Promise<void> {
    while (this.running.size > 0) await Promise.all([...this.running]);
  }
}
