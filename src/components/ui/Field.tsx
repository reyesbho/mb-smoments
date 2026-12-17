import React from 'react';
import { View, Text, TextInput, StyleSheet, type TextInputProps } from 'react-native';
import colors from '../../theme/colors';
import { fontSize, radius, space, type } from '../../theme/tokens';

interface FieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  // Acción alineada a la derecha de la etiqueta (p. ej. botón "+")
  aside?: React.ReactNode;
  children: React.ReactNode;
}

// Etiqueta + control; el asterisco marca los obligatorios
export function Field({ label, required = false, hint, aside, children }: FieldProps) {
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={type.label}>
          {label}
          {required && <Text style={styles.required}> *</Text>}
        </Text>
        {aside}
      </View>
      {children}
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

// Campo de texto con el estilo único de la app
export function Input({ style, multiline, ...props }: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.textMuted}
      style={[styles.input, multiline && styles.multiline, style]}
      multiline={multiline}
      {...props}
    />
  );
}

export const inputBox = {
  backgroundColor: colors.surface,
  borderWidth: 1,
  borderColor: colors.border,
  borderRadius: radius.sm,
  paddingHorizontal: space.md,
  minHeight: 48,
} as const;

const styles = StyleSheet.create({
  field: { gap: space.sm, marginBottom: space.lg },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  required: { color: colors.dangerText },
  hint: { ...type.caption },
  input: { ...inputBox, fontSize: fontSize.md, color: colors.textPrimary },
  multiline: { minHeight: 96, paddingTop: space.md, textAlignVertical: 'top' },
});
