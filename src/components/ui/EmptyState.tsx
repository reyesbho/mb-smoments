import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '../../theme/colors';
import { space, type } from '../../theme/tokens';

interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  // Qué puede hacer la persona a continuación
  hint?: string;
  tone?: 'neutral' | 'error';
}

export default function EmptyState({ icon, title, hint, tone = 'neutral' }: EmptyStateProps) {
  const color = tone === 'error' ? colors.dangerText : colors.textMuted;
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={40} color={color} />
      <Text style={[type.section, styles.title]}>{title}</Text>
      {hint && <Text style={[type.meta, styles.hint]}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: space.xxl * 2, paddingHorizontal: space.xl, gap: space.sm },
  title: { textAlign: 'center', marginTop: space.sm },
  hint: { textAlign: 'center' },
});
