import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '../../theme/colors';
import { contenido, space } from '../../theme/tokens';
import Button from './Button';

interface BarraGuardarProps {
  // Lo que conviene ver al guardar (por ejemplo, el total)
  resumen?: React.ReactNode;
  label: string;
  onPress: () => void;
  loading: boolean;
  disabled?: boolean;
}

// Guardar siempre a la vista, sin tener que llegar al final del formulario
export default function BarraGuardar({ resumen, label, onPress, loading, disabled }: BarraGuardarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.barra, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
      <View style={[contenido, styles.fila]}>
        {resumen && <View style={styles.resumen}>{resumen}</View>}
        <Button label={label} onPress={onPress} loading={loading} disabled={disabled} style={styles.boton} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space.md, paddingHorizontal: space.lg },
  fila: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  resumen: { flexShrink: 1, minWidth: 88 },
  boton: { flex: 1 },
});
