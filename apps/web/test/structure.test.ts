import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { listFiles, relativeToWeb, webRoot } from './helpers';

const APP_ROUTER_FILES =
  /^(page|layout|loading|error|global-error|not-found|template|default|route|icon|apple-icon|robots|sitemap)\.(tsx|ts|svg|png|ico)$/;

const sourceFiles = ['app', 'screens', 'components', 'hooks', 'lib']
  .flatMap((dir) => listFiles(join(webRoot, dir)))
  .filter((file) => /\.(ts|tsx)$/.test(file));
const read = (file: string) => readFileSync(file, 'utf8');

describe('organização do web app (AGENTS.md §6, §8)', () => {
  it('app/ contém somente arquivos do App Router e rotas finas', () => {
    for (const file of listFiles(join(webRoot, 'app'))) {
      expect(basename(file), relativeToWeb(file)).toMatch(APP_ROUTER_FILES);
      expect(read(file).split('\n').length, relativeToWeb(file)).toBeLessThan(60);
    }
  });

  it('o layout raiz e as páginas não são client components', () => {
    for (const file of listFiles(join(webRoot, 'app'))) {
      if (basename(file) === 'error.tsx') continue;
      expect(read(file), relativeToWeb(file)).not.toMatch(/^['"]use client['"]/m);
    }
  });

  it('nenhum token de sessão em storage do browser', () => {
    for (const file of sourceFiles) {
      expect(read(file), relativeToWeb(file)).not.toMatch(
        /localStorage|sessionStorage|document\.cookie/,
      );
    }
  });

  it('fetch só acontece em lib/api e no Better Auth client', () => {
    for (const file of sourceFiles) {
      if (relativeToWeb(file).startsWith('lib/api/')) continue;
      expect(read(file), relativeToWeb(file)).not.toMatch(/\bfetch\(/);
    }
  });

  it('formulários usam só Bit Form: sem outras libs de formulário ou máscara', () => {
    for (const file of sourceFiles) {
      expect(read(file), relativeToWeb(file)).not.toMatch(
        /from ['"](react-hook-form|formik|@tanstack\/react-form|react-final-form|imask|react-imask|react-input-mask|react-number-format|inputmask|cleave\.js)/,
      );
    }
  });

  it('telas montam formulários pelo kit, sem <input> solto', () => {
    for (const file of listFiles(join(webRoot, 'screens'))) {
      expect(read(file), relativeToWeb(file)).not.toMatch(/<input\b|<select\b|<textarea\b/);
    }
  });

  it('o kit cobre todos os tipos de campo exigidos', () => {
    const index = read(join(webRoot, 'components/form/index.ts'));
    for (const name of [
      'TextField',
      'TextareaField',
      'NumberField',
      'MoneyField',
      'PhoneField',
      'CepField',
      'DateField',
      'TimeField',
      'SelectField',
      'ComboboxField',
      'RadioGroupField',
      'CheckboxField',
      'SwitchField',
      'ErrorSummary',
    ]) {
      expect(index).toContain(name);
    }
  });

  it('código server-only fica fora de módulos de cliente', () => {
    const server = read(join(webRoot, 'lib/api/server.ts'));
    expect(server).toMatch(/^import 'server-only';/);
    for (const file of sourceFiles) {
      const source = read(file);
      if (/^['"]use client['"]/m.test(source)) {
        expect(source, relativeToWeb(file)).not.toMatch(
          /lib\/api\/server|server-env|next\/headers/,
        );
      }
      expect(source, relativeToWeb(file)).not.toMatch(
        /NEXT_PUBLIC_|DATABASE_URL|BETTER_AUTH_SECRET/,
      );
    }
  });

  it('o favicon é o símbolo oficial, byte a byte', () => {
    expect(read(join(webRoot, 'app/icon.svg'))).toBe(
      read(join(webRoot, '../../packages/brand/assets/logo-mark.svg')),
    );
  });
});
