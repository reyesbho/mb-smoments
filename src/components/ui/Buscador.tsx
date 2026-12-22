import React from 'react';
import { StyleSheet, View } from 'react-native';
import BotonIcono from './BotonIcono';
import { Input } from './Field';
import Icono from './Icono';
import colors from '../../theme/colors';
import { space, touch } from '../../theme/tokens';

interface BuscadorProps {
  value: string;
  onChange: (texto: string) => void;
  placeholder: string;
}

export default function Buscador({ value, onChange, placeholder }: BuscadorProps) {
  return (
    <View style={styles.caja}>
      <Input
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        style={styles.input}
      />
      <View style={styles.lupa} pointerEvents="none"><Icono name="search" size={18} color={colors.textSecondary} /></View>
      {!!value && <BotonIcono icon="x" label="Borrar búsqueda" onPress={() => onChange('')} color={colors.textSecondary} style={styles.borrar} />}
    </View>
  );
}

const styles = StyleSheet.create({
  caja: { flex: 1, justifyContent: 'center' },
  input: { paddingLeft: space.xxl + space.sm, paddingRight: touch.min },
  lupa: { position: 'absolute', left: space.md },
  borrar: { position: 'absolute', right: 2 },
});
