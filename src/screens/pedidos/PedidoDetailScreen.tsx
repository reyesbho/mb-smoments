import React, { useCallback, useState } from 'react';
import {
  View, Text, ScrollView,
  StyleSheet, ActivityIndicator, Alert, Image,
  Modal, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getPedido, updatePedido, deletePedido } from '../../api/pedidos';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Section from '../../components/ui/Section';
import { inputBox } from '../../components/ui/Field';
import colors from '../../theme/colors';
import { fonts, fontSize, formatMoney, radius, space, type } from '../../theme/tokens';
import { tsToDate } from '../../types';
import type { Abono, Pedido, PedidoPagoEstatus } from '../../types';
import type { PedidosStackParamList } from '../../navigation/TabNavigator';

type Props = NativeStackScreenProps<PedidosStackParamList, 'PedidoDetail'>;

export default function PedidoDetailScreen({ route, navigation }: Props) {
  const { id } = route.params;
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // ── Modal de abono ──────────────────────────────────────────────────────────
  const [showAbonoModal, setShowAbonoModal] = useState(false);
  const [abonoMonto, setAbonoMonto] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadPedido();
    }, [id])
  );

  async function loadPedido(silent = false) {
    if (!silent) setIsLoading(true);
    try {
      const data = await getPedido(id);
      setPedido(data);
    } catch {
      if (!silent) {
        Alert.alert('Error', 'No se pudo cargar el pedido.');
        navigation.goBack();
      }
    } finally {
      if (!silent) setIsLoading(false);
    }
  }

  function buildPayload(overrides: Partial<Pedido>) {
    if (!pedido) return overrides;
    return {
      cliente:       pedido.cliente,
      clienteLower:  pedido.clienteLower ?? pedido.cliente.toLowerCase(),
      lugarEntrega:  pedido.lugarEntrega,
      fechaEntrega:  pedido.fechaEntrega,
      detalles:      pedido.detalles,
      productos:     pedido.productos,
      estatus:       pedido.estatus,
      estatusPago:   pedido.estatusPago,
      tipoPago:      pedido.tipoPago ?? 'EFECTIVO',
      abonos:        pedido.abonos ?? [],
      total:         pedido.total,
      ...overrides,
    };
  }

  async function handleEstatus(nuevoEstatus: 'TODO' | 'DONE' | 'CANCELED') {
    const label = nuevoEstatus === 'DONE' ? 'entregado' : nuevoEstatus === 'CANCELED' ? 'cancelado' : 'por hacer';
    Alert.alert(
      'Confirmar',
      `¿Marcar el pedido como ${label}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            setIsSaving(true);
            try {
              await updatePedido(id, buildPayload({ estatus: nuevoEstatus }));
              await loadPedido(true);
            } catch {
              Alert.alert('Error', 'No se pudo actualizar el estatus.');
            } finally {
              setIsSaving(false);
            }
          },
        },
      ]
    );
  }

  async function handlePago(nuevoEstatus: 'ABONADO' | 'PAGADO') {
    setIsSaving(true);
    try {
      await updatePedido(id, buildPayload({ estatusPago: nuevoEstatus }));
      await loadPedido(true);
    } catch {
      Alert.alert('Error', 'No se pudo actualizar el pago.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddAbono() {
    const monto = parseFloat(abonoMonto.replace(',', '.'));
    if (isNaN(monto) || monto <= 0) {
      Alert.alert('Validación', 'Ingresa un monto válido mayor a 0.');
      return;
    }
    const now = new Date();
    const newAbono: Abono = {
      monto,
      fecha: { seconds: Math.floor(now.getTime() / 1000), nanoseconds: 0 },
    };
    const abonosActuales = pedido?.abonos ?? [];
    const nuevosPagos = [...abonosActuales, newAbono];
    const totalAbonado = nuevosPagos.reduce((s, a) => s + a.monto, 0);
    const nuevoEstatusPago: PedidoPagoEstatus =
      totalAbonado >= (pedido?.total ?? 0) ? 'PAGADO' : 'ABONADO';

    setIsSaving(true);
    try {
      await updatePedido(id, buildPayload({
        abonos: nuevosPagos,
        estatusPago: nuevoEstatusPago,
      }));
      setShowAbonoModal(false);
      setAbonoMonto('');
      await loadPedido(true);
    } catch {
      Alert.alert('Error', 'No se pudo registrar el abono.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    Alert.alert(
      'Eliminar pedido',
      '¿Estás seguro? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setIsSaving(true);
            try {
              await deletePedido(id);
              navigation.goBack();
            } catch {
              Alert.alert('Error', 'No se pudo eliminar el pedido.');
              setIsSaving(false);
            }
          },
        },
      ]
    );
  }

  if (isLoading) {
    return <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />;
  }

  if (!pedido) return null;

  const isClosed = pedido.estatus === 'DONE' || pedido.estatus === 'CANCELED';

  const fecha = tsToDate(pedido.fechaEntrega);
  const fechaStr = fecha.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const horaStr = fecha.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });

  const productos = pedido.productos ?? [];
  const total = pedido.total ?? 0;
  const abonos = pedido.abonos ?? [];
  const totalAbonado = abonos.reduce((s, a) => s + a.monto, 0);
  const falta = pedido.estatusPago === 'PAGADO' ? 0 : Math.max(0, total - totalAbonado);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* ── Encabezado: quién, cuándo, dónde y qué sigue ── */}
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <Text style={styles.cliente}>{pedido.cliente ?? 'Sin nombre'}</Text>
          <Badge type="estatus" value={pedido.estatus} />
        </View>
        <InfoLine icon="calendar-outline" text={`${fechaStr}, ${horaStr}`} />
        <InfoLine icon="location-outline" text={pedido.lugarEntrega || 'Sin lugar de entrega'} />

        {isClosed ? (
          <Text style={styles.closedNote}>
            {pedido.estatus === 'DONE'
              ? 'Este pedido ya se entregó y no se puede editar.'
              : 'Este pedido está cancelado y no se puede editar.'}
          </Text>
        ) : (
          <View style={styles.heroActions}>
            <Button
              label="Marcar como entregado"
              icon="checkmark-circle-outline"
              onPress={() => handleEstatus('DONE')}
              disabled={isSaving}
            />
            <View style={styles.actionsRow}>
              <Button
                label="Editar"
                variant="secondary"
                icon="create-outline"
                onPress={() => navigation.navigate('PedidoForm', { id })}
                disabled={isSaving}
                style={styles.flex}
              />
              <Button
                label="Cancelar pedido"
                variant="danger"
                onPress={() => handleEstatus('CANCELED')}
                disabled={isSaving}
                style={styles.flex}
              />
            </View>
          </View>
        )}
      </View>

      {/* ── Productos ── */}
      <Section title="Productos">
        {productos.length === 0 ? (
          <Text style={type.meta}>Este pedido no tiene productos.</Text>
        ) : (
          productos.map((item, idx) => (
            <View key={item.id ?? idx} style={[styles.productoRow, idx > 0 && styles.productoDivider]}>
              {item.producto?.imagen ? (
                <Image source={{ uri: item.producto.imagen }} style={styles.thumb} resizeMode="cover" />
              ) : (
                <View style={[styles.thumb, styles.thumbPlaceholder]}>
                  <Ionicons name="image-outline" size={18} color={colors.textMuted} />
                </View>
              )}
              <View style={styles.flex}>
                <Text style={styles.productoNombre}>{item.producto?.name ?? 'Producto'}</Text>
                <Text style={type.meta}>{item.size?.size ?? ''} × {item.cantidad}</Text>
                {!!item.caracteristicas && <Text style={type.caption}>{item.caracteristicas}</Text>}
              </View>
              <Text style={type.money}>{formatMoney(item.subtotal)}</Text>
            </View>
          ))
        )}
        <View style={styles.totalRow}>
          <Text style={type.section}>Total</Text>
          <Text style={styles.totalValue}>{formatMoney(total)}</Text>
        </View>
      </Section>

      {/* ── Notas ── */}
      {pedido.detalles ? (
        <Section title="Notas">
          <Text style={styles.notas}>{pedido.detalles}</Text>
        </Section>
      ) : null}

      {/* ── Pago ── */}
      <Section
        title="Pago"
        aside={<Badge type="pago" value={pedido.estatusPago} />}
      >
        <SummaryRow label="Método" value={pedido.tipoPago === 'TRANSFERENCIA' ? 'Transferencia' : 'Efectivo'} plain />
        <SummaryRow label="Total" value={formatMoney(total)} />
        {abonos.length > 0 && <SummaryRow label="Abonado" value={formatMoney(totalAbonado)} />}
        {falta > 0 && <SummaryRow label="Falta por cobrar" value={formatMoney(falta)} urgent />}

        {abonos.length > 0 && (
          <View style={styles.abonos}>
            <Text style={type.label}>Abonos</Text>
            {abonos.map((abono, idx) => (
              <View key={idx} style={styles.abonoRow}>
                <Text style={[type.meta, styles.flex]}>
                  {tsToDate(abono.fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Text>
                <Text style={styles.abonoMonto}>{formatMoney(abono.monto)}</Text>
              </View>
            ))}
          </View>
        )}

        {pedido.estatusPago !== 'PAGADO' && (
          <View style={styles.pagoActions}>
            <Button
              label="Registrar abono"
              variant="secondary"
              icon="add-circle-outline"
              onPress={() => { setAbonoMonto(''); setShowAbonoModal(true); }}
              disabled={isSaving}
            />
            <Button
              label="Marcar como pagado"
              variant="ghost"
              onPress={() => handlePago('PAGADO')}
              disabled={isSaving}
            />
          </View>
        )}
      </Section>

      {/* ── Zona destructiva, separada del resto ── */}
      <Button
        label="Eliminar pedido"
        variant="danger"
        icon="trash-outline"
        onPress={handleDelete}
        disabled={isSaving}
        style={styles.deleteButton}
      />

      {/* ── Modal: registrar abono ── */}
      <Modal
        visible={showAbonoModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAbonoModal(false)}
      >
        <KeyboardAvoidingView
          style={modalStyles.overlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={modalStyles.card}>
            <Text style={type.title}>Registrar abono</Text>
            {falta > 0 && <Text style={type.meta}>Falta por cobrar {formatMoney(falta)}</Text>}

            <TextInput
              style={modalStyles.input}
              value={abonoMonto}
              onChangeText={setAbonoMonto}
              keyboardType="decimal-pad"
              placeholder="$0"
              placeholderTextColor={colors.textMuted}
              autoFocus
              accessibilityLabel="Monto del abono"
            />
            <Text style={[type.caption, modalStyles.center]}>
              Se registra con fecha de hoy, {new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}.
            </Text>

            <View style={styles.actionsRow}>
              <Button label="Cancelar" variant="secondary" onPress={() => setShowAbonoModal(false)} style={styles.flex} />
              <Button label="Guardar abono" onPress={handleAddAbono} loading={isSaving} style={styles.flex} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

function InfoLine({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.infoLine}>
      <Ionicons name={icon} size={18} color={colors.textSecondary} />
      <Text style={[type.body, styles.flex]}>{text}</Text>
    </View>
  );
}

// plain: el valor es texto, no un monto
function SummaryRow({ label, value, urgent = false, plain = false }: { label: string; value: string; urgent?: boolean; plain?: boolean }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={[type.meta, urgent && styles.urgentText]}>{label}</Text>
      <Text style={[plain ? type.body : type.money, urgent && styles.urgentText]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, paddingBottom: space.xxl },
  // ── Encabezado ──
  hero: { paddingBottom: space.lg, gap: space.sm },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.xs },
  cliente: { ...type.figure, flex: 1 },
  infoLine: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  closedNote: { ...type.meta, marginTop: space.sm },
  heroActions: { gap: space.sm, marginTop: space.md },
  actionsRow: { flexDirection: 'row', gap: space.sm },
  // ── Productos ──
  productoRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  productoDivider: { borderTopWidth: 1, borderTopColor: colors.borderLight },
  thumb: { width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.background },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  productoNombre: { fontSize: fontSize.md, fontWeight: '600', color: colors.textPrimary },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: space.sm,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalValue: { ...type.title },
  notas: { ...type.body, lineHeight: 24 },
  // ── Pago ──
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: space.xs },
  urgentText: { color: colors.dangerText, fontWeight: '600' },
  abonos: {
    marginTop: space.md,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: space.xs,
  },
  abonoRow: { flexDirection: 'row', alignItems: 'center' },
  abonoMonto: { ...type.bodySm, fontWeight: '600', color: colors.successText },
  pagoActions: { gap: space.xs, marginTop: space.lg },
  deleteButton: { marginTop: space.lg },
});

// ─── Modal ────────────────────────────────────────────────────────────────────
const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(59, 36, 22, 0.45)',
    justifyContent: 'center',
    padding: space.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: space.xl,
    gap: space.md,
  },
  input: {
    ...inputBox,
    minHeight: 64,
    fontFamily: fonts.displayBold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: space.sm,
  },
  center: { textAlign: 'center' },
});
