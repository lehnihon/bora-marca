import { color, fontSize, radius, space, target } from '@bora-marca/brand';

/**
 * Tema nativo derivado só dos tokens de `@bora-marca/brand` (px numéricos). Famílias carregadas
 * por `expo-font` no layout raiz: Sora (marca) e Manrope (texto), ambas OFL-1.1.
 */
export const fonts = {
  brandSemibold: 'Sora_600SemiBold',
  brandBold: 'Sora_700Bold',
  body: 'Manrope_400Regular',
  bodyMedium: 'Manrope_500Medium',
  bodySemibold: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
} as const;

export const theme = {
  color: {
    canvas: color.surface.canvas,
    raised: color.surface.raised,
    subtle: color.surface.subtle,
    ink: color.text.primary,
    inkSecondary: color.text.secondary,
    inverse: color.text.inverse,
    borderSubtle: color.border.subtle,
    borderStrong: color.border.strong,
    action: color.action.primary,
    focus: color.focus.ring,
    brandPrimary: color.brand.primary,
    level: color.level,
    accent: color.brand.accent,
    error: color.state.error.foreground,
    errorSurface: color.state.error.background,
    success: color.state.success.foreground,
    successSurface: color.state.success.background,
    info: color.state.info.foreground,
    infoSurface: color.state.info.background,
    warning: color.state.warning.foreground,
    warningSurface: color.state.warning.background,
  },
  space,
  radius,
  fontSize,
  /** Alvo mínimo de toque (44px, DESIGN_SYSTEM §4). */
  target,
} as const;

/** Escala compacta do celular (DESIGN_SYSTEM §3.2): um degrau abaixo da do computador. */
const size = (step: keyof typeof fontSize) => ({
  fontSize: fontSize[step].size,
  lineHeight: fontSize[step].lineHeight,
});

export const text = {
  title: { fontFamily: fonts.brandBold, ...size('xl'), color: theme.color.ink },
  heading: { fontFamily: fonts.brandSemibold, ...size('md'), color: theme.color.ink },
  body: { fontFamily: fonts.body, ...size('sm'), color: theme.color.ink },
  lead: { fontFamily: fonts.body, ...size('sm'), color: theme.color.inkSecondary },
  small: { fontFamily: fonts.body, ...size('sm'), color: theme.color.inkSecondary },
  label: { fontFamily: fonts.bodySemibold, ...size('sm'), color: theme.color.ink },
} as const;
