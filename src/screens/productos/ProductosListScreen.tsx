import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useProductos } from '../../hooks/useProductos';
import { getCategorias } from '../../api/categorias';
import ProductoCard from '../../components/productos/ProductoCard';
import Buscador from '../../components/ui/Buscador';
import Chip from '../../components/ui/Chip';
import EmptyState, { ErrorState } from '../../components/ui/EmptyState';
import Esqueleto from '../../components/ui/Esqueleto';
import Fab, { FAB_CLEARANCE } from '../../components/ui/Fab';
import Segmentos from '../../components/ui/Segmentos';
import colors from '../../theme/colors';
import { contenido, space } from '../../theme/tokens';
import { categoriaLabel, normalizar } from '../../utils/texto';
import type { ProductosStackParamList } from '../../navigation/TabNavigator';

type Props = NativeStackScreenProps<ProductosStackParamList, 'ProductosList'>;

type EstatusFiltro = 'activos' | 'todos' | 'inactivos';

const ESTATUS_FILTROS: { label: string; value: EstatusFiltro }[] = [
  { label: 'Disponibles', value: 'activos' },
  { label: 'No disponibles', value: 'inactivos' },
  { label: 'Todos', value: 'todos' },
];

function estatusToParam(f: EstatusFiltro): boolean | undefined {
  if (f === 'activos') return true;
  if (f === 'inactivos') return false;
  return undefined;
}

export default function ProductosListScreen({ navigation }: Props) {
  const [estatusFiltro, setEstatusFiltro] = useState<EstatusFiltro>('activos');
  const [categoriaFiltro, setCategoriaFiltro] = useState<string | undefined>(undefined);
  const [busqueda, setBusqueda] = useState('');
  const [jalando, setJalando] = useState(false);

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

  async function jalar() {
    setJalando(true);
    await refresh();
    setJalando(false);
  }

  const nombreCategoria = (id: string) => categoriaLabel(categorias.find((c) => c.id === id)?.descripcion);

  // El catálogo llega completo, así que buscar por nombre no necesita otra consulta
  const texto = normalizar(busqueda);
  const visibles = useMemo(
    () => (texto ? productos.filter((p) => normalizar(p.name ?? '').includes(texto)) : productos),
    [productos, texto]
  );

  return (
    <View style={styles.container}>
      <View style={[contenido, styles.filtros]}>
        <View style={styles.margen}>
          <Segmentos etiqueta="Filtrar por disponibilidad" opciones={ESTATUS_FILTROS} value={estatusFiltro} onChange={setEstatusFiltro} />
          <View style={styles.fila}><Buscador value={busqueda} onChange={setBusqueda} placeholder="Buscar producto" /></View>
        </View>
        {categorias.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.categorias}
            accessibilityRole="radiogroup"
            accessibilityLabel="Filtrar por categoría"
          >
            <Chip label="Todas" selected={categoriaFiltro === undefined} onPress={() => setCategoriaFiltro(undefined)} />
            {categorias.map((cat) => (
              <Chip
                key={cat.id}
                label={categoriaLabel(cat.descripcion)}
                selected={categoriaFiltro === cat.id}
                onPress={() => setCategoriaFiltro(cat.id)}
              />
            ))}
          </ScrollView>
        )}
      </View>

      {isLoading ? (
        <View style={contenido}><Esqueleto foto /></View>
      ) : error ? (
        <ErrorState que="el catálogo" onRetry={refresh} retrying={isRefreshing} />
      ) : (
        <FlatList
          data={visibles}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ProductoCard
              producto={item}
              categoria={nombreCategoria(item.category)}
              onPress={() => navigation.navigate('ProductoDetail', { id: item.id })}
              onToggleEstatus={toggleEstatus}
            />
          )}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[contenido, styles.list]}
          refreshControl={<RefreshControl refreshing={jalando} onRefresh={jalar} colors={[colors.primary]} tintColor={colors.primary} />}
          ListEmptyComponent={
            texto ? (
              <EmptyState icon="search" title={`Ningún producto coincide con «${busqueda.trim()}»`} hint="Revisa el nombre o cambia los filtros." />
            ) : (
              <EmptyState
                icon="pastel"
                title="No hay productos aquí"
                hint={estatusFiltro === 'activos' && !categoriaFiltro
                  ? 'Toca «Nuevo producto» para agregar el primero.'
                  : 'Prueba con otro filtro.'}
              />
            )
          }
        />
      )}

      <Fab label="Nuevo producto" onPress={() => navigation.navigate('ProductoForm', {})} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  filtros: { paddingTop: space.xs, paddingBottom: space.md, gap: space.md },
  margen: { paddingHorizontal: space.lg, gap: space.md },
  fila: { flexDirection: 'row' },
  categorias: { gap: space.sm, paddingHorizontal: space.lg },
  list: { paddingHorizontal: space.lg, paddingBottom: FAB_CLEARANCE },
});
