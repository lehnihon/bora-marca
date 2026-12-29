// Gera os PNGs dos ícones de nível do app a partir dos traços de @bora-marca/brand.
// Uso (depois do build do brand): pnpm --filter @bora-marca/api exec node scripts/generate-level-icons.mjs
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

import { levelIconPaths } from '../../../packages/brand/dist/tokens/index.js';

const out = fileURLToPath(new URL('../../mobile/assets/levels/', import.meta.url));
mkdirSync(out, { recursive: true });
for (const [index, path] of levelIconPaths.entries()) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  await sharp(Buffer.from(svg))
    .png()
    .toFile(`${out}level-${String(index + 1)}.png`);
}
