// Mismos valores que src/index.css del portal web: es la fuente de verdad de la marca.
// Si un color cambia allá, cambia aquí.
const palette = {
  cacao: '#3B2416',
  caramelo: '#A0660F',
  carameloClaro: '#C98A2E',
  cereza: '#B3262E',
  pistache: '#2F7A4B',
  harina: '#FFFFFF',
  azucar: '#F7F4F0',
} as const;

const colors = {
  // ─── Primarios ─────────────────────────────────────────────────────────────
  primary: palette.caramelo,
  primaryLight: palette.carameloClaro,

  // ─── Fondos: lienzo blanco, las secciones se separan con líneas finas ──────
  background: palette.harina,
  surface: palette.harina,
  surfaceMuted: palette.azucar,
  // Opción elegida y botón presionado
  accent: '#F5EFE7',
  overlay: 'rgba(43, 27, 17, 0.45)',

  // ─── Textos ────────────────────────────────────────────────────────────────
  textPrimary: '#2B1B11',
  textSecondary: '#6B5A4E',
  textMuted: '#6B5A4E',
  textOnPrimary: palette.harina,

  // ─── Bordes ────────────────────────────────────────────────────────────────
  border: '#E9E3DC',
  borderLight: '#E9E3DC',
  // 3:1 sobre blanco: el contorno de un campo tiene que distinguirse (WCAG 1.4.11)
  input: '#978A7F',

  // ─── CTA ───────────────────────────────────────────────────────────────────
  // El botón principal usa cacao, no negro: es el café del logo
  black: palette.cacao,
  blackPressed: '#54392A',

  // ─── Semánticos ────────────────────────────────────────────────────────────
  successBg: '#EEF6F0',
  successText: palette.pistache,
  successBorder: '#BFDCC8',

  // "Por hacer": tono caramelo, no amarillo de alerta
  warningBg: '#FBF3E6',
  warningText: '#8A5A0E',
  warningBorder: '#EBCF9F',

  // Cereza solo para urgencia: pago pendiente, cancelar, eliminar
  dangerBg: '#FBEDEE',
  dangerText: palette.cereza,
  dangerBorder: '#EFC2C5',

  neutralBg: '#F1EEEA',
  neutralText: '#6E6259',
  neutralBorder: '#DDD6CE',
} as const;

export { palette };
export default colors;
