import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View, type TextInput,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useQueryClient } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getProducto, createProducto, updateProducto, uploadImagen } from '../../api/productos';
import { getCategorias, createCategoria } from '../../api/categorias';
import { Interruptor } from '../../components/productos/ProductoCard';
import { avisar } from '../../components/ui/Aviso';
import BarraGuardar from '../../components/ui/BarraGuardar';
import Button from '../../components/ui/Button';
import Chip, { GrupoChips } from '../../components/ui/Chip';
import Esqueleto from '../../components/ui/Esqueleto';
import EvitaTeclado from '../../components/ui/EvitaTeclado';
import { Field, Input, MensajeError } from '../../components/ui/Field';
import Hoja from '../../components/ui/Hoja';
import Icono from '../../components/ui/Icono';
import Section from '../../components/ui/Section';
import { useAvisoCambios } from '../../hooks/useAvisoCambios';
import colors from '../../theme/colors';
import { contenido, radius, space, touch, type } from '../../theme/tokens';
import { categoriaLabel } from '../../utils/texto';
import type { Categoria, ProductoFormPayload, SizeTag, ProductoSize } from '../../types';
import type { ProductosStackParamList } from '../../navigation/TabNavigator';

type Props = NativeStackScreenProps<ProductosStackParamList, 'ProductoForm'>;

const ALL_SIZES: SizeTag[] = ['Mini', 'Chica', 'Mediana', 'Grande', 'Familiar', 'Por defecto'];

// La API solo acepta /^[a-z_]+$/: "Pasteles de boda" → "pasteles_de_boda", "Café" → "cafe"
function toCategoriaNombre(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-z_]/g, '');
}

interface Errores {
  nombre?: string;
  descripcion?: string;
  categoria?: string;
  sizes?: string;
}

export default function ProductoFormScreen({ route, navigation }: Props) {
  const editId = route.params?.id;
  const isEdit = !!editId;

  const [isLoading, setIsLoading] = useState(isEdit);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Campos
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [imagenUri, setImagenUri] = useState('');
  const [imagenUrl, setImagenUrl] = useState('');
  const [estatus, setEstatus] = useState(true);
  const [categoriaId, setCategoriaId] = useState('');
  const [sizesActivos, setSizesActivos] = useState<Set<SizeTag>>(new Set(['Por defecto']));
  const [precios, setPrecios] = useState<Record<SizeTag, string>>({
    Mini: '', Chica: '', Mediana: '', Grande: '', Familiar: '', 'Por defecto': '',
  });

  const [categorias, setCategorias] = useState<Categoria[]>([]);

  const [errores, setErrores] = useState<Errores>({});
  const [cambios, setCambios] = useState(false);
  const { permitirSalida } = useAvisoCambios(cambios);
  const scrollRef = useRef<ScrollView>(null);
  const nombreRef = useRef<TextInput>(null);
  const descripcionRef = useRef<TextInput>(null);
  const categoriaRef = useRef<TextInput>(null);
  const infoY = useRef(0);
  const sizesY = useRef(0);

  // Marca que hay cambios sin guardar y quita el error del campo que se está corrigiendo
  function editado(campo?: keyof Errores) {
    setCambios(true);
    if (campo) setErrores((prev) => ({ ...prev, [campo]: undefined }));
  }

  // Nueva categoría desde el formulario
  const queryClient = useQueryClient();
  const [showNuevaCategoria, setShowNuevaCategoria] = useState(false);
  const [nuevaCategoria, setNuevaCategoria] = useState('');
  const [categoriaError, setCategoriaError] = useState('');
  const [isCreatingCategoria, setIsCreatingCategoria] = useState(false);
  const nuevaCategoriaNombre = toCategoriaNombre(nuevaCategoria);

  async function handleCrearCategoria() {
    if (!nuevaCategoriaNombre) {
      setCategoriaError('Escribe el nombre de la categoría.');
      return;
    }
    const existente = categorias.find((c) => c.descripcion === nuevaCategoriaNombre);
    if (existente) {
      // Ya existe: solo la selecciona en lugar de duplicarla
      setCategoriaId(existente.id);
      editado('categoria');
      setShowNuevaCategoria(false);
      return;
    }
    setIsCreatingCategoria(true);
    try {
      await createCategoria(nuevaCategoriaNombre);
      const data = await getCategorias();
      setCategorias(data);
      const creada = data.find((c) => c.descripcion === nuevaCategoriaNombre);
      if (creada) {
        setCategoriaId(creada.id);
        editado('categoria');
      }
      // La lista de productos cachea las categorías para sus filtros
      queryClient.invalidateQueries({ queryKey: ['categorias'] });
      setShowNuevaCategoria(false);
    } catch {
      Alert.alert('Error', 'No se pudo crear la categoría.');
    } finally {
      setIsCreatingCategoria(false);
    }
  }

  useEffect(() => {
    loadCategorias();
    if (isEdit) loadProducto();
  }, []);

  async function loadCategorias() {
    try {
      const data = await getCategorias();
      setCategorias(data);
    } catch {}
  }

  async function loadProducto() {
    try {
      const p = await getProducto(editId!);
      setNombre(p.name);
      setDescripcion(p.descripcion);
      setImagenUrl(p.imagen);
      setEstatus(p.estatus);
      setCategoriaId(p.category);
      const activosSet = new Set(p.sizes.map((s) => s.size));
      setSizesActivos(activosSet);
      const preciosMap = { ...precios };
      p.sizes.forEach((s) => { preciosMap[s.size] = String(s.price); });
      setPrecios(preciosMap);
    } catch {
      Alert.alert('Error', 'No se pudo cargar el producto.');
      navigation.goBack();
    } finally {
      setIsLoading(false);
    }
  }

  async function handlePickImage() {
    const { status, canAskAgain } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      if (!canAskAgain) {
        Alert.alert(
          'Permiso requerido',
          'Habilita el acceso a la galería desde la Configuración del dispositivo.',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Abrir Configuración', onPress: () => Linking.openSettings() },
          ]
        );
      } else {
        Alert.alert('Permiso denegado', 'Se necesita acceso a la galería para subir imágenes.');
      }
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;

    const uri = result.assets[0].uri;
    setImagenUri(uri);
    setIsUploading(true);
    try {
      const url = await uploadImagen(uri);
      if (!url) throw new Error('URL vacía');
      setImagenUrl(url);
      setCambios(true);
    } catch {
      Alert.alert('Error', 'No se pudo subir la imagen. Intenta de nuevo.');
      setImagenUri('');
      // imagenUrl no se toca: conserva la imagen anterior si existía
    } finally {
      setIsUploading(false);
    }
  }

  function toggleSize(size: SizeTag) {
    editado('sizes');
    setSizesActivos((prev) => {
      const next = new Set(prev);
      if (next.has(size)) { next.delete(size); } else { next.add(size); }
      return next;
    });
  }

  function buildSizes(): ProductoSize[] {
    return ALL_SIZES
      .filter((s) => sizesActivos.has(s))
      .map((s) => ({ size: s, price: Number(precios[s]) || 0 }));
  }

  async function handleSave() {
    const sizes = buildSizes();
    const nuevos: Errores = {};
    if (nombre.trim().length < 3) nuevos.nombre = 'Escribe un nombre de al menos 3 caracteres.';
    if (descripcion.trim().length === 0) nuevos.descripcion = 'Escribe una descripción.';
    else if (descripcion.length > 200) nuevos.descripcion = 'La descripción no puede superar 200 caracteres.';
    if (!categoriaId) nuevos.categoria = 'Elige una categoría.';
    if (sizesActivos.size === 0) nuevos.sizes = 'Activa al menos un tamaño.';
    else if (sizes.some((s) => s.price <= 0)) nuevos.sizes = 'Escribe un precio mayor a 0 en cada tamaño activo.';
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      const y = nuevos.nombre || nuevos.descripcion || nuevos.categoria ? infoY.current : sizesY.current;
      scrollRef.current?.scrollTo({ y, animated: true });
      if (nuevos.nombre) nombreRef.current?.focus();
      else if (nuevos.descripcion) descripcionRef.current?.focus();
      return;
    }

    const payload: Record<string, unknown> = {
      name: nombre.trim(),
      descripcion: descripcion.trim(),
      estatus,
      category: categoriaId,
      sizes,
    };
    // Solo incluye imagen si tiene valor: evita sobrescribir con string vacío
    if (imagenUrl) {
      payload.imagen = imagenUrl;
    }

    setIsSaving(true);
    try {
      if (isEdit) {
        await updateProducto(editId!, payload);
      } else {
        await createProducto(payload as unknown as ProductoFormPayload);
      }
      permitirSalida();
      avisar(isEdit ? 'Cambios guardados' : 'Producto creado');
      navigation.goBack();
    } catch {
      Alert.alert('No se guardó el producto', 'Revisa la conexión a internet e inténtalo de nuevo. Lo que escribiste sigue aquí.');
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return <View style={styles.container}><View style={contenido}><Esqueleto renglones={4} /></View></View>;
  }

  const imagenPreview = imagenUri || imagenUrl;

  return (
    <EvitaTeclado style={styles.container}>
      <ScrollView ref={scrollRef} contentContainerStyle={[contenido, styles.content]} keyboardShouldPersistTaps="handled">
        {/* ── Foto ── */}
        <Pressable
          style={({ pressed }) => [styles.imagePicker, !imagenPreview && styles.imageVacia, pressed && styles.presionado]}
          onPress={handlePickImage}
          disabled={isUploading}
          accessibilityRole="button"
          accessibilityLabel={imagenPreview ? 'Cambiar foto' : 'Agregar foto'}
          accessibilityState={{ busy: isUploading }}
        >
          {imagenPreview ? (
            <>
              <Image source={{ uri: imagenPreview }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              {!isUploading && (
                <View style={styles.imageBadge}>
                  <Icono name="camera" size={16} />
                  <Text style={type.label}>Cambiar foto</Text>
                </View>
              )}
            </>
          ) : (
            <View style={styles.imagePlaceholder}>
              <Icono name="camera" size={24} color={colors.primary} />
              <Text style={type.strong}>Agregar foto</Text>
              <Text style={type.meta}>Se elige de tu galería.</Text>
            </View>
          )}
          {isUploading && (
            <View style={styles.uploadingOverlay} accessibilityLiveRegion="polite">
              <ActivityIndicator color={colors.textOnPrimary} />
              <Text style={[type.label, styles.uploadingText]}>Subiendo foto…</Text>
            </View>
          )}
        </Pressable>

        {/* ── Información ── */}
        <View onLayout={(e) => { infoY.current = e.nativeEvent.layout.y; }}>
          <Section title="Información">
            <Field label="Nombre" error={errores.nombre}>
              <Input
                ref={nombreRef}
                value={nombre}
                onChangeText={(t) => { setNombre(t); editado('nombre'); }}
                placeholder="Pastel de tres leches"
                invalid={!!errores.nombre}
                accessibilityLabel="Nombre del producto"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => descripcionRef.current?.focus()}
              />
            </Field>

            <Field label="Descripción" error={errores.descripcion} hint={`${descripcion.length} de 200 caracteres`}>
              <Input
                ref={descripcionRef}
                value={descripcion}
                onChangeText={(t) => { setDescripcion(t.slice(0, 200)); editado('descripcion'); }}
                placeholder="Sabor, relleno, decoración…"
                invalid={!!errores.descripcion}
                accessibilityLabel="Descripción"
                multiline
              />
            </Field>

            <Field label="Categoría" error={errores.categoria}>
              <GrupoChips etiqueta="Categoría">
                {categorias.map((cat) => (
                  <Chip
                    key={cat.id}
                    label={categoriaLabel(cat.descripcion)}
                    selected={categoriaId === cat.id}
                    onPress={() => { setCategoriaId(cat.id); editado('categoria'); }}
                  />
                ))}
              </GrupoChips>
              <Button
                label="Nueva categoría"
                variant="ghost"
                icon="plus"
                compact
                onPress={() => { setNuevaCategoria(''); setCategoriaError(''); setShowNuevaCategoria(true); }}
                style={styles.nuevaCategoria}
              />
            </Field>
          </Section>
        </View>

        {/* ── Tamaños y precios ── */}
        <View onLayout={(e) => { sizesY.current = e.nativeEvent.layout.y; }}>
          <Section title="Tamaños y precios" detalle="Elige los tamaños que vendes y escribe su precio." alRas>
            {!!errores.sizes && <View style={styles.sizesError}><MensajeError>{errores.sizes}</MensajeError></View>}
            {ALL_SIZES.map((size, idx) => {
              const activo = sizesActivos.has(size);
              return (
                <View key={size} style={[styles.sizeRow, idx > 0 && styles.linea]}>
                  <Pressable
                    style={styles.sizeToggle}
                    onPress={() => toggleSize(size)}
                    accessibilityRole="checkbox"
                    accessibilityLabel={size}
                    accessibilityState={{ checked: activo }}
                  >
                    <View style={[styles.casilla, activo && styles.casillaActiva]}>
                      {activo && <Icono name="check" size={16} color={colors.textOnPrimary} />}
                    </View>
                    <Text style={[type.body, styles.flex, !activo && styles.sizeInactive]}>{size}</Text>
                  </Pressable>
                  {activo && (
                    <View style={styles.precio}>
                      <Input
                        style={styles.precioInput}
                        value={precios[size]}
                        onChangeText={(t) => { setPrecios((prev) => ({ ...prev, [size]: t })); editado('sizes'); }}
                        placeholder="0"
                        keyboardType="numeric"
                        invalid={!!errores.sizes && !(Number(precios[size]) > 0)}
                        accessibilityLabel={`Precio ${size}`}
                      />
                      <Text style={[type.body, styles.pesos]} pointerEvents="none">$</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </Section>
        </View>

        <Section>
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={type.strong}>Disponible</Text>
              <Text style={type.meta}>Solo los productos disponibles aparecen al crear pedidos.</Text>
            </View>
            <Interruptor value={estatus} onValueChange={(v) => { setEstatus(v); editado(); }} label="Disponible" />
          </View>
        </Section>
      </ScrollView>

      <BarraGuardar label={isEdit ? 'Guardar cambios' : 'Crear producto'} onPress={handleSave} loading={isSaving} disabled={isUploading} />

      {/* ── Nueva categoría ── */}
      <Hoja visible={showNuevaCategoria} onClose={() => setShowNuevaCategoria(false)} titulo="Nueva categoría" foco={categoriaRef}>
        <View style={styles.hoja}>
          <Field
            label="Nombre"
            error={categoriaError || undefined}
            hint={nuevaCategoriaNombre ? `Se verá como «${categoriaLabel(nuevaCategoriaNombre)}»` : 'Solo letras y espacios.'}
          >
            <Input
              ref={categoriaRef}
              value={nuevaCategoria}
              onChangeText={(t) => { setNuevaCategoria(t); setCategoriaError(''); }}
              placeholder="Pasteles de boda"
              autoCorrect={false}
              invalid={!!categoriaError}
              returnKeyType="done"
              onSubmitEditing={handleCrearCategoria}
              accessibilityLabel="Nombre de la categoría"
            />
          </Field>
          <Button label="Crear categoría" onPress={handleCrearCategoria} loading={isCreatingCategoria} />
        </View>
      </Hoja>
    </EvitaTeclado>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, paddingTop: space.xs, paddingBottom: space.xl, gap: space.lg },
  linea: { borderTopWidth: 1, borderTopColor: colors.border },
  // ── Foto ──
  imagePicker: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surfaceMuted },
  imageVacia: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.input },
  presionado: { opacity: 0.8 },
  imagePlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.xs },
  imageBadge: {
    position: 'absolute',
    right: space.md,
    bottom: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  uploadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(43, 27, 17, 0.6)', justifyContent: 'center', alignItems: 'center', gap: space.sm },
  uploadingText: { color: colors.textOnPrimary },
  // ── Información ──
  nuevaCategoria: { alignSelf: 'flex-start', marginLeft: -space.md },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  // ── Tamaños ──
  sizesError: { paddingHorizontal: space.lg, paddingTop: space.md },
  sizeRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, paddingHorizontal: space.lg },
  sizeToggle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: touch.control },
  casilla: { width: 24, height: 24, borderRadius: radius.sm / 2, borderWidth: 1.5, borderColor: colors.input, alignItems: 'center', justifyContent: 'center' },
  casillaActiva: { backgroundColor: colors.black, borderColor: colors.black },
  sizeInactive: { color: colors.textSecondary },
  precio: { width: 132, justifyContent: 'center' },
  precioInput: { paddingLeft: space.xl + space.xs, ...type.tabular },
  pesos: { position: 'absolute', left: space.md, color: colors.textSecondary },
  hoja: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.lg },
});
