#!/usr/bin/env node
// Gera dist/theme.css (CSS custom properties no namespace do Tailwind v4) a partir de dist/tokens.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { renderThemeCss } from './theme-css.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { tokens } = await import(join(root, 'dist/tokens/index.js'));

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/theme.css'), renderThemeCss(tokens));
