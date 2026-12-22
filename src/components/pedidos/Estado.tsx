import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import colors from '../../theme/colors';
import { fonts, formatMoney, space, type } from '../../theme/tokens';
import type { Pedido, PedidoEstatus } from '../../types';
import { ESTATUS_LABEL, PAGO_LABEL, porCobrar } from '../../utils/pedido';

const PUNTO: Record<PedidoEstatus, string> = {
  TODO: colors.primaryLight,
  DONE: colors.successText,
  CANCELED: colors.dangerText,
  DELETE: colors.input,
};

// Punto y texto, sin pastilla: en una lista larga el color solo debe llamar cuando hay algo que hacer
export function EstadoPedido({ estatus }: { estatus: PedidoEstatus }) {
  return (
    <View style={styles.estado}>
      {/* Un estatus que la app no conoce (p. ej. uno retirado como BACKLOG) sale neutro en lugar de tronar */}
      <View style={[styles.punto, { backgroundColor: PUNTO[estatus] ?? colors.input }]} />
      <Text style={type.bodySm}>{ESTATUS_LABEL[estatus] ?? String(estatus)}</Text>
    </View>
  );
}

export const textoCobro = (pedido: Pedido) => {
  if (pedido.estatus === 'CANCELED') return 'Sin cobro';
  const falta = porCobrar(pedido);
  return falta > 0 ? `Debe ${formatMoney(falta)}` : PAGO_LABEL[pedido.estatusPago] ?? String(pedido.estatusPago);
};

// Situación del cobro con la cifra que importa: cuánto falta
export function Cobro({ pedido }: { pedido: Pedido }) {
  const tono = pedido.estatus === 'CANCELED' ? styles.neutro
    : porCobrar(pedido) > 0 ? styles.debe
      : pedido.estatusPago === 'PAGADO' ? styles.pagado : styles.abonado;
  return <Text style={[type.bodySm, type.tabular, tono]}>{textoCobro(pedido)}</Text>;
}

const styles = StyleSheet.create({
  estado: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  punto: { width: 8, height: 8, borderRadius: 4 },
  neutro: { color: colors.textSecondary },
  debe: { color: colors.dangerText, fontFamily: fonts.sansMedium },
  pagado: { color: colors.successText },
  abonado: { color: colors.warningText },
});
