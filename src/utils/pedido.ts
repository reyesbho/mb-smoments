import type { Pedido, PedidoEstatus, PedidoPagoEstatus, PedidoProductoItem, PedidoTipoPago } from '../types';
import { fechaDe, inicioDelDia, sumarDias } from './fecha';

// Mismos textos que el portal
export const ESTATUS_LABEL: Record<PedidoEstatus, string> = {
  TODO: 'Por hacer', DONE: 'Entregado', CANCELED: 'Cancelado', DELETE: 'Eliminado',
};
export const PAGO_LABEL: Record<PedidoPagoEstatus, string> = {
  PENDIENTE: 'Pago pendiente', ABONADO: 'Abonado', PAGADO: 'Pagado',
};
export const TIPO_PAGO_LABEL: Record<PedidoTipoPago, string> = {
  EFECTIVO: 'Efectivo', TRANSFERENCIA: 'Transferencia',
};

export const sumaAbonos = (pedido: Pedido) =>
  (pedido.abonos ?? []).reduce((acc, a) => acc + (a.monto ?? 0), 0);

// Lo que falta por cobrar; 0 si ya está pagado o cancelado
export const porCobrar = (pedido: Pedido) => {
  if (pedido.estatusPago === 'PAGADO' || pedido.estatus === 'CANCELED') return 0;
  return Math.max((pedido.total ?? 0) - sumaAbonos(pedido), 0);
};

// "2 Rosca de reyes, 1 Pastel de tres leches"
export const resumenProductos = (pedido: Pedido) =>
  (pedido.productos ?? []).map((p) => `${p.cantidad} ${p.producto?.name ?? 'Producto'}`).join(', ');

export const contarPiezas = (items: PedidoProductoItem[]) => {
  const n = items.reduce((acc, i) => acc + i.cantidad, 0);
  return `${n} ${n === 1 ? 'pieza' : 'piezas'}`;
};

export const contarEntregas = (n: number) => `${n} ${n === 1 ? 'entrega' : 'entregas'}`;

export interface GrupoPedidos {
  titulo: string;
  data: Pedido[];
}

// Lo pendiente se lee por urgencia; lo cerrado, de lo más nuevo a lo más viejo
export const agruparPedidos = (pedidos: Pedido[], porUrgencia: boolean, ahora = new Date()): GrupoPedidos[] => {
  const orden = [...pedidos].sort((a, b) =>
    (fechaDe(a.fechaEntrega).getTime() - fechaDe(b.fechaEntrega).getTime()) * (porUrgencia ? 1 : -1));
  if (!porUrgencia) return orden.length ? [{ titulo: '', data: orden }] : [];

  const hoy = inicioDelDia(ahora);
  const manana = sumarDias(hoy, 1);
  const pasado = sumarDias(hoy, 2);
  const semana = sumarDias(hoy, 7);
  const entre = (desde: Date | null, hasta: Date | null) => orden.filter((p) => {
    const f = fechaDe(p.fechaEntrega);
    return (!desde || f >= desde) && (!hasta || f < hasta);
  });
  return [
    { titulo: 'Sin cerrar, su entrega ya pasó', data: entre(null, hoy) },
    { titulo: 'Hoy', data: entre(hoy, manana) },
    { titulo: 'Mañana', data: entre(manana, pasado) },
    { titulo: 'Próximos 7 días', data: entre(pasado, semana) },
    { titulo: 'Más adelante', data: entre(semana, null) },
  ].filter((g) => g.data.length > 0);
};
