import React, { useState } from 'react';
import {
  View, Text, FlatList, ScrollView,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useProductos } from '../../hooks/useProductos';
import { getCategorias } from '../../api/categorias';
import ProductoCard from '../../components/productos/ProductoCard';
import Chip from '../../components/ui/Chip';
import Fab, { FAB_CLEARANCE } from '../../components/ui/Fab';
import EmptyState from '../../components/ui/EmptyState';
import colors from '../../theme/colors';
import { space, type } from '../../theme/tokens';
import type { ProductosStackParamList } from '../../navigation/TabNavigator';

type Props = NativeStackScreenProps<ProductosStackParamList, 'ProductosList'>;

type EstatusFiltro = 'activos' | 'todos' | 'inactivos';

const ESTATUS_FILTROS: { label: string; value: EstatusFiltro }[] = [
  { label: 'Activos', value: 'activos' },
  { label: 'Todos', value: 'todos' },
  { label: 'Inactivos', value: 'inactivos' },
];

function estatusToParam(f: EstatusFiltro): boolean | undefined {
  if (f === 'activos') return true;
  if (f === 'inactivos') return false;
  return undefined;
}

export default function ProductosListScreen({ navigation }: Props) {
  const [estatusFiltro, setEstatusFiltro] = useState<EstatusFiltro>('activos');
  const [categoriaFiltro, setCategoriaFiltro] = useState<string | undefined>(undefined);

  const { productos, isLoading, isRefreshing, error, refresh, toggleEstatus } = useProductos({
    estatus: estatusToParam(estatusFiltro),
    category: categoriaFiltro,
  });

  const { data: categorias = [] } = useQuery({
    queryKey: ['categorias'],
    queryFn: getCategorias,
    staleTime: 1000 * 60 * 10,
  });

  useFocusEffect(
    React.useCallback(() => {
      refresh();
    }, [estatusFiltro, categoriaFiltro])
  );

  return (
    <View style={styles.container}>
      {/* ── Filtros: estatus y categoría ── */}
      <View style={styles.filtros}>
        <View style={styles.chipsRow}>
          {ESTATUS_FILTROS.map((f) => (
            <Chip
              key={f.value}
              label={f.label}
              selected={estatusFiltro === f.value}
              onPress={() => setEstatusFiltro(f.value)}
            />
          ))}
        </View>

        {categorias.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categorias}>
            <Text style={[type.label, styles.categoriasLabel]}>Categoría</Text>
            <Chip label="Todas" selected={categoriaFiltro === undefined} onPress={() => setCategoriaFiltro(undefined)} />
            {categorias.map((cat) => (
              <Chip
                key={cat.id}
                label={cat.descripcion}
                selected={categoriaFiltro === cat.id}
                onPress={() => setCategoriaFiltro(cat.id)}
              />
            ))}
          </ScrollView>
        )}
      </View>

      {/* ── Lista ── */}
      {isLoading ? (
        <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />
      ) : error ? (
        <EmptyState
          icon="cloud-offline-outline"
          tone="error"
          title="No se pudieron cargar los productos"
          hint="Revisa tu conexión y desliza hacia abajo para reintentar."
        />
      ) : (
        <FlatList
          data={productos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ProductoCard
              producto={item}
              onPress={() => navigation.navigate('ProductoDetail', { id: item.id })}
              onToggleEstatus={toggleEstatus}
            />
          )}
          contentContainerStyle={styles.list}
          onRefresh={refresh}
          refreshing={isRefreshing}
          ListEmptyComponent={
            <EmptyState
              icon="gift-outline"
              title="No hay productos aquí"
              hint={estatusFiltro === 'activos' && !categoriaFiltro
                ? 'Toca «Nuevo producto» para agregar el primero.'
                : 'Prueba con otro filtro.'}
            />
          }
        />
      )}

      <Fab label="Nuevo producto" onPress={() => navigation.navigate('ProductoForm', {})} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  filtros: { paddingTop: space.md, paddingBottom: space.sm, gap: space.sm },
  chipsRow: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.lg },
  categorias: { gap: space.sm, paddingHorizontal: space.lg, alignItems: 'center' },
  categoriasLabel: { marginRight: space.xs },
  list: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: FAB_CLEARANCE },
  loader: { flex: 1 },
});