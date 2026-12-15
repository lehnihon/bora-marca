#!/usr/bin/env node
// Executa dependency-cruiser nas pastas de código existentes (apps/ ainda pode não existir).
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const dirs = ['packages', 'apps'].filter((dir) => existsSync(dir));
const result = spawnSync(
  'pnpm',
  ['exec', 'depcruise', '--config', '.dependency-cruiser.cjs', ...dirs],
  { stdio: 'inherit' },
);
process.exit(result.status ?? 1);
