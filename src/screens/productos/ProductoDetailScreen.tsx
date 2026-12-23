import React, { useCallback, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getProducto, updateProducto, deleteProducto } from '../../api/productos';
import { getCategorias } from '../../api/categorias';
import { Interruptor } from '../../components/productos/ProductoCard';
import { avisar } from '../../components/ui/Aviso';
import Button from '../../components/ui/Button';
import Esqueleto from '../../components/ui/Esqueleto';
import FotoProducto from '../../components/ui/FotoProducto';
import Section from '../../components/ui/Section';
import colors from '../../theme/colors';
import { contenido, formatMoney, radius, space, type } from '../../theme/tokens';
import { categoriaLabel } from '../../utils/texto';
import type { Producto } from '../../types';
import type { ProductosStackParamList } from '../../navigation/TabNavigator';

type Props = NativeStackScreenProps<ProductosStackParamList, 'ProductoDetail'>;

export default function ProductoDetailScreen({ route, navigation }: Props) {
  const { id } = route.params;
  const [producto, setProducto] = useState<Producto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const yaCargado = useRef(false);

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
    // Al volver de editar se actualiza sin borrar lo que ya se veía
    if (!yaCargado.current) setIsLoading(true);
    try {
      const data = await getProducto(id);
      setProducto(data);
      yaCargado.current = true;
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
      avisar(updated.estatus ? 'Producto disponible para pedidos' : 'El producto ya no aparece al crear pedidos');
    } catch {
      Alert.alert('Error', 'No se pudo actualizar el estatus.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    Alert.alert(
      '¿Eliminar este producto?',
      `Se borrará «${producto?.name ?? ''}» del catálogo. Esta acción no se puede deshacer.`,
      [
        { text: 'Conservar producto', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setIsSaving(true);
            try {
              await deleteProducto(id);
              avisar('Producto eliminado');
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
    return <View style={styles.container}><View style={contenido}><Esqueleto renglones={3} foto /></View></View>;
  }

  if (!producto) return null;

  const categoria = categoriaLabel(categorias.find((c) => c.id === producto.category)?.descripcion);

  return (
    <ScrollView style={styles.container} contentContainerStyle={[contenido, styles.content]}>
      <FotoProducto uri={producto.imagen} apagada={!producto.estatus} style={styles.image} />

      <View style={styles.header}>
        <Text style={type.heading} accessibilityRole="header">{producto.name}</Text>
        {!!categoria && <Text style={type.meta}>{categoria}</Text>}
        {!!producto.descripcion && <Text style={[type.body, styles.descripcion]}>{producto.descripcion}</Text>}
        <Button
          label="Editar producto"
          variant="secondary"
          icon="edit-2"
          onPress={() => navigation.navigate('ProductoForm', { id })}
          disabled={isSaving}
          style={styles.editar}
        />
      </View>

      {/* ── Precios y disponibilidad ── */}
      <Section title="Tamaños y precios" alRas>
        {producto.sizes.map((s, idx) => (
          <View key={s.size} style={[styles.sizeRow, idx > 0 && styles.linea]} accessible>
            <Text style={type.body}>{s.size === 'Por defecto' ? 'Precio' : s.size}</Text>
            <Text style={type.money}>{formatMoney(s.price)}</Text>
          </View>
        ))}
      </Section>

      <Section>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={type.strong}>{producto.estatus ? 'Disponible' : 'No disponible'}</Text>
            <Text style={type.meta}>{producto.estatus ? 'Aparece al crear pedidos.' : 'No aparece al crear pedidos.'}</Text>
          </View>
          <Interruptor value={producto.estatus} onValueChange={handleToggleEstatus} disabled={isSaving} label="Disponible" />
        </View>
      </Section>

      <Button label="Eliminar producto" variant="dangerGhost" icon="trash-2" onPress={handleDelete} disabled={isSaving} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, paddingTop: space.xs, paddingBottom: space.xxl, gap: space.lg },
  linea: { borderTopWidth: 1, borderTopColor: colors.border },
  image: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg },
  header: { gap: space.xs },
  descripcion: { marginTop: space.xs },
  editar: { marginTop: space.md },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  sizeRow: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
});
