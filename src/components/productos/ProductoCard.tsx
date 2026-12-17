import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '../../theme/colors';
import { fonts, fontSize, formatMoney, radius, space, type } from '../../theme/tokens';
import type { Producto } from '../../types';

interface ProductoCardProps {
  producto: Producto;
  onPress: () => void;
  onToggleEstatus: (id: string, nuevoEstatus: boolean) => void;
}

export default function ProductoCard({ producto, onPress, onToggleEstatus }: ProductoCardProps) {
  const precios = producto.sizes.map((s) => s.price).filter((p) => p > 0);
  const minPrecio = precios.length ? Math.min(...precios) : 0;
  const maxPrecio = precios.length ? Math.max(...precios) : 0;
  const precioStr = minPrecio === maxPrecio ? formatMoney(minPrecio) : `Desde ${formatMoney(minPrecio)}`;
  const tamanos = producto.sizes.length;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7} accessibilityRole="button">
      {/* El switch es el único indicador de estado: inactivo se ve atenuado */}
      <View style={[styles.row, !producto.estatus && styles.inactivo]}>
        {producto.imagen ? (
          <Image source={{ uri: producto.imagen }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Ionicons name="image-outline" size={24} color={colors.textMuted} />
          </View>
        )}

        <View style={styles.info}>
          <Text style={styles.nombre} numberOfLines={1}>{producto.name}</Text>
          {!!producto.descripcion && (
            <Text style={type.meta} numberOfLines={1}>{producto.descripcion}</Text>
          )}
          <Text style={styles.precio}>
            {precioStr}
            {tamanos > 1 && <Text style={type.caption}>{`  ·  ${tamanos} tamaños`}</Text>}
          </Text>
        </View>
      </View>

      <Switch
        value={producto.estatus}
        onValueChange={(val) => onToggleEstatus(producto.id, val)}
        trackColor={{ false: colors.neutralBorder, true: colors.successBorder }}
        thumbColor={producto.estatus ? colors.successText : colors.surface}
        accessibilityLabel={producto.estatus ? 'Producto activo' : 'Producto inactivo'}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: space.md,
    marginBottom: space.sm,
  },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
  inactivo: { opacity: 0.5 },
  image: { width: 64, height: 64, borderRadius: radius.sm, backgroundColor: colors.background },
  imagePlaceholder: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 2 },
  nombre: { fontFamily: fonts.display, fontSize: fontSize.md + 1, color: colors.textPrimary },
  precio: { ...type.money, marginTop: space.xs },
});
