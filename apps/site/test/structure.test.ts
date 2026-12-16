import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { listFiles, relativeToSite, siteRoot } from './helpers.js';

// Arquivos reconhecidos pelo App Router (AGENTS.md §6; ARCHITECTURE.md §4.2).
const APP_ROUTER_FILES =
  /^(page|layout|loading|error|global-error|not-found|template|default|route|sitemap|robots|manifest|opengraph-image|twitter-image|icon|apple-icon)\.(tsx|ts|svg|png|ico)$|^favicon\.ico$/;

const sourceFiles = ['app', 'screens', 'components', 'hooks', 'lib']
  .flatMap((dir) => listFiles(join(siteRoot, dir)))
  .filter((file) => /\.(ts|tsx)$/.test(file));

describe('organização do App Router', () => {
  it('app/ contém somente arquivos do App Router', () => {
    const files = listFiles(join(siteRoot, 'app'));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(basename(file)).toMatch(APP_ROUTER_FILES);
  });

  it('a rota / só importa a tela de screens/', () => {
    const page = readFileSync(join(siteRoot, 'app/page.tsx'), 'utf8');
    expect(page).toContain("from '../screens/MarketingHomeScreen'");
    expect(page).toContain('<MarketingHomeScreen />');
    expect(page.split('\n').length).toBeLessThan(40);
  });

  it('não marca nenhum módulo com "use client" (site sem JavaScript de aplicação no cliente)', () => {
    for (const file of sourceFiles) {
      expect(readFileSync(file, 'utf8'), relativeToSite(file)).not.toMatch(/^['"]use client['"]/m);
    }
  });

  it('não importa autenticação, banco, contratos autenticados ou formulários', () => {
    for (const file of sourceFiles) {
      expect(readFileSync(file, 'utf8'), relativeToSite(file)).not.toMatch(
        /from ['"](better-auth|@better-auth|drizzle-orm|pg|postgres|@nestjs|@lehnihon\/bit-form|@bora-marca\/(api|contracts))/,
      );
    }
  });

  it('não lê segredos nem variáveis NEXT_PUBLIC_', () => {
    for (const file of sourceFiles) {
      const source = readFileSync(file, 'utf8');
      expect(source, relativeToSite(file)).not.toMatch(
        /DATABASE_URL|BETTER_AUTH|SECRET|PASSWORD|NEXT_PUBLIC_/,
      );
    }
  });

  it('o favicon é o símbolo oficial, byte a byte', () => {
    const icon = readFileSync(join(siteRoot, 'app/icon.svg'), 'utf8');
    const mark = readFileSync(join(siteRoot, '../../packages/brand/assets/logo-mark.svg'), 'utf8');
    expect(icon).toBe(mark);
  });
});
