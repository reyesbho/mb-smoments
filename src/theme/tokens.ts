import type { TextStyle } from 'react-native';
import colors from './colors';

// ─── Fuentes ──────────────────────────────────────────────────────────────────
// Bricolage Grotesque solo para títulos, fechas y montos; el texto corrido usa la del sistema.
export const fonts = {
  display: 'BricolageGrotesque_600SemiBold',
  displayBold: 'BricolageGrotesque_700Bold',
  displayMedium: 'BricolageGrotesque_500Medium',
} as const;

// ─── Escala ───────────────────────────────────────────────────────────────────
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 6, md: 12, pill: 999 } as const;
export const fontSize = { xs: 12, sm: 14, md: 16, lg: 20, xl: 28 } as const;

// ─── Estilos de texto ─────────────────────────────────────────────────────────
export const type = {
  // Título de pantalla o de tarjeta principal
  title: { fontFamily: fonts.displayBold, fontSize: fontSize.lg, color: colors.textPrimary } as TextStyle,
  // Cifras grandes: totales y día de entrega
  figure: { fontFamily: fonts.displayBold, fontSize: fontSize.xl, color: colors.textPrimary } as TextStyle,
  // Título de sección: oración normal, sin mayúsculas ni tracking
  section: { fontFamily: fonts.display, fontSize: fontSize.md, color: colors.textPrimary } as TextStyle,
  body: { fontSize: fontSize.md, color: colors.textPrimary } as TextStyle,
  bodySm: { fontSize: fontSize.sm, color: colors.textPrimary } as TextStyle,
  meta: { fontSize: fontSize.sm, color: colors.textSecondary } as TextStyle,
  label: { fontSize: fontSize.sm, fontWeight: '600', color: colors.textSecondary } as TextStyle,
  caption: { fontSize: fontSize.xs, color: colors.textMuted } as TextStyle,
  money: { fontFamily: fonts.display, fontSize: fontSize.md, color: colors.textPrimary } as TextStyle,
} as const;

// Formato de dinero consistente en toda la app
export const formatMoney = (n: number | undefined | null) =>
  `$${(n ?? 0).toLocaleString('es-MX', { maximumFractionDigits: 2 })}`;
