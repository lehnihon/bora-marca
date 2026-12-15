import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { listFiles, relativeToAdmin, adminRoot } from './helpers';

const APP_ROUTER_FILES =
  /^(page|layout|loading|error|global-error|not-found|template|default|route|robots|icon|apple-icon)\.(tsx|ts|svg|png|ico)$/;

const sourceFiles = ['app', 'screens', 'components', 'hooks', 'lib']
  .flatMap((dir) => listFiles(join(adminRoot, dir)))
  .filter((file) => /\.(ts|tsx)$/.test(file));
const read = (file: string) => readFileSync(file, 'utf8');

describe('organização do admin (AGENTS.md §6, §8)', () => {
  it('app/ contém somente arquivos do App Router e rotas finas', () => {
    for (const file of listFiles(join(adminRoot, 'app'))) {
      expect(basename(file), relativeToAdmin(file)).toMatch(APP_ROUTER_FILES);
      expect(read(file).split('\n').length, relativeToAdmin(file)).toBeLessThan(60);
    }
  });

  it('o layout raiz e as páginas não são client components', () => {
    for (const file of listFiles(join(adminRoot, 'app'))) {
      if (basename(file) === 'error.tsx') continue;
      expect(read(file), relativeToAdmin(file)).not.toMatch(/^['"]use client['"]/m);
    }
  });

  it('nenhum token de sessão em storage do browser', () => {
    for (const file of sourceFiles) {
      expect(read(file), relativeToAdmin(file)).not.toMatch(
        /localStorage|sessionStorage|document\.cookie/,
      );
    }
  });

  it('fetch só acontece em lib/api e no Better Auth client', () => {
    for (const file of sourceFiles) {
      if (relativeToAdmin(file).startsWith('lib/api/')) continue;
      expect(read(file), relativeToAdmin(file)).not.toMatch(/\bfetch\(/);
    }
  });

  it('formulários usam só Bit Form: sem outras libs de formulário ou máscara', () => {
    for (const file of sourceFiles) {
      expect(read(file), relativeToAdmin(file)).not.toMatch(
        /from ['"](react-hook-form|formik|@tanstack\/react-form|react-final-form|imask|react-imask|react-input-mask|react-number-format|inputmask|cleave\.js)/,
      );
    }
  });

  it('telas montam formulários pelo kit, sem <input> solto', () => {
    for (const file of listFiles(join(adminRoot, 'screens'))) {
      expect(read(file), relativeToAdmin(file)).not.toMatch(/<input\b|<select\b|<textarea\b/);
    }
  });

  it('o kit cobre todos os tipos de campo exigidos', () => {
    const index = read(join(adminRoot, 'components/form/index.ts'));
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
    const server = read(join(adminRoot, 'lib/api/server.ts'));
    expect(server).toMatch(/^import 'server-only';/);
    for (const file of sourceFiles) {
      const source = read(file);
      if (/^['"]use client['"]/m.test(source)) {
        expect(source, relativeToAdmin(file)).not.toMatch(
          /lib\/api\/server|server-env|next\/headers/,
        );
      }
      expect(source, relativeToAdmin(file)).not.toMatch(
        /NEXT_PUBLIC_|DATABASE_URL|BETTER_AUTH_SECRET/,
      );
    }
  });

  it('páginas protegidas passam pelo guard server-side', () => {
    for (const page of ['app/page.tsx', 'app/access/page.tsx']) {
      expect(read(join(adminRoot, page))).toMatch(/await requireStaff\(/);
    }
    expect(read(join(adminRoot, 'app/access/page.tsx'))).toMatch(
      /requireStaff\(routes\.access, \['admin'\]\)/,
    );
  });

  it('o admin não oferece cadastro público nem importa código do web app', () => {
    expect(listFiles(join(adminRoot, 'app')).some((file) => file.includes('sign-up'))).toBe(false);
    for (const file of sourceFiles) {
      expect(read(file), relativeToAdmin(file)).not.toMatch(/apps\/web|@bora-marca\/web|signUp/);
    }
  });

  it('o favicon é o símbolo oficial, byte a byte', () => {
    expect(read(join(adminRoot, 'app/icon.svg'))).toBe(
      read(join(adminRoot, '../../packages/brand/assets/logo-mark.svg')),
    );
  });
});
