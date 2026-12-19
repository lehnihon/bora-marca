import { writeFile } from 'node:fs/promises';

export const HEARTBEAT_EVERY_MS = 10_000;

/**
 * Sinal de vida do worker para o healthcheck do contêiner: o arquivo só é renovado com as dependências
 * respondendo, então um worker sem banco ou sem fila deixa de parecer saudável.
 */
export async function beat(
  file: string,
  checks: readonly (() => boolean | Promise<boolean>)[],
): Promise<boolean> {
  for (const check of checks) {
    if (!(await check())) return false;
  }
  await writeFile(file, new Date().toISOString());
  return true;
}
