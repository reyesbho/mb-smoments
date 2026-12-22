import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import colors from '../../theme/colors';
import { fonts, fontSize, space, type } from '../../theme/tokens';
import type { Pedido } from '../../types';
import { diaLargo, fechaDe, hora } from '../../utils/fecha';
import { ESTATUS_LABEL, resumenProductos } from '../../utils/pedido';
import { Cobro, EstadoPedido, textoCobro } from './Estado';

interface RenglonPedidoProps {
  pedido: Pedido;
  onPress: () => void;
}

// Renglón de entrega, el mismo del portal: hora, para quién, qué lleva y si falta cobrar
export default function RenglonPedido({ pedido, onPress }: RenglonPedidoProps) {
  const entrega = fechaDe(pedido.fechaEntrega);
  const cerrado = pedido.estatus !== 'TODO';
  const productos = resumenProductos(pedido);
  const lugar = pedido.lugarEntrega || 'Sin lugar de entrega';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.renglon, pressed && styles.presionado]}
      accessibilityRole="button"
      accessibilityLabel={[
        pedido.cliente, `${diaLargo(entrega)}, ${hora(entrega)}`, productos, lugar,
        ESTATUS_LABEL[pedido.estatus] ?? pedido.estatus, textoCobro(pedido),
      ].join('. ')}
    >
      <View style={styles.cuando}>
        <Text style={[styles.hora, cerrado && styles.apagado]}>{hora(entrega)}</Text>
      </View>
      <View style={styles.datos}>
        <View style={styles.fila}>
          <Text style={[type.strong, styles.flex, cerrado && styles.apagado]} numberOfLines={1}>{pedido.cliente}</Text>
          <Cobro pedido={pedido} />
        </View>
        {!!productos && <Text style={type.bodySm} numberOfLines={2}>{productos}</Text>}
        <View style={styles.fila}>
          <Text style={[type.meta, styles.flex]} numberOfLines={1}>{lugar}</Text>
          <EstadoPedido estatus={pedido.estatus} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  renglon: { flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 14, backgroundColor: colors.surface },
  presionado: { backgroundColor: colors.surfaceMuted },
  cuando: { minWidth: 52 },
  hora: { fontFamily: fonts.display, fontSize: fontSize.lg, lineHeight: 22, color: colors.textPrimary, ...type.tabular },
  datos: { flex: 1, gap: 2 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  apagado: { color: colors.textSecondary },
});
