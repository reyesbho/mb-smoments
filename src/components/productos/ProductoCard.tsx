import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import colors from '../../theme/colors';
import { formatMoney, radius, space, type } from '../../theme/tokens';
import type { Producto } from '../../types';
import FotoProducto from '../ui/FotoProducto';

interface ProductoCardProps {
  producto: Producto;
  categoria?: string;
  onPress: () => void;
  onToggleEstatus: (id: string, nuevoEstatus: boolean) => void;
}

export default function ProductoCard({ producto, categoria, onPress, onToggleEstatus }: ProductoCardProps) {
  return (
    <View style={styles.card}>
      <Pressable
        style={({ pressed }) => [styles.principal, pressed && styles.presionado]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={[producto.name, categoria, !producto.estatus && 'no disponible'].filter(Boolean).join(', ')}
      >
        <FotoProducto uri={producto.imagen} size={72} apagada={!producto.estatus} />
        <View style={styles.info}>
          <Text style={type.section} numberOfLines={2}>{producto.name}</Text>
          <Text style={type.meta}>
            {categoria}
            {!producto.estatus && <Text style={styles.noDisponible}>{categoria ? ', ' : ''}no disponible</Text>}
          </Text>
          <View style={styles.precios}>
            {producto.sizes.map((s) => (
              <Text key={s.size} style={[type.meta, type.tabular]}>
                {s.size !== 'Por defecto' && `${s.size} `}
                <Text style={styles.precio}>{formatMoney(s.price)}</Text>
              </Text>
            ))}
          </View>
        </View>
      </Pressable>
      <Interruptor
        value={producto.estatus}
        onValueChange={(val) => onToggleEstatus(producto.id, val)}
        label={`${producto.name} disponible`}
      />
    </View>
  );
}

// Interruptor de disponibilidad con los colores de la marca
export function Interruptor({ value, onValueChange, disabled, label }: { value: boolean; onValueChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: colors.input, true: colors.black }}
      thumbColor={colors.surface}
      ios_backgroundColor={colors.input}
      accessibilityLabel={label}
      style={styles.interruptor}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: space.md,
    paddingRight: space.md,
  },
  principal: { flex: 1, flexDirection: 'row', gap: space.md, padding: space.md },
  presionado: { backgroundColor: colors.surfaceMuted },
  info: { flex: 1 },
  precios: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md, marginTop: space.xs },
  precio: { ...type.label, ...type.tabular },
  noDisponible: { color: colors.dangerText },
  interruptor: { minHeight: 44 },
});
