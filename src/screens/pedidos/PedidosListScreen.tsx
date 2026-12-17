import React, { useState } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { usePedidos } from '../../hooks/usePedidos';
import PedidoCard from '../../components/pedidos/PedidoCard';
import Chip from '../../components/ui/Chip';
import Fab, { FAB_CLEARANCE } from '../../components/ui/Fab';
import EmptyState from '../../components/ui/EmptyState';
import { inputBox } from '../../components/ui/Field';
import colors from '../../theme/colors';
import { fontSize, radius, space, type } from '../../theme/tokens';
import type { PedidoEstatus } from '../../types';
import type { PedidosStackParamList } from '../../navigation/TabNavigator';

// Convierte Date → 'DD-MM-YYYY' (formato que espera el API)
function toApiDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${dd}-${mm}-${date.getFullYear()}`;
}

// Convierte Date → 'DD/MM/YYYY' (para mostrar en UI)
function toDisplayDate(date: Date): string {
  return date.toLocaleDateString('es-MX', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  });
}

type Props = NativeStackScreenProps<PedidosStackParamList, 'PedidosList'>;

const FILTROS: { label: string; value: PedidoEstatus | undefined }[] = [
  { label: 'Todos', value: undefined },
  { label: 'Por hacer', value: 'TODO' },
  { label: 'Entregados', value: 'DONE' },
  { label: 'Cancelados', value: 'CANCELED' },
];

export default function PedidosListScreen({ navigation }: Props) {
  const [estatusFiltro, setEstatusFiltro] = useState<PedidoEstatus | undefined>(undefined);
  const [busqueda, setBusqueda] = useState('');

  // Panel de filtros
  const [showFiltros, setShowFiltros] = useState(false);

  // Filtro de rango de fechas
  const [fechaDesde, setFechaDesde] = useState<Date | null>(null);
  const [fechaHasta, setFechaHasta] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<'desde' | 'hasta'>('desde');

  const hayFiltroFecha = fechaDesde !== null || fechaHasta !== null;
  const filtrosActivos = (estatusFiltro ? 1 : 0) + (hayFiltroFecha ? 1 : 0);

  const {
    pedidos, isLoading, isRefreshing, isFetchingNextPage,
    hasNextPage, error, refresh, fetchNextPage,
  } = usePedidos({
    estatus: estatusFiltro,
    fechaInicio: fechaDesde ? toApiDate(fechaDesde) : undefined,
    fechaFin: fechaHasta ? toApiDate(fechaHasta) : undefined,
  });

  function openPicker(target: 'desde' | 'hasta') {
    setPickerTarget(target);
    setShowPicker(true);
  }

  function handlePickerChange(_event: DateTimePickerEvent, selected?: Date) {
    setShowPicker(false);
    if (!selected) return;
    if (pickerTarget === 'desde') {
      setFechaDesde(selected);
      // Si "hasta" está vacío o es anterior, lo ajusta al mismo día
      if (!fechaHasta || selected > fechaHasta) setFechaHasta(selected);
    } else {
      setFechaHasta(selected);
    }
  }

  function limpiarFechas() {
    setFechaDesde(null);
    setFechaHasta(null);
  }

  // Refrescar al volver a la pantalla
  useFocusEffect(
    React.useCallback(() => {
      refresh();
    }, [estatusFiltro])
  );

  const pedidosFiltrados = busqueda.trim()
    ? pedidos.filter((p) =>
        (p.clienteLower ?? p.cliente.toLowerCase()).includes(busqueda.trim().toLowerCase())
      )
    : pedidos;

  return (
    <View style={styles.container}>
      {/* ── Buscador + botón de filtros ── */}
      <View style={styles.toolbar}>
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por cliente"
            placeholderTextColor={colors.textMuted}
            value={busqueda}
            onChangeText={setBusqueda}
            returnKeyType="search"
          />
        </View>
        <TouchableOpacity
          style={[styles.filtrosBtn, (showFiltros || filtrosActivos > 0) && styles.filtrosBtnActive]}
          onPress={() => setShowFiltros((v) => !v)}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={`Filtros${filtrosActivos ? `, ${filtrosActivos} activos` : ''}`}
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={showFiltros || filtrosActivos > 0 ? colors.textOnPrimary : colors.textPrimary}
          />
          {filtrosActivos > 0 && (
            <View style={styles.contador}>
              <Text style={styles.contadorText}>{filtrosActivos}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* ── Panel de filtros ── */}
      {showFiltros && (
        <View style={styles.filtrosPanel}>
          <Text style={type.label}>Estatus</Text>
          <View style={styles.chipsRow}>
            {FILTROS.map((f) => (
              <Chip
                key={String(f.value)}
                label={f.label}
                selected={estatusFiltro === f.value}
                onPress={() => setEstatusFiltro(f.value)}
              />
            ))}
          </View>

          <Text style={[type.label, styles.panelGap]}>Fecha de entrega</Text>
          <View style={styles.chipsRow}>
            <Chip
              label={fechaDesde ? `Desde ${toDisplayDate(fechaDesde)}` : 'Desde'}
              selected={!!fechaDesde}
              onPress={() => openPicker('desde')}
            />
            <Chip
              label={fechaHasta ? `Hasta ${toDisplayDate(fechaHasta)}` : 'Hasta'}
              selected={!!fechaHasta}
              onPress={() => openPicker('hasta')}
            />
            {hayFiltroFecha && (
              <TouchableOpacity onPress={limpiarFechas} style={styles.limpiar} accessibilityRole="button">
                <Text style={styles.limpiarText}>Quitar fechas</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {showPicker && (
        <DateTimePicker
          value={pickerTarget === 'desde' ? (fechaDesde ?? new Date()) : (fechaHasta ?? new Date())}
          mode="date"
          display="default"
          onChange={handlePickerChange}
        />
      )}

      {/* Lista */}
      {isLoading ? (
        <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />
      ) : error ? (
        <EmptyState
          icon="cloud-offline-outline"
          tone="error"
          title="No se pudieron cargar los pedidos"
          hint="Revisa tu conexión y desliza hacia abajo para reintentar."
        />
      ) : (
        <FlatList
          data={pedidosFiltrados}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <PedidoCard
              pedido={item}
              onPress={() => navigation.navigate('PedidoDetail', { id: item.id })}
            />
          )}
          contentContainerStyle={styles.list}
          onRefresh={refresh}
          refreshing={isRefreshing}
          onEndReached={() => { if (hasNextPage) fetchNextPage(); }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            isFetchingNextPage
              ? <ActivityIndicator style={styles.footerLoader} color={colors.primary} />
              : null
          }
          ListEmptyComponent={
            busqueda.trim() || filtrosActivos > 0 ? (
              <EmptyState
                icon="search-outline"
                title="Ningún pedido coincide"
                hint="Cambia la búsqueda o quita filtros."
              />
            ) : (
              <EmptyState
                icon="clipboard-outline"
                title="Aún no hay pedidos"
                hint="Toca «Nuevo pedido» para registrar el primero."
              />
            )
          }
        />
      )}

      <Fab label="Nuevo pedido" onPress={() => navigation.navigate('PedidoForm', {})} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  // ── Barra superior ──
  toolbar: {
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.sm,
  },
  search: {
    ...inputBox,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  searchInput: { flex: 1, fontSize: fontSize.md, color: colors.textPrimary, paddingVertical: 0 },
  filtrosBtn: {
    ...inputBox,
    width: 48,
    paddingHorizontal: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtrosBtnActive: { backgroundColor: colors.textPrimary, borderColor: colors.textPrimary },
  contador: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xs,
  },
  contadorText: { fontSize: fontSize.xs, color: colors.textOnPrimary, fontWeight: '700' },
  // ── Panel de filtros ──
  filtrosPanel: {
    marginHorizontal: space.lg,
    marginBottom: space.sm,
    padding: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: space.sm,
  },
  panelGap: { marginTop: space.sm },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  limpiar: { paddingHorizontal: space.sm, paddingVertical: space.sm },
  limpiarText: { fontSize: fontSize.sm, color: colors.primary, fontWeight: '600' },
  // ── Lista ──
  list: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: FAB_CLEARANCE },
  loader: { flex: 1 },
  footerLoader: { paddingVertical: space.lg },
});