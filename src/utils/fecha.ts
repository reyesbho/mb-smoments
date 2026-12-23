import { tsToDate, type FirebaseTimestamp } from '../types';

export const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const dos = (n: number) => String(n).padStart(2, '0');

export const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

// 'DD-MM-YYYY', el formato que espera la API en los filtros
export const toApiDate = (d: Date) => `${dos(d.getDate())}-${dos(d.getMonth() + 1)}-${d.getFullYear()}`;

// 'YYYY-MM-DD' en hora local: sirve de llave y ordena bien
export const claveDia = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;

// Reloj de 24 horas, como en el portal: "09:00"
export const hora = (d: Date) => `${dos(d.getHours())}:${dos(d.getMinutes())}`;

// "21 dic"
export const diaCorto = (d: Date) => `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`;

// "Lunes 21 de diciembre"; el año solo cuando no es el actual
export const diaLargo = (d: Date) => {
  const anio = d.getFullYear() === new Date().getFullYear() ? '' : ` de ${d.getFullYear()}`;
  return mayuscula(`${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}${anio}`);
};

export const inicioDelDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const sumarDias = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const fechaDe = (ts: FirebaseTimestamp | null | undefined) => tsToDate(ts);
