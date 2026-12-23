import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type DimensionValue } from 'react-native';
import { useMenosMovimiento } from '../../hooks/useMenosMovimiento';
import colors from '../../theme/colors';
import { radius, space } from '../../theme/tokens';

function Barra({ ancho, alto = 14 }: { ancho: DimensionValue; alto?: number }) {
  return <View style={[styles.barra, { width: ancho, height: alto }]} />;
}

// Silueta de la lista mientras carga: anticipa la forma y evita que la pantalla salte
export default function Esqueleto({ renglones = 5, foto = false }: { renglones?: number; foto?: boolean }) {
  const quieto = useMenosMovimiento();
  const opacidad = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (quieto) return;
    const ciclo = Animated.loop(Animated.sequence([
      Animated.timing(opacidad, { toValue: 0.5, duration: 800, useNativeDriver: true }),
      Animated.timing(opacidad, { toValue: 1, duration: 800, useNativeDriver: true }),
    ]));
    ciclo.start();
    return () => ciclo.stop();
  }, [quieto, opacidad]);

  return (
    <Animated.View style={{ opacity: opacidad }} accessible accessibilityRole="progressbar" accessibilityLabel="Cargando">
      {Array.from({ length: renglones }, (_, i) => (
        <View key={i} style={[styles.renglon, i > 0 && styles.linea]}>
          {foto ? <View style={styles.foto} /> : <Barra ancho={48} alto={18} />}
          <View style={styles.textos}>
            <Barra ancho="62%" alto={16} />
            <Barra ancho="84%" />
            <Barra ancho="46%" />
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  renglon: { flexDirection: 'row', gap: space.lg, padding: space.lg },
  linea: { borderTopWidth: 1, borderTopColor: colors.border },
  textos: { flex: 1, gap: space.sm },
  barra: { backgroundColor: colors.neutralBg, borderRadius: radius.sm / 2 },
  foto: { width: 72, height: 72, borderRadius: radius.md, backgroundColor: colors.neutralBg },
});
