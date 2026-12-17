/**
 * Invalidação do cache do CDN para chaves públicas retiradas (ADR 0008, `MEDIA-07`). O adapter real do
 * DigitalOcean CDN entra com a conta (TASK-034, `GOLIVE-05`); até lá, o adapter registra o que seria purgado.
 */
export interface CdnPurgePort {
  /** Idempotente: purgar chave que não está em cache não é erro. */
  purge(keys: readonly string[]): Promise<void>;
}

export const CDN_PURGE = Symbol('CDN_PURGE');

/** Adapter de desenvolvimento e testes: guarda as chaves pedidas, sem chamar nenhum CDN. */
export class RecordingCdnPurge implements CdnPurgePort {
  readonly purged: string[] = [];

  purge(keys: readonly string[]): Promise<void> {
    this.purged.push(...keys);
    return Promise.resolve();
  }
}
