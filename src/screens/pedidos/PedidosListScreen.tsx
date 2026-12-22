import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Platform, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { usePedidos } from '../../hooks/usePedidos';
import PedidoCard from '../../components/pedidos/PedidoCard';
import BotonIcono from '../../components/ui/BotonIcono';
import Buscador from '../../components/ui/Buscador';
import Button from '../../components/ui/Button';
import EmptyState, { ErrorState } from '../../components/ui/EmptyState';
import Esqueleto from '../../components/ui/Esqueleto';
import Fab, { FAB_CLEARANCE } from '../../components/ui/Fab';
import { CampoBoton, Field } from '../../components/ui/Field';
import Hoja from '../../components/ui/Hoja';
import Segmentos from '../../components/ui/Segmentos';
import colors from '../../theme/colors';
import { contenido, fonts, space, touch, type } from '../../theme/tokens';
import { diaCorto, diaLargo, toApiDate } from '../../utils/fecha';
import { agruparPedidos } from '../../utils/pedido';
import { normalizar } from '../../utils/texto';
import type { PedidoEstatus } from '../../types';
import type { PedidosStackParamList } from '../../navigation/TabNavigator';

type Props = NativeStackScreenProps<PedidosStackParamList, 'PedidosList'>;

const FILTROS: { label: string; value: PedidoEstatus | undefined }[] = [
  { label: 'Por hacer', value: 'TODO' },
  { label: 'Entregados', value: 'DONE' },
  { label: 'Cancelados', value: 'CANCELED' },
  { label: 'Todos', value: undefined },
];

export default function PedidosListScreen({ navigation }: Props) {
  // Al entrar se ve lo pendiente, como en el portal. La API ordena por estatus: en "Todos" salen primero los cancelados
  const [estatusFiltro, setEstatusFiltro] = useState<PedidoEstatus | undefined>('TODO');
  const [busqueda, setBusqueda] = useState('');
  const [jalando, setJalando] = useState(false);

  // Filtro de rango de fechas
  const [showFechas, setShowFechas] = useState(false);
  const [fechaDesde, setFechaDesde] = useState<Date | null>(null);
  const [fechaHasta, setFechaHasta] = useState<Date | null>(null);
  const [pickerTarget, setPickerTarget] = useState<'desde' | 'hasta' | null>(null);

  const hayFiltroFecha = fechaDesde !== null || fechaHasta !== null;

  const {
    pedidos, isLoading, isRefreshing, isFetchingNextPage,
    hasNextPage, error, refresh, fetchNextPage,
  } = usePedidos({
    estatus: estatusFiltro,
    fechaInicio: fechaDesde ? toApiDate(fechaDesde) : undefined,
    fechaFin: fechaHasta ? toApiDate(fechaHasta) : undefined,
    // Mismo tamaño de página que el portal: con más pedidos juntos, los grupos por fecha salen completos
    pageSize: 50,
  });

  function handlePickerChange(event: DateTimePickerEvent, selected?: Date) {
    const target = pickerTarget;
    // En iOS el calendario queda a la vista hasta cerrar la hoja
    if (Platform.OS !== 'ios') setPickerTarget(null);
    // Al cancelar, Android también manda una fecha: sin esto se aplicaría un filtro que nadie eligió
    if (event.type === 'dismissed' || !selected) return;
    if (target === 'desde') {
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

  async function jalar() {
    setJalando(true);
    await refresh();
    setJalando(false);
  }

  const texto = normalizar(busqueda);
  const grupos = useMemo(() => {
    const lista = texto ? pedidos.filter((p) => normalizar(p.cliente ?? '').includes(texto)) : pedidos;
    return agruparPedidos(lista, estatusFiltro === 'TODO');
  }, [pedidos, texto, estatusFiltro]);

  const rango = fechaDesde && fechaHasta && toApiDate(fechaDesde) === toApiDate(fechaHasta)
    ? diaLargo(fechaDesde)
    : [fechaDesde && `Desde ${diaCorto(fechaDesde)}`, fechaHasta && `hasta ${diaCorto(fechaHasta)}`].filter(Boolean).join(' ');

  // La búsqueda solo revisa lo ya cargado: se ofrece seguir en lugar de decir que no existe
  const buscarMas = !!texto && hasNextPage && (
    <View style={styles.buscarMas}>
      <Text style={[type.meta, styles.centro]}>Se buscó en los {pedidos.length} pedidos cargados.</Text>
      <Button label="Buscar en más pedidos" variant="secondary" compact onPress={() => fetchNextPage()} loading={isFetchingNextPage} />
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={[contenido, styles.filtros]}>
        <Segmentos etiqueta="Filtrar por estatus" opciones={FILTROS} value={estatusFiltro} onChange={setEstatusFiltro} />
        <View style={styles.fila}>
          <Buscador value={busqueda} onChange={setBusqueda} placeholder="Buscar por cliente" />
          <BotonIcono
            icon="calendar"
            label={hayFiltroFecha ? `Filtrar por fecha de entrega. ${rango}` : 'Filtrar por fecha de entrega'}
            onPress={() => setShowFechas(true)}
            borde
            color={hayFiltroFecha ? colors.textOnPrimary : undefined}
            style={[styles.fechaBtn, hayFiltroFecha && styles.fechaBtnActivo]}
          />
        </View>
        {hayFiltroFecha && (
          <View style={styles.rango}>
            <Text style={[type.label, styles.flex]}>{rango}</Text>
            <Button label="Quitar fechas" variant="ghost" compact onPress={limpiarFechas} />
          </View>
        )}
      </View>

      {isLoading ? (
        <View style={contenido}><Esqueleto /></View>
      ) : error ? (
        <ErrorState que="la lista de pedidos" onRetry={refresh} retrying={isRefreshing} />
      ) : (
        <SectionList
          sections={grupos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <PedidoCard pedido={item} onPress={() => navigation.navigate('PedidoDetail', { id: item.id })} />
          )}
          renderSectionHeader={({ section }) => section.titulo ? (
            <View style={styles.grupo} accessibilityRole="header">
              <Text style={[styles.grupoTexto, section.titulo.startsWith('Sin cerrar') && styles.grupoUrgente]}>{section.titulo}</Text>
              <Text style={[type.meta, type.tabular]}>{section.data.length}</Text>
            </View>
          ) : null}
          ItemSeparatorComponent={Espacio}
          renderSectionFooter={Espacio}
          stickySectionHeadersEnabled
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[contenido, styles.list]}
          refreshControl={<RefreshControl refreshing={jalando} onRefresh={jalar} colors={[colors.primary]} tintColor={colors.primary} />}
          onEndReached={() => { if (hasNextPage && !texto) fetchNextPage(); }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            grupos.length > 0 && buscarMas ? buscarMas
              : isFetchingNextPage ? <ActivityIndicator style={styles.footerLoader} color={colors.primary} /> : null
          }
          ListEmptyComponent={
            texto ? (
              <EmptyState icon="search" title={`Ningún cliente coincide con «${busqueda.trim()}»`} hint={hasNextPage ? undefined : 'Revisa el nombre o cambia el filtro.'} accion={buscarMas} />
            ) : hayFiltroFecha ? (
              <EmptyState icon="calendar" title="No hay entregas en estas fechas" accion={<Button label="Quitar fechas" variant="secondary" onPress={limpiarFechas} />} />
            ) : (
              <EmptyState
                icon="clipboard"
                title={estatusFiltro === 'TODO' ? 'No hay pedidos por hacer' : estatusFiltro ? 'No hay pedidos en este estado' : 'Aún no hay pedidos'}
                hint="Los pedidos que registres aparecerán aquí, ordenados por fecha de entrega."
              />
            )
          }
        />
      )}

      <Fab label="Nuevo pedido" onPress={() => navigation.navigate('PedidoForm', {})} />

      <Hoja visible={showFechas} onClose={() => { setShowFechas(false); setPickerTarget(null); }} titulo="Fecha de entrega">
        <View style={styles.hoja}>
          <View style={styles.fila}>
            <Field label="Desde" style={styles.flex}>
              <CampoBoton icon="calendar" text={fechaDesde ? diaCorto(fechaDesde) : 'Elegir'} accessibilityLabel={`Desde, ${fechaDesde ? diaLargo(fechaDesde) : 'sin elegir'}`} onPress={() => setPickerTarget('desde')} />
            </Field>
            <Field label="Hasta" style={styles.flex}>
              <CampoBoton icon="calendar" text={fechaHasta ? diaCorto(fechaHasta) : 'Elegir'} accessibilityLabel={`Hasta, ${fechaHasta ? diaLargo(fechaHasta) : 'sin elegir'}`} onPress={() => setPickerTarget('hasta')} />
            </Field>
          </View>
          {pickerTarget && (
            <DateTimePicker
              value={(pickerTarget === 'desde' ? fechaDesde : fechaHasta) ?? new Date()}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              themeVariant="light"
              onChange={handlePickerChange}
            />
          )}
          <View style={styles.fila}>
            {hayFiltroFecha && <Button label="Quitar fechas" variant="secondary" onPress={limpiarFechas} style={styles.flex} />}
            <Button label="Ver pedidos" onPress={() => { setShowFechas(false); setPickerTarget(null); }} style={styles.flex} />
          </View>
        </View>
      </Hoja>
    </View>
  );
}

function Espacio() {
  return <View style={styles.espacio} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  centro: { textAlign: 'center' },
  filtros: { paddingHorizontal: space.lg, paddingTop: space.xs, paddingBottom: space.md, gap: space.md },
  fila: { flexDirection: 'row', gap: space.sm },
  fechaBtn: { width: touch.control, height: touch.control, borderColor: colors.input },
  fechaBtnActivo: { backgroundColor: colors.black, borderColor: colors.black },
  rango: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginVertical: -space.xs },
  // ── Lista ──
  list: { flexGrow: 1, paddingBottom: FAB_CLEARANCE },
  grupo: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md, backgroundColor: colors.surfaceMuted, paddingHorizontal: space.lg, paddingVertical: space.sm, marginBottom: space.md },
  grupoTexto: { ...type.label, fontFamily: fonts.sansSemi, flex: 1 },
  grupoUrgente: { color: colors.dangerText },
  espacio: { height: space.md },
  footerLoader: { paddingVertical: space.lg },
  buscarMas: { alignItems: 'center', gap: space.md, paddingVertical: space.lg },
  hoja: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xl },
});
