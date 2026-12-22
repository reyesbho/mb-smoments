import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View, type TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getPedido, updatePedido, deletePedido } from '../../api/pedidos';
import { EstadoPedido } from '../../components/pedidos/Estado';
import { avisar } from '../../components/ui/Aviso';
import BotonIcono from '../../components/ui/BotonIcono';
import Button from '../../components/ui/Button';
import Esqueleto from '../../components/ui/Esqueleto';
import { Field, Input } from '../../components/ui/Field';
import FotoProducto from '../../components/ui/FotoProducto';
import Hoja from '../../components/ui/Hoja';
import Icono from '../../components/ui/Icono';
import Section from '../../components/ui/Section';
import colors from '../../theme/colors';
import { contenido, fonts, fontSize, formatMoney, radius, space, type } from '../../theme/tokens';
import { diaLargo, fechaDe, hora } from '../../utils/fecha';
import { contarPiezas, PAGO_LABEL, porCobrar, sumaAbonos, TIPO_PAGO_LABEL } from '../../utils/pedido';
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
  const [abonoError, setAbonoError] = useState('');
  const abonoRef = useRef<TextInput>(null);
  const [showMas, setShowMas] = useState(false);

  const yaCargado = useRef(false);
  useFocusEffect(
    useCallback(() => {
      // Al volver de editar se actualiza sin borrar lo que ya se veía
      loadPedido(yaCargado.current);
    }, [id])
  );

  async function loadPedido(silent = false) {
    if (!silent) setIsLoading(true);
    try {
      const data = await getPedido(id);
      setPedido(data);
      yaCargado.current = true;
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
    const cancelar = nuevoEstatus === 'CANCELED';
    // Los botones dicen lo que hacen: «Cancelar» sería ambiguo al cancelar un pedido
    Alert.alert(
      cancelar ? '¿Cancelar este pedido?' : `¿Marcar el pedido como ${label}?`,
      `${pedido?.cliente ?? ''}. Después ya no se puede editar.`,
      [
        { text: cancelar ? 'Conservar pedido' : 'Volver', style: 'cancel' },
        {
          text: cancelar ? 'Cancelar pedido' : `Marcar ${label}`,
          style: cancelar ? 'destructive' : 'default',
          onPress: async () => {
            setIsSaving(true);
            try {
              await updatePedido(id, buildPayload({ estatus: nuevoEstatus }));
              await loadPedido(true);
              avisar(`Pedido ${label}`);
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

  // Un toque accidental daría por cobrado el total
  function confirmarPagado() {
    if (!pedido) return;
    Alert.alert(
      '¿Ya pagó todo?',
      `El pedido de ${pedido.cliente} quedará como pagado: ${formatMoney(pedido.total)}.`,
      [
        { text: 'Volver', style: 'cancel' },
        { text: 'Marcar pagado', onPress: () => handlePago('PAGADO') },
      ]
    );
  }

  async function handlePago(nuevoEstatus: 'ABONADO' | 'PAGADO') {
    setIsSaving(true);
    try {
      await updatePedido(id, buildPayload({ estatusPago: nuevoEstatus }));
      await loadPedido(true);
      avisar(nuevoEstatus === 'PAGADO' ? 'Pedido pagado' : 'Pago actualizado');
    } catch {
      Alert.alert('Error', 'No se pudo actualizar el pago.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddAbono() {
    const monto = parseFloat(abonoMonto.replace(',', '.'));
    if (isNaN(monto) || monto <= 0) {
      setAbonoError('Escribe un monto mayor a 0.');
      return;
    }
    setAbonoError('');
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
      avisar(`Abono de ${formatMoney(monto)} registrado`);
    } catch {
      Alert.alert('Error', 'No se pudo registrar el abono.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    Alert.alert(
      '¿Eliminar este pedido?',
      `Se borrará el pedido de ${pedido?.cliente ?? ''}. Esta acción no se puede deshacer.`,
      [
        { text: 'Conservar pedido', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setIsSaving(true);
            try {
              await deletePedido(id);
              avisar('Pedido eliminado');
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

  // Lo poco frecuente y lo irreversible viven en «Más», lejos de los botones de todos los días
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => <BotonIcono icon="more-horizontal" label="Más acciones" onPress={() => setShowMas(true)} disabled={!pedido} />,
    });
  }, [navigation, pedido]);

  if (isLoading) {
    return <View style={styles.container}><View style={contenido}><Esqueleto renglones={4} /></View></View>;
  }

  if (!pedido) return null;

  const isClosed = pedido.estatus === 'DONE' || pedido.estatus === 'CANCELED';
  const cancelado = pedido.estatus === 'CANCELED';
  const pagado = pedido.estatusPago === 'PAGADO';

  const fecha = fechaDe(pedido.fechaEntrega);
  const productos = pedido.productos ?? [];
  const total = pedido.total ?? 0;
  const abonos = pedido.abonos ?? [];
  const falta = porCobrar(pedido);
  const recibido = pagado ? total : sumaAbonos(pedido);
  const avance = total > 0 ? Math.min((recibido / total) * 100, 100) : 0;

  return (
    <>
      <ScrollView style={styles.container} contentContainerStyle={[contenido, styles.content]}>
        {/* ── Encabezado: quién, cuándo, dónde y qué sigue ── */}
        <View style={styles.hero}>
          <Text style={type.heading} accessibilityRole="header">{pedido.cliente ?? 'Sin nombre'}</Text>
          <View style={styles.infoLine}>
            <Icono name="calendar" size={16} color={colors.textSecondary} />
            <Text style={[type.body, type.tabular, styles.flex]}>{diaLargo(fecha)}, {hora(fecha)}</Text>
          </View>
          <View style={styles.infoLine}>
            <Icono name="map-pin" size={16} color={colors.textSecondary} />
            <Text style={[type.body, styles.flex]}>{pedido.lugarEntrega || 'Sin lugar de entrega'}</Text>
          </View>
          <EstadoPedido estatus={pedido.estatus} />

          {isClosed ? (
            <Text style={type.meta}>
              {cancelado
                ? 'Este pedido está cancelado y no se puede editar.'
                : 'Este pedido ya se entregó y no se puede editar.'}
            </Text>
          ) : (
            <View style={styles.actionsRow}>
              <Button label="Marcar entregado" icon="check" onPress={() => handleEstatus('DONE')} disabled={isSaving} style={styles.principal} />
              <Button label="Editar" variant="secondary" icon="edit-2" onPress={() => navigation.navigate('PedidoForm', { id })} disabled={isSaving} />
            </View>
          )}
        </View>

        {/* ── Notas: alergias y avisos, antes que los productos ── */}
        {!!pedido.detalles && (
          <View style={styles.notas}>
            <Text style={[type.label, styles.notasTexto]}>Notas</Text>
            <Text style={[type.body, styles.notasTexto]}>{pedido.detalles}</Text>
          </View>
        )}

        {/* ── Productos ── */}
        <Section title="Productos" detalle={productos.length > 0 ? contarPiezas(productos) : undefined} alRas>
          {productos.length === 0 ? (
            <Text style={[type.meta, styles.vacio]}>Este pedido no tiene productos.</Text>
          ) : (
            productos.map((item, idx) => (
              <View key={item.id ?? idx} style={[styles.productoRow, idx > 0 && styles.linea]}>
                <FotoProducto uri={item.producto?.imagen} size={48} />
                <View style={styles.flex}>
                  <Text style={type.strong}>{item.cantidad} {item.producto?.name ?? 'Producto'}</Text>
                  <Text style={[type.meta, type.tabular]}>
                    {item.size?.size && item.size.size !== 'Por defecto' ? `${item.size.size}, ` : ''}{formatMoney(item.size?.price)} c/u
                  </Text>
                  {!!item.caracteristicas && <Text style={type.bodySm}>{item.caracteristicas}</Text>}
                </View>
                <Text style={type.money}>{formatMoney(item.subtotal)}</Text>
              </View>
            ))
          )}
          <View style={[styles.totalRow, styles.linea]}>
            <Text style={type.strong}>Total</Text>
            <Text style={[type.heading, type.tabular]}>{formatMoney(total)}</Text>
          </View>
        </Section>

        {/* ── Pago ── */}
        <Section title="Pago" detalle={`${PAGO_LABEL[pedido.estatusPago] ?? pedido.estatusPago}, ${TIPO_PAGO_LABEL[pedido.tipoPago ?? 'EFECTIVO'].toLowerCase()}`}>
          <View>
            <Text style={type.meta}>{cancelado ? 'Pedido cancelado, sin cobro' : pagado ? 'Cobrado' : 'Falta por cobrar'}</Text>
            <Text style={[type.figure, falta > 0 && styles.debe, cancelado && styles.apagado]}>
              {formatMoney(cancelado ? 0 : pagado ? total : falta)}
            </Text>
            {!cancelado && (
              <>
                <View
                  style={styles.avance}
                  accessible
                  accessibilityRole="progressbar"
                  accessibilityLabel="Avance del pago"
                  accessibilityValue={{ min: 0, max: 100, now: Math.round(avance) }}
                >
                  <View style={[styles.avanceLleno, { width: `${avance}%` }]} />
                </View>
                <Text style={[type.meta, type.tabular]}>{formatMoney(recibido)} de {formatMoney(total)}</Text>
              </>
            )}
          </View>

          {abonos.length > 0 && (
            <View style={[styles.abonos, styles.linea]}>
              <Text style={type.label}>Abonos</Text>
              {abonos.map((abono, idx) => (
                <View key={idx} style={styles.abonoRow}>
                  <Text style={[type.meta, styles.flex]}>{diaLargo(fechaDe(abono.fecha))}</Text>
                  <Text style={[type.bodySm, type.tabular]}>{formatMoney(abono.monto)}</Text>
                </View>
              ))}
            </View>
          )}

          {!pagado && (
            <View style={styles.actionsRow}>
              <Button
                label="Registrar abono"
                variant="secondary"
                icon="plus"
                compact
                onPress={() => { setAbonoMonto(''); setAbonoError(''); setShowAbonoModal(true); }}
                disabled={isSaving}
                style={styles.principal}
              />
              <Button label="Ya pagó todo" variant="secondary" icon="check" compact onPress={confirmarPagado} disabled={isSaving} style={styles.principal} />
            </View>
          )}
        </Section>
      </ScrollView>

      {/* Fuera del ScrollView: dentro, el primer toque con el teclado abierto solo lo cerraría */}
      {/* ── Más acciones ── */}
      <Hoja visible={showMas} onClose={() => setShowMas(false)} titulo="Más acciones" detalle={pedido.cliente}>
        <View style={styles.menu}>
          {!isClosed && (
            <Button label="Cancelar pedido" variant="ghost" icon="x-circle" style={styles.opcion} disabled={isSaving} onPress={() => { setShowMas(false); handleEstatus('CANCELED'); }} />
          )}
          <Button label="Eliminar pedido" variant="dangerGhost" icon="trash-2" style={styles.opcion} disabled={isSaving} onPress={() => { setShowMas(false); handleDelete(); }} />
        </View>
      </Hoja>

      {/* ── Registrar abono ── */}
      <Hoja
        visible={showAbonoModal}
        onClose={() => setShowAbonoModal(false)}
        titulo="Registrar abono"
        foco={abonoRef}
        detalle={falta > 0 ? `Falta por cobrar ${formatMoney(falta)}` : undefined}
      >
        <View style={styles.hoja}>
          <Field label="Monto" error={abonoError || undefined} hint={`Se registra con fecha de hoy, ${diaLargo(new Date()).toLowerCase()}.`}>
            <Input
              ref={abonoRef}
              style={styles.monto}
              value={abonoMonto}
              onChangeText={(t) => { setAbonoMonto(t); setAbonoError(''); }}
              keyboardType="decimal-pad"
              placeholder="$0"
              invalid={!!abonoError}
              returnKeyType="done"
              onSubmitEditing={handleAddAbono}
              accessibilityLabel="Monto del abono"
            />
          </Field>
          <Button label="Guardar abono" onPress={handleAddAbono} loading={isSaving} />
        </View>
      </Hoja>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, paddingTop: space.xs, paddingBottom: space.xxl, gap: space.lg },
  linea: { borderTopWidth: 1, borderTopColor: colors.border },
  // ── Encabezado ──
  hero: { gap: space.sm, paddingBottom: space.xs },
  infoLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  // Con letra grande los botones pasan al siguiente renglón en vez de cortarse
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  principal: { flexGrow: 1 },
  notas: { backgroundColor: colors.warningBg, borderWidth: 1, borderColor: colors.warningBorder, borderRadius: radius.lg, paddingHorizontal: space.lg, paddingVertical: space.md },
  notasTexto: { color: colors.warningText },
  // ── Productos ──
  vacio: { padding: space.lg },
  productoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md },
  // ── Pago ──
  debe: { color: colors.dangerText },
  apagado: { color: colors.textSecondary },
  avance: { height: 8, borderRadius: radius.pill, backgroundColor: colors.neutralBg, overflow: 'hidden', marginVertical: space.sm },
  avanceLleno: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.successText },
  abonos: { paddingTop: space.md, gap: space.xs },
  abonoRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  // ── Hojas ──
  menu: { paddingHorizontal: space.sm },
  opcion: { alignItems: 'flex-start', paddingHorizontal: space.sm },
  hoja: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.lg },
  monto: { minHeight: 64, fontFamily: fonts.display, fontSize: fontSize.xl, textAlign: 'center' },
});
