import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const siteRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
export const nextDir = join(siteRoot, '.next');

export function readBuild(path: string): string {
  const file = join(nextDir, path);
  if (!existsSync(file)) {
    throw new Error(
      `${path} não existe: rode \`pnpm --filter @bora-marca/site build\` antes dos testes.`,
    );
  }
  return readFileSync(file, 'utf8');
}

export function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

export function relativeToSite(file: string): string {
  return relative(siteRoot, file);
}

/** Texto visível aproximado: remove scripts, estilos e tags. */
export function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
}
