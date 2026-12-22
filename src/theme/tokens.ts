import type { TextStyle, ViewStyle } from 'react-native';
import colors from './colors';

// ─── Fuentes ──────────────────────────────────────────────────────────────────
// Igual que el portal: Bricolage en títulos y cifras; el texto corrido usa Hanken.
// El peso va en la familia: con fontWeight Android engrosaría la letra artificialmente.
export const fonts = {
  sans: 'HankenGrotesk_400Regular',
  sansMedium: 'HankenGrotesk_500Medium',
  sansSemi: 'HankenGrotesk_600SemiBold',
  display: 'BricolageGrotesque_600SemiBold',
} as const;

// ─── Escala ───────────────────────────────────────────────────────────────────
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
// sm: botones y campos, md: fotos y opciones, lg: tarjetas
export const radius = { sm: 8, md: 10, lg: 14, pill: 999 } as const;
export const fontSize = { xs: 12, sm: 14, md: 16, lg: 18, xl: 24, xxl: 32 } as const;

// Área táctil mínima (44 pt en iOS; los controles principales usan 48 dp de Android)
export const touch = { min: 44, control: 48 } as const;

// En tablet el contenido se centra en vez de estirarse de lado a lado
export const contenido: ViewStyle = { width: '100%', maxWidth: 680, alignSelf: 'center' };

// Tope para textos en espacios fijos (pestañas, cuadrícula del calendario).
// El resto crece libremente con el tamaño de letra del sistema.
export const MAX_ESCALA = 1.3;

const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

// ─── Estilos de texto ─────────────────────────────────────────────────────────
export const type = {
  // Título de pantalla: el nombre del cliente o del producto
  heading: { fontFamily: fonts.display, fontSize: fontSize.xl, lineHeight: 30, letterSpacing: -0.2, color: colors.textPrimary } as TextStyle,
  // Título de hoja o de barra
  title: { fontFamily: fonts.display, fontSize: fontSize.lg, lineHeight: 24, color: colors.textPrimary } as TextStyle,
  // Cifra protagonista: total y lo que falta cobrar
  figure: { fontFamily: fonts.display, fontSize: fontSize.xxl, lineHeight: 38, letterSpacing: -0.6, color: colors.textPrimary, ...tabular } as TextStyle,
  // Título de sección
  section: { fontFamily: fonts.display, fontSize: fontSize.md, lineHeight: 22, color: colors.textPrimary } as TextStyle,
  body: { fontFamily: fonts.sans, fontSize: fontSize.md, lineHeight: 23, color: colors.textPrimary } as TextStyle,
  strong: { fontFamily: fonts.sansSemi, fontSize: fontSize.md, lineHeight: 22, color: colors.textPrimary } as TextStyle,
  bodySm: { fontFamily: fonts.sans, fontSize: fontSize.sm, lineHeight: 20, color: colors.textPrimary } as TextStyle,
  meta: { fontFamily: fonts.sans, fontSize: fontSize.sm, lineHeight: 20, color: colors.textSecondary } as TextStyle,
  label: { fontFamily: fonts.sansMedium, fontSize: fontSize.sm, lineHeight: 20, color: colors.textPrimary } as TextStyle,
  money: { fontFamily: fonts.sansSemi, fontSize: fontSize.md, lineHeight: 22, color: colors.textPrimary, ...tabular } as TextStyle,
  // Se suma a cualquier estilo con cifras para que queden alineadas
  tabular,
} as const;

// Formato de dinero consistente en toda la app
export const formatMoney = (n: number | undefined | null) =>
  `$${(n ?? 0).toLocaleString('es-MX', { maximumFractionDigits: 2 })}`;
