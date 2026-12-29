import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { color, fontSize, logoAssets, space, spaceUnit, tokens } from '../tokens/index.js';
import { renderThemeCss } from '../scripts/theme-css.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = join(root, '..', '..');

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((v) =>
    v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe('tokens', () => {
  it('usa somente cores hexadecimais de 6 dígitos', () => {
    const values = JSON.stringify(color).match(/"#[^"]*"/g) ?? [];
    expect(values.length).toBeGreaterThan(20);
    for (const value of values) expect(value).toMatch(/^"#[0-9A-F]{6}"$/);
  });

  it('mantém os valores normativos de BRAND.md', () => {
    expect(color.brand).toEqual({ primary: '#1E2A5A', accent: '#F2A900' });
    expect(color.surface.canvas).toBe('#FAFAF7');
    expect(color.text.primary).toBe('#171C2E');
  });

  it('atende os contrastes documentados para texto (WCAG 2.2 AA)', () => {
    const canvas = color.surface.canvas;
    expect(contrast(color.text.primary, canvas)).toBeGreaterThan(15);
    expect(contrast(color.brand.primary, canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color.text.secondary, canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color.text.inverse, color.action.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color.text.primary, color.action.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color.brand.primary, color.surface.subtle)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color.border.strong, canvas)).toBeGreaterThanOrEqual(3);
    for (const state of [...Object.values(color.state), ...Object.values(color.level)]) {
      expect(contrast(state.foreground, state.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(state.foreground, canvas)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('registra que âmbar não serve para texto sobre fundos claros', () => {
    expect(contrast(color.brand.accent, color.surface.canvas)).toBeLessThan(4.5);
    expect(contrast(color.text.inverse, color.brand.accent)).toBeLessThan(4.5);
  });

  it('segue a escala de 4px e tipografia com corpo de 16/24', () => {
    for (const [step, value] of Object.entries(space)) expect(value).toBe(Number(step) * spaceUnit);
    expect(fontSize.md).toEqual({ family: 'body', size: 16, lineHeight: 24 });
    expect(tokens.target.minSize).toBe(44);
  });
});

describe('theme.css', () => {
  const css = renderThemeCss(tokens);

  it('expõe todas as cores de marca, superfície, texto e estado', () => {
    const hexes = new Set(JSON.stringify(color).match(/#[0-9A-F]{6}/g));
    for (const hex of hexes) expect(css).toContain(hex);
    expect(css).toContain('--color-*: initial;');
  });

  it('não contém gradientes, blur ou glow', () => {
    expect(css).not.toMatch(/gradient|blur|backdrop|glow/i);
  });

  it('emite texto, espaçamento e breakpoints em rem para respeitar a fonte do navegador', () => {
    expect(css).toContain('--text-md: 1rem;');
    expect(css).toContain('--text-md--line-height: 1.5rem;');
    expect(css).toContain('--spacing: 0.25rem;');
    expect(css).toContain('--breakpoint-md: 48rem;');
    expect(css).not.toMatch(/--(text|spacing|breakpoint)[^:]*: [0-9.]+px;/);
  });
});

describe('assets de logo', () => {
  const files = readdirSync(join(root, 'assets')).sort();

  it('distribui exatamente os masters oficiais, byte a byte', () => {
    expect(files).toEqual([
      'logo-mark.svg',
      'logo-monochrome.svg',
      'logo-vertical.svg',
      'logo.svg',
    ]);
    for (const file of files) {
      const pkg = readFileSync(join(root, 'assets', file), 'utf8');
      const master = readFileSync(join(repoRoot, 'docs', 'brand', file), 'utf8');
      expect(pkg).toBe(master);
    }
  });

  it.each(Object.values(logoAssets))('$file é vetorial, acessível e autocontido', (asset) => {
    const svg = readFileSync(join(root, 'assets', asset.file), 'utf8');
    expect(svg).toContain(`viewBox="0 0 ${String(asset.width)} ${String(asset.height)}"`);
    expect(svg).toMatch(/<title[\s>]/);
    expect(svg).toMatch(/<desc[\s>]/);
    expect(svg).not.toMatch(/<text[\s>]|<script|<image|base64|@import|<foreignObject/i);
    expect(svg).not.toMatch(/(href|src)="https?:/);
  });
});

describe('fronteira do pacote', () => {
  it('não tem dependências de runtime (sem React, React Native ou server-only)', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as Record<
      string,
      unknown
    >;
    expect(pkg['dependencies']).toBeUndefined();
    expect(pkg['peerDependencies']).toBeUndefined();
  });

  it('não contém componentes, hooks ou JSX', () => {
    for (const file of readdirSync(join(root, 'tokens'))) {
      expect(file).toMatch(/\.ts$/);
      expect(file).not.toMatch(/\.tsx$/);
      const source = readFileSync(join(root, 'tokens', file), 'utf8');
      expect(source).not.toMatch(/from ['"]react|\buse[A-Z]\w*\(/);
    }
  });
});
