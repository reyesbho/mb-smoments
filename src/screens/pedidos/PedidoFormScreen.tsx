import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, View, type TextInput,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getPedido, createPedido, updatePedido } from '../../api/pedidos';
import { getProductos } from '../../api/productos';
import { avisar } from '../../components/ui/Aviso';
import BarraGuardar from '../../components/ui/BarraGuardar';
import BotonIcono from '../../components/ui/BotonIcono';
import Buscador from '../../components/ui/Buscador';
import Button from '../../components/ui/Button';
import Chip, { GrupoChips } from '../../components/ui/Chip';
import EmptyState from '../../components/ui/EmptyState';
import Esqueleto from '../../components/ui/Esqueleto';
import EvitaTeclado from '../../components/ui/EvitaTeclado';
import { CampoBoton, Field, Input, MensajeError } from '../../components/ui/Field';
import FotoProducto from '../../components/ui/FotoProducto';
import Hoja from '../../components/ui/Hoja';
import Icono from '../../components/ui/Icono';
import Section from '../../components/ui/Section';
import { useAvisoCambios } from '../../hooks/useAvisoCambios';
import colors from '../../theme/colors';
import { contenido, formatMoney, space, type } from '../../theme/tokens';
import { diaLargo, hora } from '../../utils/fecha';
import { contarPiezas, ESTATUS_LABEL, PAGO_LABEL, TIPO_PAGO_LABEL } from '../../utils/pedido';
import { normalizar } from '../../utils/texto';
import type {
  Producto, PedidoProductoItem, PedidoEstatus,
  PedidoPagoEstatus, PedidoTipoPago, ProductoSize,
} from '../../types';
import type { PedidosStackParamList } from '../../navigation/TabNavigator';

type Props = NativeStackScreenProps<PedidosStackParamList, 'PedidoForm'>;

const ESTATUS_PEDIDO: PedidoEstatus[] = ['TODO', 'DONE', 'CANCELED'];
const ESTATUS_PAGO: PedidoPagoEstatus[] = ['PENDIENTE', 'ABONADO', 'PAGADO'];
const TIPO_PAGO: PedidoTipoPago[] = ['EFECTIVO', 'TRANSFERENCIA'];

interface Errores {
  cliente?: string;
  lugar?: string;
  productos?: string;
}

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

  const [errores, setErrores] = useState<Errores>({});
  const [cambios, setCambios] = useState(false);
  const { permitirSalida } = useAvisoCambios(cambios);
  const scrollRef = useRef<ScrollView>(null);
  const clienteRef = useRef<TextInput>(null);
  const lugarRef = useRef<TextInput>(null);
  const productosY = useRef(0);

  // Envuelve el setter de un campo: marca que hay cambios sin guardar y quita su error
  function editar<T>(set: (valor: T) => void, campo?: keyof Errores) {
    return (valor: T) => {
      set(valor);
      setCambios(true);
      if (campo) setErrores((prev) => ({ ...prev, [campo]: undefined }));
    };
  }

  // Date/time picker
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');

  // Modal selector de productos
  const [productos, setProductos] = useState<Producto[]>([]);
  const [showProductos, setShowProductos] = useState(false);
  const [busqueda, setBusqueda] = useState('');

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

  function openPicker(mode: 'date' | 'time') {
    setPickerMode(mode);
    setShowPicker(true);
  }

  function handlePickerChange(event: DateTimePickerEvent, selected?: Date) {
    // En iOS el selector queda a la vista hasta tocar «Listo»
    if (Platform.OS !== 'ios') setShowPicker(false);
    if (event.type === 'dismissed' || !selected) return;
    setCambios(true);

    if (pickerMode === 'date') {
      // Conserva la hora actual, aplica la nueva fecha
      const merged = new Date(selected);
      merged.setHours(fechaEntrega.getHours(), fechaEntrega.getMinutes(), 0, 0);
      setFechaEntrega(merged);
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
    setCambios(true);
    setErrores((prev) => ({ ...prev, productos: undefined }));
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
  }

  function changeSize(idx: number, sizeObj: ProductoSize) {
    setCambios(true);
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
    setCambios(true);
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const precio = item.size?.price ?? 0;
        return { ...item, cantidad, subtotal: precio * cantidad };
      })
    );
  }

  function removeItem(idx: number) {
    setCambios(true);
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function validar(): Errores {
    const e: Errores = {};
    if (!cliente.trim()) e.cliente = 'Escribe el nombre del cliente.';
    // La API rechaza nombres más cortos; antes solo se veía «No se pudo guardar»
    else if (cliente.trim().length < 5) e.cliente = 'Escribe al menos 5 letras, por ejemplo nombre y apellido.';
    if (!lugarEntrega.trim()) e.lugar = 'Escribe el lugar de entrega, por ejemplo «Recoge en tienda».';
    if (items.length === 0) e.productos = 'Agrega al menos un producto.';
    else if (items.some((i) => !i.size || i.size.price <= 0)) e.productos = 'Todos los precios deben ser mayores a 0.';
    return e;
  }

  async function handleSave() {
    const nuevos = validar();
    setErrores(nuevos);
    if (nuevos.cliente || nuevos.lugar) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      (nuevos.cliente ? clienteRef : lugarRef).current?.focus();
      return;
    }
    if (nuevos.productos) {
      scrollRef.current?.scrollTo({ y: productosY.current, animated: true });
      return;
    }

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
      permitirSalida();
      avisar(isEdit ? 'Cambios guardados' : 'Pedido creado');
      navigation.goBack();
    } catch {
      Alert.alert('No se guardó el pedido', 'Revisa la conexión a internet e inténtalo de nuevo. Lo que escribiste sigue aquí.');
    } finally {
      setIsSaving(false);
    }
  }

  const encontrados = useMemo(() => {
    const texto = normalizar(busqueda);
    return texto ? productos.filter((p) => normalizar(p.name ?? '').includes(texto)) : productos;
  }, [productos, busqueda]);

  if (isLoading) {
    return <View style={styles.container}><View style={contenido}><Esqueleto renglones={4} /></View></View>;
  }

  const total = calcTotal(items);

  function abrirCatalogo() {
    setBusqueda('');
    setShowProductos(true);
  }

  return (
    <EvitaTeclado style={styles.container}>
      <ScrollView ref={scrollRef} contentContainerStyle={[contenido, styles.content]} keyboardShouldPersistTaps="handled">
        {/* ── Cliente y entrega ── */}
        <Section title="Cliente y entrega">
          <Field label="Nombre del cliente" error={errores.cliente}>
            <Input
              ref={clienteRef}
              value={cliente}
              onChangeText={editar(setCliente, 'cliente')}
              placeholder="Nombre y apellido"
              autoCapitalize="words"
              invalid={!!errores.cliente}
              accessibilityLabel="Nombre del cliente"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => lugarRef.current?.focus()}
            />
          </Field>
          <Field label="Lugar de entrega" error={errores.lugar}>
            <Input
              ref={lugarRef}
              value={lugarEntrega}
              onChangeText={editar(setLugarEntrega, 'lugar')}
              placeholder="Calle y colonia, o «recoge en tienda»"
              invalid={!!errores.lugar}
              accessibilityLabel="Lugar de entrega"
              returnKeyType="done"
            />
          </Field>
          <View style={styles.fechaHora}>
            <Field label="Fecha de entrega" style={styles.fecha}>
              <CampoBoton icon="calendar" text={diaLargo(fechaEntrega)} accessibilityLabel={`Fecha de entrega, ${diaLargo(fechaEntrega)}`} onPress={() => openPicker('date')} />
            </Field>
            <Field label="Hora" style={styles.hora}>
              <CampoBoton icon="clock" text={hora(fechaEntrega)} accessibilityLabel={`Hora de entrega, ${hora(fechaEntrega)}`} onPress={() => openPicker('time')} />
            </Field>
          </View>
          {showPicker && (
            <View>
              <DateTimePicker
                value={fechaEntrega}
                mode={pickerMode}
                display={Platform.OS === 'ios' ? (pickerMode === 'date' ? 'inline' : 'spinner') : 'default'}
                is24Hour
                themeVariant="light"
                onChange={handlePickerChange}
                minimumDate={new Date()}
              />
              {Platform.OS === 'ios' && <Button label="Listo" variant="secondary" compact onPress={() => setShowPicker(false)} />}
            </View>
          )}
          <Field label="Notas del pedido" optional>
            <Input value={detalles} onChangeText={editar(setDetalles)} placeholder="Alergias, dedicatoria, avisar al llegar…" multiline accessibilityLabel="Notas del pedido" />
          </Field>
        </Section>

        {/* ── Productos ── */}
        <View onLayout={(e) => { productosY.current = e.nativeEvent.layout.y; }}>
          <Section title="Productos" alRas>
            {items.map((item, idx) => {
              const producto = item.producto;
              return (
                <View key={item.id ?? idx} style={[styles.item, idx > 0 && styles.linea]}>
                  <View style={styles.itemTop}>
                    <FotoProducto uri={producto?.imagen} size={48} />
                    <View style={styles.flex}>
                      <Text style={type.strong}>{producto?.name ?? 'Producto'}</Text>
                      <Text style={[type.meta, type.tabular]}>{formatMoney(item.size?.price)} c/u</Text>
                    </View>
                    <Text style={type.money}>{formatMoney(item.subtotal)}</Text>
                  </View>

                  {/* Tamaños: con uno solo no hay nada que elegir */}
                  {!!producto?.sizes && producto.sizes.length > 1 && (
                    <GrupoChips etiqueta={`Tamaño de ${producto.name}`}>
                      {producto.sizes.map((s) => (
                        <Chip key={s.size} label={s.size} detalle={formatMoney(s.price)} selected={item.size?.size === s.size} onPress={() => changeSize(idx, s)} />
                      ))}
                    </GrupoChips>
                  )}

                  <View style={styles.cantidad}>
                    <Text style={[type.meta, styles.flex]}>Cantidad</Text>
                    <BotonIcono
                      borde
                      icon={item.cantidad === 1 ? 'trash-2' : 'minus'}
                      label={item.cantidad === 1 ? `Quitar ${producto?.name ?? 'producto'}` : `Restar un ${producto?.name ?? 'producto'}`}
                      onPress={() => changeQuantity(idx, item.cantidad - 1)}
                    />
                    <Text style={[type.money, styles.numero]} accessibilityLabel={`Cantidad ${item.cantidad}`}>{item.cantidad}</Text>
                    <BotonIcono borde icon="plus" label={`Sumar un ${producto?.name ?? 'producto'}`} onPress={() => changeQuantity(idx, item.cantidad + 1)} />
                  </View>
                </View>
              );
            })}
            <View style={[styles.agregar, items.length > 0 && styles.linea]}>
              {items.length === 0 && !errores.productos && <Text style={type.meta}>Elige del catálogo lo que lleva el pedido.</Text>}
              {!!errores.productos && <MensajeError>{errores.productos}</MensajeError>}
              <Button label={items.length === 0 ? 'Agregar productos' : 'Agregar más productos'} variant="secondary" icon="plus" onPress={abrirCatalogo} />
            </View>
          </Section>
        </View>

        {/* ── Pago ── */}
        <Section title="Pago">
          <Field label="Forma de pago">
            <GrupoChips etiqueta="Forma de pago">
              {TIPO_PAGO.map((t) => (
                <Chip key={t} label={TIPO_PAGO_LABEL[t]} selected={tipoPago === t} onPress={() => editar(setTipoPago)(t)} />
              ))}
            </GrupoChips>
          </Field>
          {/* Al crear, la API fuerza el pago en "Pendiente"; los abonos se registran desde el detalle */}
          {isEdit ? (
            <Field label="Estado del pago">
              <GrupoChips etiqueta="Estado del pago">
                {ESTATUS_PAGO.map((e) => (
                  <Chip key={e} label={PAGO_LABEL[e]} selected={estatusPago === e} onPress={() => editar(setEstatusPago)(e)} />
                ))}
              </GrupoChips>
            </Field>
          ) : (
            <Text style={type.meta}>Los abonos se registran desde el pedido, una vez creado.</Text>
          )}
        </Section>

        {/* ── Estatus: al crear, la API siempre lo deja en "Por hacer" ── */}
        {isEdit && (
          <Section title="Estado del pedido">
            <GrupoChips etiqueta="Estado del pedido">
              {ESTATUS_PEDIDO.map((e) => (
                <Chip key={e} label={ESTATUS_LABEL[e]} selected={estatus === e} onPress={() => editar(setEstatus)(e)} />
              ))}
            </GrupoChips>
          </Section>
        )}
      </ScrollView>

      <BarraGuardar
        resumen={
          <View accessible accessibilityLabel={`Total ${formatMoney(total)}, ${contarPiezas(items)}`}>
            <Text style={[type.title, type.tabular]}>{formatMoney(total)}</Text>
            <Text style={[type.meta, type.tabular]}>{contarPiezas(items)}</Text>
          </View>
        }
        label={isEdit ? 'Guardar cambios' : 'Crear pedido'}
        onPress={handleSave}
        loading={isSaving}
      />

      {/* ── Catálogo: queda abierto para agregar varios productos seguidos ── */}
      <Hoja visible={showProductos} onClose={() => setShowProductos(false)} titulo="Agregar productos" detalle={items.length > 0 ? `${contarPiezas(items)}, ${formatMoney(total)}` : 'Toca un producto para sumarlo'} alta>
        <View style={styles.buscador}><Buscador value={busqueda} onChange={setBusqueda} placeholder="Buscar producto" /></View>
        <FlatList
          data={encontrados}
          keyExtractor={(p) => p.id}
          style={styles.flex}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ItemSeparatorComponent={Linea}
          ListEmptyComponent={<EmptyState icon="search" title={busqueda.trim() ? `Ningún producto coincide con «${busqueda.trim()}»` : 'No hay productos disponibles'} />}
          renderItem={({ item }) => {
            const enPedido = items.filter((i) => i.producto?.id === item.id).reduce((n, i) => n + i.cantidad, 0);
            const precios = item.sizes.map((s) => s.price);
            const desde = precios.length === 0 ? 'Sin precio' : `${precios.length > 1 ? 'Desde ' : ''}${formatMoney(Math.min(...precios))}`;
            return (
              <Pressable
                style={({ pressed }) => [styles.catalogoItem, pressed && styles.presionado]}
                onPress={() => addProducto(item)}
                accessibilityRole="button"
                accessibilityLabel={`Agregar ${item.name}, ${desde}${enPedido ? `, ${enPedido} en el pedido` : ''}`}
              >
                <FotoProducto uri={item.imagen} size={52} />
                <View style={styles.flex}>
                  <Text style={type.strong}>{item.name}</Text>
                  <Text style={[type.meta, type.tabular]}>{desde}</Text>
                </View>
                <View style={[styles.sumar, enPedido > 0 && styles.sumarActivo]}>
                  {enPedido > 0
                    ? <Text style={[type.money, styles.sumarTexto]}>{enPedido}</Text>
                    : <Icono name="plus" size={18} />}
                </View>
              </Pressable>
            );
          }}
        />
        <View style={styles.listo}><Button label="Listo" onPress={() => setShowProductos(false)} /></View>
      </Hoja>
    </EvitaTeclado>
  );
}

function Linea() {
  return <View style={styles.separador} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, paddingTop: space.xs, paddingBottom: space.xl, gap: space.lg },
  linea: { borderTopWidth: 1, borderTopColor: colors.border },
  separador: { height: 1, backgroundColor: colors.border, marginLeft: space.lg },
  // Con letra grande, la hora pasa al siguiente renglón
  fechaHora: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg, columnGap: space.md },
  fecha: { flexGrow: 3, flexBasis: 180 },
  hora: { flexGrow: 1, flexBasis: 100 },
  // ── Producto en el pedido ──
  item: { padding: space.lg, gap: space.md },
  itemTop: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  cantidad: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  numero: { minWidth: 32, textAlign: 'center' },
  agregar: { padding: space.lg, gap: space.md },
  // ── Catálogo ──
  buscador: { flexDirection: 'row', paddingHorizontal: space.lg, paddingBottom: space.md },
  catalogoItem: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  presionado: { backgroundColor: colors.surfaceMuted },
  sumar: { minWidth: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent, paddingHorizontal: space.sm },
  sumarActivo: { backgroundColor: colors.black },
  sumarTexto: { color: colors.textOnPrimary },
  listo: { paddingHorizontal: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.border },
});
