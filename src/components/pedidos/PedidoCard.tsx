import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Badge from '../ui/Badge';
import colors from '../../theme/colors';
import { fonts, fontSize, formatMoney, radius, space, type } from '../../theme/tokens';
import { tsToDate } from '../../types';
import type { Pedido } from '../../types';

interface PedidoCardProps {
  pedido: Pedido;
  onPress: () => void;
}

// Lo que falta por cobrar; 0 si ya está pagado o cancelado
export function saldoPendiente(pedido: Pedido): number {
  if (pedido.estatusPago === 'PAGADO' || pedido.estatus === 'CANCELED') return 0;
  const abonado = (pedido.abonos ?? []).reduce((acc, a) => acc + (a.monto ?? 0), 0);
  return Math.max((pedido.total ?? 0) - abonado, 0);
}

function mismoDia(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// Tarjeta tipo comanda: la fecha de entrega es lo primero que se busca
export default function PedidoCard({ pedido, onPress }: PedidoCardProps) {
  const fecha = tsToDate(pedido.fechaEntrega);
  const hoy = new Date();
  const pendiente = pedido.estatus === 'TODO';
  const esHoy = pendiente && mismoDia(fecha, hoy);
  const atrasado = pendiente && !esHoy && fecha < hoy;

  const dia = fecha.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '');
  const mes = fecha.toLocaleDateString('es-MX', { month: 'short' }).replace('.', '');
  const hora = fecha.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
  const falta = saldoPendiente(pedido);
  const totalItems = pedido.productos.reduce((acc, p) => acc + p.cantidad, 0);

  const fechaTone = esHoy ? styles.fechaHoy : atrasado ? styles.fechaAtrasada : null;
  const fechaText = esHoy || atrasado ? styles.fechaTextInverse : null;

  return (
    <TouchableOpacity
      // Un pedido cancelado ya no requiere atención: se atenúa
      style={[styles.card, pedido.estatus === 'CANCELED' && styles.cancelado]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`Pedido de ${pedido.cliente}, entrega ${fecha.toLocaleString('es-MX')}`}
    >
      <View style={[styles.fecha, fechaTone]}>
        <Text style={[styles.fechaDiaSemana, fechaText]}>{dia}</Text>
        <Text style={[styles.fechaDia, fechaText]}>{fecha.getDate()}</Text>
        <Text style={[styles.fechaMes, fechaText]}>{mes}</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text style={styles.cliente} numberOfLines={1}>{pedido.cliente}</Text>
          <Text style={styles.total}>{formatMoney(pedido.total)}</Text>
        </View>

        <Text style={type.meta} numberOfLines={1}>
          {hora}{pedido.lugarEntrega ? `, ${pedido.lugarEntrega}` : ''}
        </Text>

        <View style={styles.bottomRow}>
          <Badge type="estatus" value={pedido.estatus} />
          {esHoy && <Text style={styles.aviso}>Se entrega hoy</Text>}
          {atrasado && <Text style={[styles.aviso, styles.avisoUrgente]}>Entrega vencida</Text>}
          <View style={styles.spacer} />
          {falta > 0 ? (
            <Text style={styles.falta}>Falta {formatMoney(falta)}</Text>
          ) : (
            <Text style={type.caption}>{totalItems} {totalItems === 1 ? 'producto' : 'productos'}</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: space.md,
    gap: space.md,
    marginBottom: space.sm,
  },
  cancelado: { opacity: 0.6 },
  // ── Bloque de fecha ──
  fecha: {
    width: 56,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.sm,
  },
  fechaHoy: { backgroundColor: colors.primary },
  fechaAtrasada: { backgroundColor: colors.dangerText },
  fechaDiaSemana: { fontSize: fontSize.xs, color: colors.textSecondary },
  fechaDia: { fontFamily: fonts.displayBold, fontSize: fontSize.xl, lineHeight: 32, color: colors.textPrimary },
  fechaMes: { fontSize: fontSize.xs, color: colors.textSecondary },
  fechaTextInverse: { color: colors.textOnPrimary },
  // ── Contenido ──
  body: { flex: 1, gap: space.xs, justifyContent: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  cliente: { flex: 1, fontFamily: fonts.display, fontSize: fontSize.md + 1, color: colors.textPrimary },
  total: { ...type.money },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs },
  spacer: { flex: 1 },
  aviso: { fontSize: fontSize.xs, fontWeight: '600', color: colors.primary },
  avisoUrgente: { color: colors.dangerText },
  falta: { fontSize: fontSize.sm, fontWeight: '600', color: colors.dangerText },
});
