/**
 * O MapLibre carrega o worker por URL e o worker importa um arquivo vizinho; o empacotador não leva os
 * dois. Eles são copiados para `public/` antes de `dev` e `build`.
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const source = join(dirname(require.resolve('maplibre-gl/package.json')), 'dist');
const target = new URL('../public/maplibre/', import.meta.url);

mkdirSync(target, { recursive: true });
for (const file of ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs']) {
  copyFileSync(join(source, file), new URL(file, target));
}
