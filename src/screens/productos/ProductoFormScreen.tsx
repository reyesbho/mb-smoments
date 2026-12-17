import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, Switch, Image, Linking,
  Modal, KeyboardAvoidingView, Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getProducto, createProducto, updateProducto, uploadImagen } from '../../api/productos';
import { getCategorias, createCategoria } from '../../api/categorias';
import Section from '../../components/ui/Section';
import Chip from '../../components/ui/Chip';
import Button from '../../components/ui/Button';
import { Field, Input, inputBox } from '../../components/ui/Field';
import colors from '../../theme/colors';
import { fontSize, radius, space, type } from '../../theme/tokens';
import type { Categoria, SizeTag, ProductoSize } from '../../types';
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

  // Nueva categoría desde el formulario
  const queryClient = useQueryClient();
  const [showNuevaCategoria, setShowNuevaCategoria] = useState(false);
  const [nuevaCategoria, setNuevaCategoria] = useState('');
  const [isCreatingCategoria, setIsCreatingCategoria] = useState(false);
  const nuevaCategoriaNombre = toCategoriaNombre(nuevaCategoria);

  async function handleCrearCategoria() {
    if (!nuevaCategoriaNombre) {
      Alert.alert('Validación', 'Escribe el nombre de la categoría.');
      return;
    }
    const existente = categorias.find((c) => c.descripcion === nuevaCategoriaNombre);
    if (existente) {
      // Ya existe: solo la selecciona en lugar de duplicarla
      setCategoriaId(existente.id);
      setShowNuevaCategoria(false);
      return;
    }
    setIsCreatingCategoria(true);
    try {
      await createCategoria(nuevaCategoriaNombre);
      const data = await getCategorias();
      setCategorias(data);
      const creada = data.find((c) => c.descripcion === nuevaCategoriaNombre);
      if (creada) setCategoriaId(creada.id);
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
    } catch {
      Alert.alert('Error', 'No se pudo subir la imagen. Intenta de nuevo.');
      setImagenUri('');
      // imagenUrl no se toca: conserva la imagen anterior si existía
    } finally {
      setIsUploading(false);
    }
  }

  function toggleSize(size: SizeTag) {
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
    if (nombre.trim().length < 3) return Alert.alert('Validación', 'El nombre debe tener al menos 3 caracteres.');
    if (descripcion.trim().length === 0) return Alert.alert('Validación', 'La descripción es requerida.');
    if (descripcion.length > 200) return Alert.alert('Validación', 'La descripción no puede superar 200 caracteres.');
    if (!categoriaId) return Alert.alert('Validación', 'Selecciona una categoría.');
    if (sizesActivos.size === 0) return Alert.alert('Validación', 'Activa al menos un tamaño.');
    const sizes = buildSizes();
    if (sizes.some((s) => s.price <= 0)) return Alert.alert('Validación', 'Todos los tamaños activos deben tener un precio mayor a 0.');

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
        await createProducto(payload);
      }
      navigation.goBack();
    } catch {
      Alert.alert('Error', 'No se pudo guardar el producto.');
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />;
  }

  const imagenPreview = imagenUri || imagenUrl;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {/* ── Imagen ── */}
      <TouchableOpacity
        style={styles.imagePicker}
        onPress={handlePickImage}
        disabled={isUploading}
        accessibilityRole="button"
        accessibilityLabel={imagenPreview ? 'Cambiar imagen' : 'Agregar imagen'}
      >
        {imagenPreview ? (
          <>
            <Image source={{ uri: imagenPreview }} style={styles.imagePreview} resizeMode="cover" />
            {!isUploading && (
              <View style={styles.imageBadge}>
                <Ionicons name="camera-outline" size={16} color={colors.textOnPrimary} />
                <Text style={styles.imageBadgeText}>Cambiar</Text>
              </View>
            )}
          </>
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="camera-outline" size={28} color={colors.textSecondary} />
            <Text style={type.meta}>Agregar imagen</Text>
          </View>
        )}
        {isUploading && (
          <View style={styles.uploadingOverlay}>
            <ActivityIndicator color={colors.textOnPrimary} />
            <Text style={styles.uploadingText}>Subiendo imagen…</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* ── Información ── */}
      <Section title="Información">
        <Field label="Nombre" required hint="Mínimo 3 caracteres.">
          <Input value={nombre} onChangeText={setNombre} placeholder="Nombre del producto" />
        </Field>

        <Field label="Descripción" required hint={`${descripcion.length} de 200 caracteres.`}>
          <Input
            value={descripcion}
            onChangeText={(t) => setDescripcion(t.slice(0, 200))}
            placeholder="Sabor, relleno, decoración…"
            multiline
          />
        </Field>

        <Field
          label="Categoría"
          required
          aside={
            <TouchableOpacity
              style={styles.addCategoria}
              onPress={() => { setNuevaCategoria(''); setShowNuevaCategoria(true); }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Nueva categoría"
            >
              <Ionicons name="add" size={18} color={colors.primary} />
            </TouchableOpacity>
          }
        >
          <View style={styles.chipsRow}>
            {categorias.map((cat) => (
              <Chip
                key={cat.id}
                label={cat.descripcion}
                selected={categoriaId === cat.id}
                onPress={() => setCategoriaId(cat.id)}
              />
            ))}
          </View>
        </Field>

        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={styles.switchTitle}>Disponible</Text>
            <Text style={type.caption}>Solo los productos disponibles aparecen al crear pedidos.</Text>
          </View>
          <Switch
            value={estatus}
            onValueChange={setEstatus}
            trackColor={{ false: colors.neutralBorder, true: colors.successBorder }}
            thumbColor={estatus ? colors.successText : colors.surface}
          />
        </View>
      </Section>

      {/* ── Tamaños y precios ── */}
      <Section title="Tamaños y precios">
        <Text style={[type.caption, styles.sizesHint]}>Elige los tamaños que vendes y escribe su precio.</Text>
        {ALL_SIZES.map((size, idx) => {
          const activo = sizesActivos.has(size);
          return (
            <View key={size} style={[styles.sizeRow, idx > 0 && styles.sizeDivider]}>
              <TouchableOpacity
                style={styles.sizeToggle}
                onPress={() => toggleSize(size)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: activo }}
              >
                <Ionicons
                  name={activo ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={activo ? colors.textPrimary : colors.textMuted}
                />
                <Text style={[type.body, !activo && styles.sizeInactive]}>{size}</Text>
              </TouchableOpacity>
              {activo && (
                <View style={styles.priceInputWrap}>
                  <Text style={styles.priceSymbol}>$</Text>
                  <TextInput
                    style={styles.priceInput}
                    value={precios[size]}
                    onChangeText={(t) => setPrecios((prev) => ({ ...prev, [size]: t }))}
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    accessibilityLabel={`Precio ${size}`}
                  />
                </View>
              )}
            </View>
          );
        })}
      </Section>

      <Button
        label={isEdit ? 'Guardar cambios' : 'Crear producto'}
        onPress={handleSave}
        loading={isSaving}
        disabled={isUploading}
        style={styles.saveBtn}
      />

      {/* ── Modal: nueva categoría ── */}
      <Modal
        visible={showNuevaCategoria}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNuevaCategoria(false)}
      >
        <KeyboardAvoidingView
          style={styles.overlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <Text style={type.title}>Nueva categoría</Text>
            <Input
              value={nuevaCategoria}
              onChangeText={setNuevaCategoria}
              placeholder="Ej. pasteles de boda"
              autoFocus
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleCrearCategoria}
              accessibilityLabel="Nombre de la categoría"
            />
            {!!nuevaCategoriaNombre && nuevaCategoriaNombre !== nuevaCategoria && (
              <Text style={type.caption}>Se guardará como {nuevaCategoriaNombre}</Text>
            )}
            <View style={styles.modalActions}>
              <Button
                label="Cancelar"
                variant="secondary"
                onPress={() => setShowNuevaCategoria(false)}
                style={styles.flex}
              />
              <Button
                label="Crear"
                onPress={handleCrearCategoria}
                loading={isCreatingCategoria}
                style={styles.flex}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, paddingBottom: space.xxl },
  // ── Imagen ──
  imagePicker: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    marginBottom: space.md,
  },
  imagePreview: { width: '100%', height: '100%' },
  imagePlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.sm },
  imageBadge: {
    position: 'absolute',
    right: space.md,
    bottom: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(59, 36, 22, 0.75)',
  },
  imageBadgeText: { color: colors.textOnPrimary, fontSize: fontSize.sm, fontWeight: '600' },
  uploadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(59, 36, 22, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: space.sm,
  },
  uploadingText: { color: colors.textOnPrimary, fontWeight: '600' },
  // ── Información ──
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  switchTitle: { ...type.body, fontWeight: '600' },
  // ── Tamaños ──
  sizesHint: { marginBottom: space.sm },
  sizeRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56 },
  sizeDivider: { borderTopWidth: 1, borderTopColor: colors.borderLight },
  sizeToggle: { flexDirection: 'row', alignItems: 'center', gap: space.sm, width: 150, paddingVertical: space.sm },
  sizeInactive: { color: colors.textMuted },
  priceInputWrap: { ...inputBox, flex: 1, flexDirection: 'row', alignItems: 'center' },
  priceSymbol: { fontSize: fontSize.md, color: colors.textSecondary, marginRight: space.xs },
  priceInput: { flex: 1, fontSize: fontSize.md, color: colors.textPrimary, paddingVertical: 0 },
  saveBtn: { marginTop: space.sm },
  // ── Nueva categoría ──
  addCategoria: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(59, 36, 22, 0.45)',
    justifyContent: 'center',
    padding: space.xl,
  },
  modalCard: { backgroundColor: colors.surface, borderRadius: radius.md, padding: space.xl, gap: space.md },
  modalActions: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
});