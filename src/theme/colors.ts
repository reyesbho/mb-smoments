// Paleta tomada del logo de Dulces Momentos: café cacao del lettering,
// caramelo de la cinta y cereza de la fruta. Los nombres de las llaves se
// conservan para que todas las pantallas tomen la paleta sin cambios.
const palette = {
  cacao: '#3B2416',
  caramelo: '#A0660F',
  cereza: '#B3262E',
  pistache: '#2F7A4B',
  harina: '#FFFFFF',
  azucar: '#F4F2EF',
} as const;

const colors = {
  // ─── Primarios ─────────────────────────────────────────────────────────────
  primary: palette.caramelo,
  primaryLight: '#C98A2E',
  primaryMuted: 'rgba(160, 102, 15, 0.10)',

  // ─── Fondos ────────────────────────────────────────────────────────────────
  background: palette.azucar,
  surface: palette.harina,
  surfaceMuted: '#F9F8F6',

  // ─── Textos ────────────────────────────────────────────────────────────────
  textPrimary: palette.cacao,
  textSecondary: '#6E5A4C',
  textMuted: '#8F8073',
  textOnPrimary: palette.harina,

  // ─── Bordes ────────────────────────────────────────────────────────────────
  border: '#E4DFD8',
  borderLight: '#EEEAE5',

  // ─── CTA ───────────────────────────────────────────────────────────────────
  // El botón principal usa cacao, no negro: es el café del logo
  black: palette.cacao,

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
