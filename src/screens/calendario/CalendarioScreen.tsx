import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, FlatList,
  ActivityIndicator, StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getPedidos } from '../../api/pedidos';
import { tsToDate } from '../../types';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import colors from '../../theme/colors';
import { fonts, fontSize, formatMoney, radius, space, type } from '../../theme/tokens';
import type { Pedido } from '../../types';
import type { CalendarioStackParamList } from '../../navigation/TabNavigator';

type Props = NativeStackScreenProps<CalendarioStackParamList, 'Calendario'>;

// ─── Constantes ───────────────────────────────────────────────────────────────
const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

// ─── Tipos internos ───────────────────────────────────────────────────────────
interface DayGroup {
  dateKey: string;   // YYYY-MM-DD para ordenar
  date: Date;
  pedidos: Pedido[];
  expanded: boolean;
}

// ─── Helpers de fecha ─────────────────────────────────────────────────────────
function toApiDate(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${d}-${m}-${date.getFullYear()}`;
}

function toDayKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

function parseDayKey(key: string): Date {
  // crea la fecha en zona local para evitar off-by-one de UTC
  const [y, mo, d] = key.split('-').map(Number);
  return new Date(y, mo - 1, d);
}

// ─── Componente ───────────────────────────────────────────────────────────────
export default function CalendarioScreen({ navigation }: Props) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [groups, setGroups] = useState<DayGroup[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);
      const data = await getPedidos({
        fechaInicio: toApiDate(firstDay),
        fechaFin: toApiDate(lastDay),
        pageSize: 200,
      });
      const pedidos = data.pedidos ?? [];

      // Agrupar por día de fechaEntrega
      const map = new Map<string, Pedido[]>();
      for (const p of pedidos) {
        const key = toDayKey(tsToDate(p.fechaEntrega));
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(p);
      }

      const sorted: DayGroup[] = Array.from(map.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, peds]) => ({
          dateKey: key,
          date: parseDayKey(key),
          // Dentro del día, en el orden en que se entregan
          pedidos: peds.sort((a, b) => tsToDate(a.fechaEntrega).getTime() - tsToDate(b.fechaEntrega).getTime()),
          expanded: true,
        }));

      setGroups(sorted);
    } catch {
      setError('No se pudieron cargar los pedidos del mes.');
    } finally {
      setIsLoading(false);
    }
  }, [year, month]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  function toggleDay(key: string) {
    setGroups(prev =>
      prev.map(g => g.dateKey === key ? { ...g, expanded: !g.expanded } : g)
    );
  }

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
  }

  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
  }

  const totalPedidos = groups.reduce((s, g) => s + g.pedidos.length, 0);
  const esMesActual = year === now.getFullYear() && month === now.getMonth();

  function irAHoy() {
    setYear(now.getFullYear());
    setMonth(now.getMonth());
  }

  return (
    <View style={styles.container}>
      {/* ── Selector de mes ── */}
      <View style={styles.monthBar}>
        <TouchableOpacity onPress={prevMonth} hitSlop={8} style={styles.arrowBtn} accessibilityLabel="Mes anterior">
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.monthCenter}>
          <Text style={type.title}>{MESES[month]} {year}</Text>
          {!isLoading && !error && (
            <Text style={type.meta}>
              {totalPedidos === 0
                ? 'Sin pedidos'
                : `${totalPedidos} ${totalPedidos === 1 ? 'pedido' : 'pedidos'} en ${groups.length} ${groups.length === 1 ? 'día' : 'días'}`}
            </Text>
          )}
        </View>
        <TouchableOpacity onPress={nextMonth} hitSlop={8} style={styles.arrowBtn} accessibilityLabel="Mes siguiente">
          <Ionicons name="chevron-forward" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
      {!esMesActual && (
        <TouchableOpacity onPress={irAHoy} style={styles.hoyBtn} accessibilityRole="button">
          <Text style={styles.hoyText}>Volver a {MESES[now.getMonth()].toLowerCase()}</Text>
        </TouchableOpacity>
      )}

      {/* ── Contenido ── */}
      {isLoading ? (
        <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />
      ) : error ? (
        <EmptyState icon="cloud-offline-outline" tone="error" title={error} hint="Revisa tu conexión e intenta de nuevo." />
      ) : groups.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title={`Sin pedidos en ${MESES[month].toLowerCase()}`}
          hint="Los pedidos aparecen aquí según su fecha de entrega."
        />
      ) : (
        <FlatList
          data={groups}
          keyExtractor={g => g.dateKey}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: group }) => (
            <DaySection
              group={group}
              onToggle={() => toggleDay(group.dateKey)}
              onPedidoPress={id => navigation.navigate('PedidoDetail', { id })}
            />
          )}
        />
      )}
    </View>
  );
}

// ─── DaySection ───────────────────────────────────────────────────────────────
interface DaySectionProps {
  group: DayGroup;
  onToggle: () => void;
  onPedidoPress: (id: string) => void;
}

function DaySection({ group, onToggle, onPedidoPress }: DaySectionProps) {
  const hoy = toDayKey(new Date()) === group.dateKey;
  const diaNombre = group.date.toLocaleDateString('es-MX', { weekday: 'long' });

  return (
    <View style={styles.day}>
      {/* Cabecera del día: toca para plegar */}
      <TouchableOpacity
        style={styles.dayHeader}
        onPress={onToggle}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityState={{ expanded: group.expanded }}
      >
        <Text style={[styles.dayNum, hoy && styles.dayHoy]}>{group.date.getDate()}</Text>
        <View style={styles.flex}>
          <Text style={[styles.dayName, hoy && styles.dayHoy]}>{hoy ? 'Hoy' : diaNombre}</Text>
          <Text style={type.caption}>
            {group.pedidos.length} {group.pedidos.length === 1 ? 'pedido' : 'pedidos'}
          </Text>
        </View>
        <Ionicons
          name={group.expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.textMuted}
        />
      </TouchableOpacity>

      {/* Pedidos del día */}
      {group.expanded && (
        <View style={styles.dayCard}>
          {group.pedidos.map((pedido, i) => (
            <TouchableOpacity
              key={pedido.id}
              style={[styles.pedidoRow, i > 0 && styles.pedidoDivider, pedido.estatus === 'CANCELED' && styles.cancelado]}
              onPress={() => onPedidoPress(pedido.id)}
              activeOpacity={0.7}
            >
              <Text style={styles.hora}>
                {tsToDate(pedido.fechaEntrega).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}
              </Text>
              <View style={styles.flex}>
                <Text style={styles.cliente} numberOfLines={1}>{pedido.cliente}</Text>
                <Text style={type.caption} numberOfLines={1}>{pedido.lugarEntrega}</Text>
              </View>
              <View style={styles.pedidoRight}>
                <Text style={type.money}>{formatMoney(pedido.total)}</Text>
                <Badge type="estatus" value={pedido.estatus} />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

// ─── Estilos ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  // ── Mes ──
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.sm,
    paddingVertical: space.md,
  },
  arrowBtn: { padding: space.md },
  monthCenter: { alignItems: 'center', gap: 2 },
  hoyBtn: { alignSelf: 'center', paddingHorizontal: space.md, paddingBottom: space.sm },
  hoyText: { fontSize: fontSize.sm, fontWeight: '600', color: colors.primary },
  // ── Estados ──
  loader: { flex: 1 },
  // ── Lista ──
  list: { paddingHorizontal: space.lg, paddingBottom: space.xxl },
  day: { marginBottom: space.md },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  dayNum: {
    fontFamily: fonts.displayBold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    minWidth: 40,
    textAlign: 'center',
  },
  dayName: { fontSize: fontSize.md, fontWeight: '600', color: colors.textPrimary, textTransform: 'capitalize' },
  dayHoy: { color: colors.primary },
  dayCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  // ── Fila de pedido ──
  pedidoRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  pedidoDivider: { borderTopWidth: 1, borderTopColor: colors.borderLight },
  cancelado: { opacity: 0.55 },
  hora: { width: 72, fontSize: fontSize.sm, fontWeight: '600', color: colors.textSecondary },
  cliente: { fontSize: fontSize.md, fontWeight: '600', color: colors.textPrimary },
  pedidoRight: { alignItems: 'flex-end', gap: space.xs },
});