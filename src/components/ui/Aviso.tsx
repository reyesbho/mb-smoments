import React, { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import colors from '../../theme/colors';
import { radius, space, type } from '../../theme/tokens';
import Icono from './Icono';

type Tono = 'ok' | 'error';

const useAviso = create<{ aviso: { texto: string; tono: Tono; id: number } | null }>()(() => ({ aviso: null }));

// Confirma en pantalla lo que se acaba de guardar, sin pedir otro toque
export const avisar = (texto: string, tono: Tono = 'ok') => useAviso.setState({ aviso: { texto, tono, id: Date.now() } });

export default function Aviso() {
  const aviso = useAviso((s) => s.aviso);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!aviso) return;
    // En Android lo lee accessibilityLiveRegion
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(aviso.texto);
    const t = setTimeout(() => useAviso.setState({ aviso: null }), aviso.tono === 'error' ? 5000 : 3000);
    return () => clearTimeout(t);
  }, [aviso]);

  return (
    <View style={[styles.marco, { top: insets.top + space.sm }]} pointerEvents="none" accessibilityLiveRegion="polite">
      {aviso && (
        <View style={styles.aviso}>
          <Icono name={aviso.tono === 'ok' ? 'check' : 'alert-circle'} size={18} color={aviso.tono === 'ok' ? colors.successText : colors.dangerText} />
          <Text style={[type.label, styles.texto]}>{aviso.texto}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  marco: { position: 'absolute', left: space.lg, right: space.lg, alignItems: 'center' },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    maxWidth: 480,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    elevation: 3,
    shadowColor: colors.textPrimary,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  texto: { flexShrink: 1 },
});
