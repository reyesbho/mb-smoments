import React from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import colors from '../../theme/colors';
import { radius } from '../../theme/tokens';
import Icono from './Icono';

interface FotoProductoProps {
  uri?: string | null;
  size?: number;
  // Producto no disponible
  apagada?: boolean;
  style?: StyleProp<ViewStyle>;
}

// Foto de producto con respaldo: muchos productos todavía no tienen imagen
export default function FotoProducto({ uri, size, apagada = false, style }: FotoProductoProps) {
  return (
    <View style={[styles.caja, !!size && { width: size, height: size }, style]}>
      {uri
        ? <Image source={{ uri }} style={[StyleSheet.absoluteFill, apagada && styles.apagada]} resizeMode="cover" accessible={false} />
        : <Icono name="pastel" size={size ? Math.max(18, size / 3) : 40} color={colors.input} />}
    </View>
  );
}

const styles = StyleSheet.create({
  caja: { borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  apagada: { opacity: 0.45 },
});
