import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getPedidos } from '../../api/pedidos';
import RenglonPedido from '../../components/pedidos/RenglonPedido';
import BotonIcono from '../../components/ui/BotonIcono';
import Button from '../../components/ui/Button';
import EmptyState, { ErrorState } from '../../components/ui/EmptyState';
import Esqueleto from '../../components/ui/Esqueleto';
import Section from '../../components/ui/Section';
import colors from '../../theme/colors';
import { contenido, fonts, fontSize, formatMoney, MAX_ESCALA, radius, space, type } from '../../theme/tokens';
import { claveDia, diaLargo, fechaDe, mayuscula, MESES, toApiDate } from '../../utils/fecha';
import { contarEntregas } from '../../utils/pedido';
import type { Pedido } from '../../types';
import type { CalendarioStackParamList } from '../../navigation/TabNavigator';

type Props = NativeStackScreenProps<CalendarioStackParamList, 'Calendario'>;

const SEMANA = ['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'];

// Semanas de lunes a domingo; null rellena los huecos de otros meses
function semanasDelMes(year: number, month: number): (Date | null)[][] {
  const huecos = (new Date(year, month, 1).getDay() + 6) % 7;
  const dias = new Date(year, month + 1, 0).getDate();
  const celdas: (Date | null)[] = [
    ...Array<null>(huecos).fill(null),
    ...Array.from({ length: dias }, (_, i) => new Date(year, month, i + 1)),
  ];
  while (celdas.length % 7) celdas.push(null);
  return Array.from({ length: celdas.length / 7 }, (_, i) => celdas.slice(i * 7, i * 7 + 7));
}

const activos = (pedidos: Pedido[] = []) => pedidos.filter((p) => p.estatus !== 'CANCELED');

export default function CalendarioScreen({ navigation }: Props) {
  const hoy = new Date();
  const [year, setYear] = useState(hoy.getFullYear());
  const [month, setMonth] = useState(hoy.getMonth());
  const [elegido, setElegido] = useState(claveDia(hoy));
  const [porDia, setPorDia] = useState<Record<string, Pedido[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);
  // Mes que ya está en pantalla: al volver de un pedido se actualiza sin borrar lo que se veía
  const mesCargado = useRef('');
  // Si se cambia de mes rápido, solo cuenta la última respuesta
  const peticion = useRef(0);

  const load = useCallback(async () => {
    const mes = `${year}-${month}`;
    const id = ++peticion.current;
    if (mesCargado.current !== mes) {
      setIsLoading(true);
      setPorDia({});
    }
    setError(false);
    try {
      const data = await getPedidos({
        fechaInicio: toApiDate(new Date(year, month, 1)),
        fechaFin: toApiDate(new Date(year, month + 1, 0)),
        pageSize: 200,
      });
      if (id !== peticion.current) return;

      const grupos: Record<string, Pedido[]> = {};
      for (const p of data.pedidos ?? []) {
        (grupos[claveDia(fechaDe(p.fechaEntrega))] ??= []).push(p);
      }
      // Dentro del día, en el orden en que se entregan
      Object.values(grupos).forEach((g) => g.sort((a, b) => fechaDe(a.fechaEntrega).getTime() - fechaDe(b.fechaEntrega).getTime()));
      mesCargado.current = mes;
      setPorDia(grupos);
    } catch {
      if (id !== peticion.current) return;
      mesCargado.current = '';
      setError(true);
    } finally {
      if (id === peticion.current) setIsLoading(false);
    }
  }, [year, month]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  function irA(fecha: Date) {
    setYear(fecha.getFullYear());
    setMonth(fecha.getMonth());
    const esActual = fecha.getFullYear() === hoy.getFullYear() && fecha.getMonth() === hoy.getMonth();
    setElegido(claveDia(esActual ? hoy : new Date(fecha.getFullYear(), fecha.getMonth(), 1)));
  }

  async function jalar() {
    setIsRefreshing(true);
    await load();
    setIsRefreshing(false);
  }

  const semanas = useMemo(() => semanasDelMes(year, month), [year, month]);
  const esMesActual = year === hoy.getFullYear() && month === hoy.getMonth();
  const claveHoy = claveDia(hoy);
  const totalMes = Object.values(porDia).reduce((n, g) => n + activos(g).length, 0);

  const [y, m, d] = elegido.split('-').map(Number);
  const fechaElegida = new Date(y, m - 1, d);
  const pedidosDia = porDia[elegido] ?? [];
  const activosDia = activos(pedidosDia);
  const totalDia = activosDia.reduce((acc, p) => acc + (p.total ?? 0), 0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[contenido, styles.content]}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={jalar} colors={[colors.primary]} tintColor={colors.primary} />}
    >
      {/* ── Mes: el número bajo cada día son sus entregas ── */}
      <Section alRas>
        <View style={styles.barraMes}>
          <BotonIcono icon="chevron-left" label="Mes anterior" onPress={() => irA(new Date(year, month - 1, 1))} />
          <View style={styles.mes}>
            <Text style={type.title} accessibilityRole="header">{mayuscula(MESES[month])} {year}</Text>
            <Text style={[type.meta, type.tabular]}>
              {isLoading ? 'Cargando…' : error ? 'Sin datos' : totalMes === 0 ? 'Sin entregas' : contarEntregas(totalMes)}
            </Text>
          </View>
          <BotonIcono icon="chevron-right" label="Mes siguiente" onPress={() => irA(new Date(year, month + 1, 1))} />
        </View>

        <View style={styles.cuadricula}>
          <View style={styles.semana} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            {SEMANA.map((s) => <Text key={s} style={styles.diaSemana} maxFontSizeMultiplier={MAX_ESCALA}>{s}</Text>)}
          </View>
          {semanas.map((semana, i) => (
            <View key={i} style={styles.semana}>
              {semana.map((fecha, j) => {
                if (!fecha) return <View key={j} style={styles.celda} />;
                const clave = claveDia(fecha);
                const n = activos(porDia[clave]).length;
                const activo = clave === elegido;
                return (
                  <Pressable
                    key={j}
                    onPress={() => setElegido(clave)}
                    style={({ pressed }) => [styles.celda, styles.dia, clave === claveHoy && styles.hoy, pressed && styles.presionado, activo && styles.diaActivo]}
                    accessibilityRole="button"
                    accessibilityLabel={`${clave === claveHoy ? 'Hoy, ' : ''}${diaLargo(fecha)}, ${n === 0 ? 'sin entregas' : contarEntregas(n)}`}
                    accessibilityState={{ selected: activo }}
                  >
                    <Text style={[styles.diaNum, activo && styles.inverso]} maxFontSizeMultiplier={MAX_ESCALA}>{fecha.getDate()}</Text>
                    <Text style={[styles.diaConteo, activo && styles.inverso]} maxFontSizeMultiplier={MAX_ESCALA}>{n > 0 ? n : ' '}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
        {!esMesActual && (
          <Button label={`Volver a ${MESES[hoy.getMonth()]}`} variant="ghost" compact onPress={() => irA(hoy)} style={styles.volver} />
        )}
      </Section>

      {/* ── Entregas del día elegido ── */}
      <Section
        alRas
        title={elegido === claveHoy ? `Hoy, ${diaLargo(fechaElegida).toLowerCase()}` : diaLargo(fechaElegida)}
        detalle={activosDia.length > 0 ? `${contarEntregas(activosDia.length)}, ${formatMoney(totalDia)}` : undefined}
      >
        {isLoading ? (
          <Esqueleto renglones={3} />
        ) : error ? (
          <ErrorState que="el calendario" onRetry={load} />
        ) : pedidosDia.length === 0 ? (
          <EmptyState icon="calendar" title="Sin entregas este día" hint="Toca un día con número para ver qué se entrega." />
        ) : (
          pedidosDia.map((pedido, i) => (
            <View key={pedido.id} style={i > 0 && styles.linea}>
              <RenglonPedido pedido={pedido} onPress={() => navigation.navigate('PedidoDetail', { id: pedido.id })} />
            </View>
          ))
        )}
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, paddingTop: space.xs, gap: space.lg },
  linea: { borderTopWidth: 1, borderTopColor: colors.border },
  // ── Mes ──
  barraMes: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space.sm },
  mes: { flex: 1, alignItems: 'center' },
  cuadricula: { paddingHorizontal: space.sm, paddingBottom: space.sm },
  semana: { flexDirection: 'row' },
  diaSemana: { flex: 1, textAlign: 'center', paddingVertical: space.xs, fontFamily: fonts.sans, fontSize: fontSize.xs, color: colors.textSecondary },
  celda: { flex: 1, minHeight: 48, margin: 1 },
  dia: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  hoy: { backgroundColor: colors.accent },
  presionado: { backgroundColor: colors.surfaceMuted },
  diaActivo: { backgroundColor: colors.black },
  diaNum: { fontFamily: fonts.sansMedium, fontSize: fontSize.md, lineHeight: 20, color: colors.textPrimary, ...type.tabular },
  diaConteo: { fontFamily: fonts.sansSemi, fontSize: fontSize.xs, lineHeight: 16, color: colors.primary, ...type.tabular },
  inverso: { color: colors.textOnPrimary },
  volver: { marginHorizontal: space.sm, marginBottom: space.sm },
});
