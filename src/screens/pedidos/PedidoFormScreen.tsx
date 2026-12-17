import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, Modal, FlatList, Image,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getPedido, createPedido, updatePedido } from '../../api/pedidos';
import { getProductos } from '../../api/productos';
import Section from '../../components/ui/Section';
import Chip from '../../components/ui/Chip';
import Button from '../../components/ui/Button';
import { Field, Input, inputBox } from '../../components/ui/Field';
import colors from '../../theme/colors';
import { fontSize, formatMoney, radius, space, type } from '../../theme/tokens';
import type {
  Producto, PedidoProductoItem, PedidoEstatus,
  PedidoPagoEstatus, PedidoTipoPago, ProductoSize,
} from '../../types';
import type { PedidosStackParamList } from '../../navigation/TabNavigator';

type Props = NativeStackScreenProps<PedidosStackParamList, 'PedidoForm'>;

const ESTATUS_PEDIDO: PedidoEstatus[] = ['TODO', 'DONE', 'CANCELED'];
const ESTATUS_PAGO: PedidoPagoEstatus[] = ['PENDIENTE', 'ABONADO', 'PAGADO'];
const TIPO_PAGO: PedidoTipoPago[] = ['EFECTIVO', 'TRANSFERENCIA'];

const ESTATUS_LABEL: Record<PedidoEstatus, string> = {
  TODO: 'Por hacer', DONE: 'Entregado', CANCELED: 'Cancelado', DELETE: 'Eliminado',
};
const PAGO_LABEL: Record<PedidoPagoEstatus, string> = {
  PENDIENTE: 'Pendiente', ABONADO: 'Abonado', PAGADO: 'Pagado',
};
const TIPO_PAGO_LABEL: Record<PedidoTipoPago, string> = {
  EFECTIVO: 'Efectivo', TRANSFERENCIA: 'Transferencia',
};

export default function PedidoFormScreen({ route, navigation }: Props) {
  const editId = route.params?.id;
  const isEdit = !!editId;

  const [isLoading, setIsLoading] = useState(isEdit);
  const [isSaving, setIsSaving] = useState(false);

  // Campos
  const [cliente, setCliente] = useState('');
  const [lugarEntrega, setLugarEntrega] = useState('');
  const [fechaEntrega, setFechaEntrega] = useState<Date>(new Date());
  const [detalles, setDetalles] = useState('');
  const [estatus, setEstatus] = useState<PedidoEstatus>('TODO');
  const [estatusPago, setEstatusPago] = useState<PedidoPagoEstatus>('PENDIENTE');
  const [tipoPago, setTipoPago] = useState<PedidoTipoPago>('EFECTIVO');
  const [items, setItems] = useState<PedidoProductoItem[]>([]);

  // Date/time picker
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');

  // Modal selector de productos
  const [productos, setProductos] = useState<Producto[]>([]);
  const [showProductos, setShowProductos] = useState(false);

  useEffect(() => {
    if (isEdit) {
      // En modo edición: carga productos primero y luego enriquece los items del pedido
      loadProductos().then((prods) => loadPedido(prods));
    } else {
      loadProductos();
    }
  }, []);

  async function loadProductos(): Promise<Producto[]> {
    try {
      const data = await getProductos({ estatus: true });
      setProductos(data);
      return data;
    } catch {
      Alert.alert('Error', 'No se pudieron cargar los productos.');
      return [];
    }
  }

  async function loadPedido(allProductos: Producto[]) {
    try {
      const p = await getPedido(editId!);
      setCliente(p.cliente);
      setLugarEntrega(p.lugarEntrega);
      const fechaDate = p.fechaEntrega?.seconds
        ? new Date(p.fechaEntrega.seconds * 1000)
        : new Date();
      setFechaEntrega(fechaDate);
      setDetalles(p.detalles ?? '');
      setEstatus(p.estatus);
      setEstatusPago(p.estatusPago);
      if (p.tipoPago) setTipoPago(p.tipoPago);
      // Enriquecer cada item con el Producto completo (incluye sizes)
      const enriched = p.productos.map((item) => {
        const full = allProductos.find((pr) => pr.id === item.producto?.id);
        return full ? { ...item, producto: full } : item;
      });
      setItems(enriched);
    } catch {
      Alert.alert('Error', 'No se pudo cargar el pedido.');
      navigation.goBack();
    } finally {
      setIsLoading(false);
    }
  }

  function openDatePicker() {
    setPickerMode('date');
    setShowPicker(true);
  }

  function handlePickerChange(_event: DateTimePickerEvent, selected?: Date) {
    setShowPicker(false);
    if (!selected) return;

    if (pickerMode === 'date') {
      // Conserva la hora actual, aplica la nueva fecha
      const merged = new Date(selected);
      merged.setHours(fechaEntrega.getHours(), fechaEntrega.getMinutes(), 0, 0);
      setFechaEntrega(merged);
      // Inmediatamente abre el selector de hora
      setPickerMode('time');
      setShowPicker(true);
    } else {
      // Conserva la fecha actual, aplica la nueva hora
      const merged = new Date(fechaEntrega);
      merged.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
      setFechaEntrega(merged);
    }
  }

  function calcTotal(itemList: PedidoProductoItem[]) {
    return itemList.reduce((acc, i) => acc + i.subtotal, 0);
  }

  function addProducto(producto: Producto) {
    const defaultSize = producto.sizes[0];
    if (!defaultSize) return;
    const existing = items.find(
      (i) => i.producto?.id === producto.id && i.size?.size === defaultSize.size
    );
    if (existing) {
      changeQuantity(items.indexOf(existing), existing.cantidad + 1);
    } else {
      const newItem: PedidoProductoItem = {
        id: `${producto.id}_${defaultSize.size}_${Date.now()}`,
        producto,
        size: defaultSize,
        cantidad: 1,
        subtotal: defaultSize.price,
        caracteristicas: '',
      };
      setItems((prev) => [...prev, newItem]);
    }
    setShowProductos(false);
  }

  function changeSize(idx: number, sizeObj: ProductoSize) {
    setItems((prev) =>
      prev.map((item, i) =>
        i === idx
          ? { ...item, size: sizeObj, subtotal: sizeObj.price * item.cantidad }
          : item
      )
    );
  }

  function changeQuantity(idx: number, cantidad: number) {
    if (cantidad < 1) return removeItem(idx);
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const precio = item.size?.price ?? 0;
        return { ...item, cantidad, subtotal: precio * cantidad };
      })
    );
  }

  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSave() {
    if (!cliente.trim()) return Alert.alert('Validación', 'El nombre del cliente es requerido.');
    if (!lugarEntrega.trim()) return Alert.alert('Validación', 'El lugar de entrega es requerido.');
    if (items.length === 0) return Alert.alert('Validación', 'Agrega al menos un producto.');
    if (items.some((i) => !i.size || i.size.price <= 0))
      return Alert.alert('Validación', 'Todos los precios deben ser mayores a 0.');

    const payload = {
      cliente: cliente.trim(),
      clienteLower: cliente.trim().toLowerCase(),
      lugarEntrega: lugarEntrega.trim(),
      fechaEntrega: { seconds: Math.floor(fechaEntrega.getTime() / 1000), nanoseconds: 0 },
      detalles: detalles.trim() || undefined,
      productos: items,
      estatus,
      estatusPago,
      tipoPago,
      total: calcTotal(items),
    };

    setIsSaving(true);
    try {
      if (isEdit) {
        await updatePedido(editId!, payload);
      } else {
        await createPedido(payload);
      }
      navigation.goBack();
    } catch {
      Alert.alert('Error', 'No se pudo guardar el pedido.');
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />;
  }

  const total = calcTotal(items);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {/* ── Entrega ── */}
      <Section title="Entrega">
        <Field label="Cliente" required>
          <Input value={cliente} onChangeText={setCliente} placeholder="Nombre del cliente" autoCapitalize="words" />
        </Field>
        <Field label="Lugar de entrega" required>
          <Input value={lugarEntrega} onChangeText={setLugarEntrega} placeholder="Dirección o referencia" />
        </Field>
        <Field label="Fecha y hora" required>
          <TouchableOpacity style={styles.dateButton} onPress={openDatePicker} accessibilityRole="button">
            <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
            <Text style={styles.dateButtonText}>
              {fechaEntrega.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'long' })}
              {', '}
              {fechaEntrega.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </Field>

        {showPicker && (
          <DateTimePicker
            value={fechaEntrega}
            mode={pickerMode}
            display="default"
            onChange={handlePickerChange}
            minimumDate={new Date()}
          />
        )}
        <Field label="Notas">
          <Input value={detalles} onChangeText={setDetalles} placeholder="Instrucciones especiales, dedicatoria, alergias…" multiline />
        </Field>
      </Section>

      {/* ── Productos ── */}
      <Section
        title="Productos"
        aside={
          <TouchableOpacity onPress={() => setShowProductos(true)} style={styles.addBtn} accessibilityRole="button">
            <Ionicons name="add" size={18} color={colors.primary} />
            <Text style={styles.addBtnText}>Agregar</Text>
          </TouchableOpacity>
        }
      >
        {items.length === 0 ? (
          <TouchableOpacity style={styles.emptyItems} onPress={() => setShowProductos(true)}>
            <Ionicons name="bag-add-outline" size={24} color={colors.textMuted} />
            <Text style={type.meta}>Agrega al menos un producto.</Text>
          </TouchableOpacity>
        ) : (
          items.map((item, idx) => {
            const producto = item.producto;
            const currentSize = item.size?.size;
            return (
              <View key={item.id ?? idx} style={[styles.itemRow, idx > 0 && styles.itemDivider]}>
                {producto?.imagen ? (
                  <Image source={{ uri: producto.imagen }} style={styles.thumb} resizeMode="cover" />
                ) : (
                  <View style={[styles.thumb, styles.thumbPlaceholder]}>
                    <Ionicons name="image-outline" size={18} color={colors.textMuted} />
                  </View>
                )}

                <View style={styles.itemInfo}>
                  <View style={styles.itemTopRow}>
                    <Text style={styles.itemNombre} numberOfLines={1}>{producto?.name ?? 'Producto'}</Text>
                    <Text style={type.money}>{formatMoney(item.subtotal)}</Text>
                  </View>

                  {/* Tamaños */}
                  {producto?.sizes && producto.sizes.length > 0 && (
                    // Sin "handled", el primer toque solo quita el foco del campo de texto y no cambia el tamaño
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      keyboardShouldPersistTaps="handled"
                      contentContainerStyle={styles.sizesRow}
                    >
                      {producto.sizes.map((s) => {
                        const isActive = currentSize === s.size;
                        return (
                          <TouchableOpacity
                            key={s.size}
                            style={[styles.sizeChip, isActive && styles.sizeChipActive]}
                            onPress={() => changeSize(idx, s)}
                            accessibilityState={{ selected: isActive }}
                          >
                            <Text style={[styles.sizeChipText, isActive && styles.sizeChipTextActive]}>
                              {s.size} · {formatMoney(s.price)}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  )}

                  {/* Cantidad */}
                  <View style={styles.qtyRow}>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() => changeQuantity(idx, item.cantidad - 1)}
                      accessibilityLabel={item.cantidad === 1 ? 'Quitar producto' : 'Restar uno'}
                    >
                      <Ionicons name={item.cantidad === 1 ? 'trash-outline' : 'remove'} size={16} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.qty}>{item.cantidad}</Text>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() => changeQuantity(idx, item.cantidad + 1)}
                      accessibilityLabel="Sumar uno"
                    >
                      <Ionicons name="add" size={16} color={colors.textPrimary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })
        )}

        {items.length > 0 && (
          <View style={styles.totalRow}>
            <Text style={type.section}>Total</Text>
            <Text style={type.title}>{formatMoney(total)}</Text>
          </View>
        )}
      </Section>

      {/* ── Pago ── */}
      <Section title="Pago">
        <Field label="Método">
          <View style={styles.chipsRow}>
            {TIPO_PAGO.map((t) => (
              <Chip key={t} label={TIPO_PAGO_LABEL[t]} selected={tipoPago === t} onPress={() => setTipoPago(t)} />
            ))}
          </View>
        </Field>
        {/* Al crear, la API fuerza el pago en "Pendiente"; los abonos se registran desde el detalle */}
        {isEdit ? (
          <Field label="Estatus de pago">
            <View style={styles.chipsRow}>
              {ESTATUS_PAGO.map((e) => (
                <Chip key={e} label={PAGO_LABEL[e]} selected={estatusPago === e} onPress={() => setEstatusPago(e)} />
              ))}
            </View>
          </Field>
        ) : (
          <Text style={type.caption}>Los abonos se registran desde el pedido, una vez creado.</Text>
        )}
      </Section>

      {/* ── Estatus: al crear, la API siempre lo deja en "Por hacer" ── */}
      {isEdit && (
        <Section title="Estatus del pedido">
          <View style={styles.chipsRow}>
            {ESTATUS_PEDIDO.map((e) => (
              <Chip key={e} label={ESTATUS_LABEL[e]} selected={estatus === e} onPress={() => setEstatus(e)} />
            ))}
          </View>
        </Section>
      )}

      <Button
        label={isEdit ? 'Guardar cambios' : 'Crear pedido'}
        onPress={handleSave}
        loading={isSaving}
        style={styles.saveBtn}
      />

      {/* ── Modal: elegir producto ── */}
      <Modal visible={showProductos} animationType="slide" onRequestClose={() => setShowProductos(false)}>
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={type.title}>Agregar producto</Text>
            <TouchableOpacity
              onPress={() => setShowProductos(false)}
              style={styles.modalClose}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
            >
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={productos}
            keyExtractor={(p) => p.id}
            contentContainerStyle={styles.modalList}
            ItemSeparatorComponent={() => <View style={styles.modalSeparator} />}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.modalItem} onPress={() => addProducto(item)}>
                {item.imagen ? (
                  <Image source={{ uri: item.imagen }} style={styles.thumb} resizeMode="cover" />
                ) : (
                  <View style={[styles.thumb, styles.thumbPlaceholder]}>
                    <Ionicons name="image-outline" size={18} color={colors.textMuted} />
                  </View>
                )}
                <View style={styles.itemInfo}>
                  <Text style={styles.itemNombre}>{item.name}</Text>
                  <Text style={type.meta}>
                    Desde {formatMoney(Math.min(...item.sizes.map((s) => s.price)))}
                  </Text>
                </View>
                <Ionicons name="add-circle-outline" size={24} color={colors.primary} />
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, paddingBottom: space.xxl },
  dateButton: {
    ...inputBox,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  dateButtonText: { flex: 1, fontSize: fontSize.md, color: colors.textPrimary },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingVertical: space.xs },
  addBtnText: { color: colors.primary, fontWeight: '600', fontSize: fontSize.md },
  emptyItems: {
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.xl,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  // ── Producto en el pedido ──
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingVertical: space.md },
  itemDivider: { borderTopWidth: 1, borderTopColor: colors.borderLight },
  thumb: { width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.background },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  itemInfo: { flex: 1, gap: space.sm },
  itemTopRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  itemNombre: { flex: 1, fontSize: fontSize.md, fontWeight: '600', color: colors.textPrimary },
  sizesRow: { gap: space.sm },
  sizeChip: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  sizeChipActive: { backgroundColor: colors.textPrimary, borderColor: colors.textPrimary },
  sizeChipText: { fontSize: fontSize.sm, color: colors.textSecondary },
  sizeChipTextActive: { color: colors.textOnPrimary, fontWeight: '600' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  qtyBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qty: { fontSize: fontSize.md, fontWeight: '600', color: colors.textPrimary, minWidth: 24, textAlign: 'center' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: space.sm,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  saveBtn: { marginTop: space.sm },
  // ── Modal ──
  modal: { flex: 1, backgroundColor: colors.surface },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  modalClose: { padding: space.xs },
  modalList: { paddingVertical: space.sm },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  modalSeparator: { height: 1, backgroundColor: colors.borderLight, marginLeft: space.lg + 48 + space.md },
});
