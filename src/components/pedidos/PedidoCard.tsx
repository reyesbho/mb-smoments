import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import colors from '../../theme/colors';
import { fonts, fontSize, formatMoney, MAX_ESCALA, radius, space, type } from '../../theme/tokens';
import type { Pedido } from '../../types';
import { claveDia, diaLargo, fechaDe, hora, MESES } from '../../utils/fecha';
import { ESTATUS_LABEL, resumenProductos } from '../../utils/pedido';
import { Cobro, EstadoPedido, textoCobro } from './Estado';

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

interface PedidoCardProps {
  pedido: Pedido;
  onPress: () => void;
}

// Tarjeta tipo comanda: la fecha de entrega es lo primero que se busca
export default function PedidoCard({ pedido, onPress }: PedidoCardProps) {
  const entrega = fechaDe(pedido.fechaEntrega);
  const cerrado = pedido.estatus !== 'TODO';
  const hoy = claveDia(new Date());
  const esHoy = !cerrado && claveDia(entrega) === hoy;
  const atrasado = !cerrado && claveDia(entrega) < hoy;
  const aviso = esHoy ? 'Hoy' : atrasado ? 'Atrasado' : '';

  const productos = resumenProductos(pedido);
  const lugar = pedido.lugarEntrega || 'Sin lugar de entrega';
  const apagado = cerrado && styles.apagado;
  const claro = (esHoy || atrasado) && styles.claro;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.presionado]}
      accessibilityRole="button"
      accessibilityLabel={[
        pedido.cliente, `${aviso && `${aviso}, `}${diaLargo(entrega)}, ${hora(entrega)}`, productos, lugar,
        ESTATUS_LABEL[pedido.estatus] ?? pedido.estatus, `Total ${formatMoney(pedido.total)}`, textoCobro(pedido),
      ].filter(Boolean).join('. ')}
    >
      <View style={[styles.fecha, esHoy && styles.fechaHoy, atrasado && styles.fechaAtrasada]}>
        <Text style={[styles.fechaTexto, claro]} maxFontSizeMultiplier={MAX_ESCALA}>{DIAS[entrega.getDay()]}</Text>
        <Text style={[styles.fechaDia, apagado, claro]} maxFontSizeMultiplier={MAX_ESCALA}>{entrega.getDate()}</Text>
        <Text style={[styles.fechaTexto, claro]} maxFontSizeMultiplier={MAX_ESCALA}>{MESES[entrega.getMonth()].slice(0, 3)}</Text>
      </View>

      <View style={styles.datos}>
        <View style={styles.fila}>
          <Text style={[type.section, styles.flex, apagado]} numberOfLines={1}>{pedido.cliente}</Text>
          <Text style={[type.money, apagado]}>{formatMoney(pedido.total)}</Text>
        </View>
        <Text style={type.meta} numberOfLines={1}>
          {/* El aviso va escrito: el color del bloque no puede ser la única señal */}
          <Text style={[styles.hora, esHoy && styles.horaHoy, atrasado && styles.horaAtrasada, apagado]}>{aviso && `${aviso}, `}{hora(entrega)}</Text>
          {`  ${lugar}`}
        </Text>
        {!!productos && <Text style={type.bodySm} numberOfLines={2}>{productos}</Text>}
        <View style={[styles.fila, styles.pie]}>
          <View style={styles.flex}><EstadoPedido estatus={pedido.estatus} /></View>
          <Cobro pedido={pedido} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: space.md,
    padding: space.md,
    marginHorizontal: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presionado: { backgroundColor: colors.surfaceMuted },
  // ── Bloque de fecha ──
  fecha: {
    minWidth: 56,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fechaHoy: { backgroundColor: colors.primary },
  fechaAtrasada: { backgroundColor: colors.dangerText },
  fechaTexto: { ...type.meta },
  fechaDia: { fontFamily: fonts.display, fontSize: fontSize.xl, lineHeight: 30, color: colors.textPrimary, ...type.tabular },
  claro: { color: colors.textOnPrimary },
  // ── Contenido ──
  datos: { flex: 1, gap: 2 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  pie: { marginTop: space.xs },
  flex: { flex: 1 },
  hora: { fontFamily: fonts.sansSemi, color: colors.textPrimary, ...type.tabular },
  horaHoy: { color: colors.primary },
  horaAtrasada: { color: colors.dangerText },
  apagado: { color: colors.textSecondary },
});
