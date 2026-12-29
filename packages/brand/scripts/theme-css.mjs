/**
 * Serializa os tokens como bloco `@theme` do Tailwind CSS v4.
 * Fora do Tailwind, as mesmas variáveis existem como custom properties em `:root`
 * (o Tailwind emite as do `@theme`; `@theme static` garante que todas sejam emitidas).
 */
const px = (value) => `${String(value)}px`;
/**
 * Medidas que acompanham o tamanho de fonte escolhido pela pessoa no navegador saem em `rem`
 * (base de 16px: idêntico ao `px` no padrão). Bordas e raios seguem em `px`.
 */
const rem = (value) => `${String(value / 16)}rem`;
const family = (list) => list.map((name) => (name.includes(' ') ? `'${name}'` : name)).join(', ');

/** @param {import("../tokens/index.js").BrandTokens} t */
export function renderThemeCss(t) {
  const c = t.color;
  const lines = [
    // Paleta neutra/marca: substitui a paleta padrão do Tailwind para impedir cores fora dos tokens.
    '--color-*: initial;',
    '--color-white: #FFFFFF;',
    '--color-transparent: transparent;',
    '--color-current: currentColor;',
    `--color-brand-primary: ${c.brand.primary};`,
    `--color-brand-accent: ${c.brand.accent};`,
    `--color-canvas: ${c.surface.canvas};`,
    `--color-raised: ${c.surface.raised};`,
    `--color-subtle: ${c.surface.subtle};`,
    `--color-ink: ${c.text.primary};`,
    `--color-ink-secondary: ${c.text.secondary};`,
    `--color-inverse: ${c.text.inverse};`,
    `--color-border-subtle: ${c.border.subtle};`,
    `--color-border-strong: ${c.border.strong};`,
    `--color-action-primary: ${c.action.primary};`,
    `--color-action-accent: ${c.action.accent};`,
    `--color-focus: ${c.focus.ring};`,
  ];
  for (const [name, pair] of Object.entries(c.state)) {
    lines.push(
      `--color-${name}: ${pair.foreground};`,
      `--color-${name}-surface: ${pair.background};`,
    );
  }

  for (const [name, pair] of Object.entries(c.level)) {
    lines.push(
      `--color-level-${name}: ${pair.foreground};`,
      `--color-level-${name}-surface: ${pair.background};`,
    );
  }

  lines.push(
    '--font-*: initial;',
    `--font-brand: var(--font-sora, ${family(t.fontFamily.brand)});`,
    `--font-body: var(--font-manrope, ${family(t.fontFamily.body)});`,
    '--text-*: initial;',
  );
  for (const [name, token] of Object.entries(t.fontSize)) {
    lines.push(
      `--text-${name}: ${rem(token.size)};`,
      `--text-${name}--line-height: ${rem(token.lineHeight)};`,
    );
  }

  lines.push(`--spacing: ${rem(t.spaceUnit)};`, '--radius-*: initial;');
  for (const [name, value] of Object.entries(t.radius))
    lines.push(`--radius-${name}: ${px(value)};`);

  lines.push('--shadow-*: initial;');
  for (const [name, value] of Object.entries(t.shadow)) lines.push(`--shadow-${name}: ${value};`);

  lines.push('--breakpoint-*: initial;');
  for (const [name, value] of Object.entries(t.breakpoint))
    lines.push(`--breakpoint-${name}: ${rem(value)};`);

  lines.push(
    `--container-site: ${rem(t.layout.siteMaxWidth)};`,
    `--container-prose: ${String(t.layout.readingMeasureCh)}ch;`,
    '--ease-*: initial;',
    `--ease-standard: ${t.motion.easing.standard};`,
  );
  for (const [name, value] of Object.entries(t.motion.duration))
    lines.push(`--duration-${name}: ${String(value)}ms;`);
  lines.push(
    `--target-min: ${rem(t.target.minSize)};`,
    `--border-default: ${px(t.borderWidth.default)};`,
    `--border-emphasis: ${px(t.borderWidth.emphasis)};`,
  );

  return [
    '/* Gerado por packages/brand/scripts/build-theme.mjs a partir de tokens/index.ts. Não editar. */',
    '@theme static {',
    ...lines.map((line) => `  ${line}`),
    '}',
    '',
  ].join('\n');
}
