import React, { useCallback, useState } from 'react';
import {
  View, Text, ScrollView, Image, Switch,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getProducto, updateProducto, deleteProducto } from '../../api/productos';
import { getCategorias } from '../../api/categorias';
import Button from '../../components/ui/Button';
import Section from '../../components/ui/Section';
import colors from '../../theme/colors';
import { formatMoney, space, type } from '../../theme/tokens';
import type { Producto } from '../../types';
import type { ProductosStackParamList } from '../../navigation/TabNavigator';

type Props = NativeStackScreenProps<ProductosStackParamList, 'ProductoDetail'>;

export default function ProductoDetailScreen({ route, navigation }: Props) {
  const { id } = route.params;
  const [producto, setProducto] = useState<Producto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // product.category guarda el id: el nombre sale del catálogo de categorías
  const { data: categorias = [] } = useQuery({
    queryKey: ['categorias'],
    queryFn: getCategorias,
    staleTime: 1000 * 60 * 10,
  });

  // Recarga siempre que la pantalla gana el foco (incluso al volver del formulario de edición)
  useFocusEffect(
    useCallback(() => {
      loadProducto();
    }, [id])
  );

  async function loadProducto() {
    setIsLoading(true);
    try {
      const data = await getProducto(id);
      setProducto(data);
    } catch {
      Alert.alert('Error', 'No se pudo cargar el producto.');
      navigation.goBack();
    } finally {
      setIsLoading(false);
    }
  }

  async function handleToggleEstatus() {
    if (!producto) return;
    setIsSaving(true);
    try {
      const updated = await updateProducto(id, { estatus: !producto.estatus });
      setProducto(updated);
    } catch {
      Alert.alert('Error', 'No se pudo actualizar el estatus.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    Alert.alert(
      'Eliminar producto',
      '¿Estás seguro? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setIsSaving(true);
            try {
              await deleteProducto(id);
              navigation.goBack();
            } catch {
              Alert.alert('Error', 'No se pudo eliminar el producto.');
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

  if (!producto) return null;

  const categoria = categorias.find((c) => c.id === producto.category)?.descripcion;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {producto.imagen ? (
        <Image source={{ uri: producto.imagen }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Ionicons name="image-outline" size={40} color={colors.textMuted} />
        </View>
      )}

      <View style={styles.body}>
        {/* ── Encabezado ── */}
        <View style={styles.header}>
          <Text style={type.figure}>{producto.name}</Text>
          {!!categoria && <Text style={type.meta}>{categoria}</Text>}
          {!!producto.descripcion && <Text style={[type.body, styles.descripcion]}>{producto.descripcion}</Text>}
        </View>

        {/* ── Disponibilidad: un switch en lugar de badge + botón ── */}
        <Section>
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.switchTitle}>{producto.estatus ? 'Disponible' : 'No disponible'}</Text>
              <Text style={type.caption}>
                {producto.estatus ? 'Aparece al crear pedidos.' : 'No aparece al crear pedidos.'}
              </Text>
            </View>
            <Switch
              value={producto.estatus}
              onValueChange={handleToggleEstatus}
              disabled={isSaving}
              trackColor={{ false: colors.neutralBorder, true: colors.successBorder }}
              thumbColor={producto.estatus ? colors.successText : colors.surface}
            />
          </View>
        </Section>

        {/* ── Precios ── */}
        <Section title="Tamaños y precios">
          {producto.sizes.map((s, idx) => (
            <View key={s.size} style={[styles.sizeRow, idx > 0 && styles.sizeDivider]}>
              <Text style={type.body}>{s.size}</Text>
              <Text style={type.money}>{formatMoney(s.price)}</Text>
            </View>
          ))}
        </Section>

        <Button
          label="Editar producto"
          icon="create-outline"
          onPress={() => navigation.navigate('ProductoForm', { id })}
          disabled={isSaving}
        />
        <Button
          label="Eliminar producto"
          variant="danger"
          icon="trash-outline"
          onPress={handleDelete}
          disabled={isSaving}
          style={styles.deleteButton}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: space.xxl },
  image: { width: '100%', aspectRatio: 16 / 10, backgroundColor: colors.surface },
  imagePlaceholder: { alignItems: 'center', justifyContent: 'center' },
  body: { padding: space.lg },
  header: { gap: space.xs, marginBottom: space.lg },
  descripcion: { marginTop: space.sm, lineHeight: 24 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  switchTitle: { ...type.body, fontWeight: '600' },
  sizeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: space.md },
  sizeDivider: { borderTopWidth: 1, borderTopColor: colors.borderLight },
  deleteButton: { marginTop: space.lg },
});