/**
 * Tokens de marca do Bora Marca (docs/BRAND.md e docs/DESIGN_SYSTEM.md §3).
 *
 * Fonte única dos valores visuais: `dist/theme.css` (CSS custom properties + tema Tailwind v4)
 * é gerado a partir deste módulo. Medidas são números em px para servir também ao React Native.
 * Este pacote não contém componentes, hooks, regras de negócio nem segredos.
 */

export const color = {
  brand: { primary: '#1E2A5A', accent: '#F2A900' },
  surface: { canvas: '#FAFAF7', raised: '#FFFFFF', subtle: '#ECEEF6' },
  text: { primary: '#171C2E', secondary: '#555B70', inverse: '#FAFAF7' },
  border: { subtle: '#CED1DD', strong: '#737991' },
  action: { primary: '#1E2A5A', accent: '#F2A900' },
  focus: { ring: '#1E2A5A' },
  state: {
    success: { foreground: '#216E4E', background: '#E5F2E9' },
    error: { foreground: '#A4342A', background: '#FBE9E5' },
    warning: { foreground: '#7A4B00', background: '#FFF1D6' },
    info: { foreground: '#285F87', background: '#E7F0F7' },
  },
  /** Medalhas dos 5 níveis: sempre com o nome ao lado, nunca só a cor. */
  level: {
    bronze: { foreground: '#8A4B22', background: '#F7E9DF' },
    silver: { foreground: '#55607A', background: '#ECEEF6' },
    gold: { foreground: '#7A4B00', background: '#FFF1D6' },
    platinum: { foreground: '#23666A', background: '#E3F1F2' },
    diamond: { foreground: '#1F56A8', background: '#E4EEFB' },
  },
} as const;

/**
 * Desenho de cada nível (1 Bronze a 5 Diamante), em traços de 24x24: medalha, escudo, troféu, coroa e
 * diamante. A web desenha em SVG; o app usa PNGs gerados destes traços.
 */
export const levelIconPaths = [
  'M8 3l4 7 4-7M12 10a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z',
  'M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z',
  'M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v6M8 20h8',
  'M4 20h16M4 17L3 7l5 4 4-6 4 6 5-4-1 10z',
  'M7 4h10l4 5-9 11L3 9zM3 9h18',
] as const;

export const fontFamily = {
  brand: ['Sora', 'Manrope', 'Avenir Next', 'Segoe UI', 'sans-serif'],
  body: ['Manrope', 'Avenir Next', 'Segoe UI', 'Roboto', 'sans-serif'],
} as const;

/** Pesos permitidos por família (BRAND.md §5). */
export const fontWeight = {
  brand: [600, 700, 800],
  body: [400, 500, 600, 700],
} as const;

export interface FontSizeToken {
  readonly family: 'brand' | 'body';
  readonly size: number;
  readonly lineHeight: number;
}

export const fontSize = {
  xs: { family: 'body', size: 12, lineHeight: 16 },
  sm: { family: 'body', size: 14, lineHeight: 20 },
  md: { family: 'body', size: 16, lineHeight: 24 },
  lg: { family: 'body', size: 18, lineHeight: 28 },
  xl: { family: 'brand', size: 20, lineHeight: 28 },
  '2xl': { family: 'brand', size: 24, lineHeight: 32 },
  '3xl': { family: 'brand', size: 32, lineHeight: 40 },
  '4xl': { family: 'brand', size: 40, lineHeight: 48 },
  '5xl': { family: 'brand', size: 48, lineHeight: 56 },
  display: { family: 'brand', size: 64, lineHeight: 68 },
} as const satisfies Record<string, FontSizeToken>;

/** Escala de 4px (`space.N` = N × 4px). */
export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
  24: 96,
} as const;

export const spaceUnit = 4;

export const radius = { sm: 8, md: 12, lg: 20, full: 9999 } as const;

export const borderWidth = { default: 1, emphasis: 2 } as const;

/** Sombras só em overlay/elemento arrastado; cards e seções usam `none`. */
export const shadow = {
  none: 'none',
  lift: '0 4px 12px rgb(23 32 29 / 8%)',
  overlay: '0 12px 32px rgb(23 32 29 / 14%)',
} as const;

export const motion = {
  duration: { fast: 120, base: 160, slow: 200 },
  easing: { standard: 'cubic-bezier(0.2, 0, 0, 1)' },
} as const;

export const breakpoint = { sm: 640, md: 768, lg: 1024, xl: 1280 } as const;

export const target = { minSize: 44 } as const;

/** Container máximo do site editorial (DESIGN_SYSTEM.md §3.3). */
export const layout = { siteMaxWidth: 1200, readingMeasureCh: 70 } as const;

export const tokens = {
  color,
  fontFamily,
  fontWeight,
  fontSize,
  space,
  spaceUnit,
  radius,
  borderWidth,
  shadow,
  motion,
  breakpoint,
  target,
  layout,
} as const;

export type BrandTokens = typeof tokens;

/** Assets estáticos de logo distribuídos em `@bora-marca/brand/assets/*`. */
export const logoAssets = {
  lockup: {
    file: 'logo.svg',
    width: 600,
    height: 126,
    alt: 'Bora Marca? — Agendamento de serviços',
  },
  vertical: {
    file: 'logo-vertical.svg',
    width: 360,
    height: 426,
    alt: 'Bora Marca? — Agendamento de serviços',
  },
  mark: { file: 'logo-mark.svg', width: 280, height: 280, alt: 'Bora Marca?' },
  monochrome: {
    file: 'logo-monochrome.svg',
    width: 600,
    height: 126,
    alt: 'Bora Marca? — Agendamento de serviços',
  },
} as const;

/** Larguras mínimas digitais (BRAND.md §6). */
export const logoMinSize = { lockupWidth: 160, mark: 24 } as const;
