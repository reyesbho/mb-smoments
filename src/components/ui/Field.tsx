import React, { forwardRef, useState } from 'react';
import {
  Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native';
import Icono, { type NombreIcono } from './Icono';
import colors from '../../theme/colors';
import { fonts, fontSize, radius, space, touch, type } from '../../theme/tokens';

interface FieldProps {
  label: string;
  optional?: boolean;
  hint?: string;
  // Qué falta o cómo corregirlo; reemplaza a la ayuda
  error?: string;
  // Acción alineada a la derecha de la etiqueta (p. ej. "Nueva")
  aside?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

// Etiqueta + control + ayuda. Como en el portal, se marca lo opcional y no lo obligatorio
export function Field({ label, optional = false, hint, error, aside, style, children }: FieldProps) {
  return (
    <View style={[styles.field, style]}>
      <View style={styles.labelRow}>
        <Text style={[type.label, styles.flex]}>
          {label}
          {optional && <Text style={styles.opcional}> (opcional)</Text>}
        </Text>
        {aside}
      </View>
      {children}
      {error ? <MensajeError>{error}</MensajeError> : !!hint && <Text style={type.meta}>{hint}</Text>}
    </View>
  );
}

// El icono acompaña al color: el error no depende solo del rojo
export function MensajeError({ children }: { children: string }) {
  return (
    <View style={styles.error} accessibilityLiveRegion="polite" accessibilityRole="alert">
      <View style={styles.errorIcono}><Icono name="alert-circle" size={14} color={colors.dangerText} /></View>
      <Text style={[type.meta, styles.errorTexto]}>{children}</Text>
    </View>
  );
}

interface InputProps extends TextInputProps {
  invalid?: boolean;
}

// Campo de texto con el estilo único de la app
export const Input = forwardRef<TextInput, InputProps>(function Input(
  { style, multiline, invalid = false, onFocus, onBlur, ...props }, ref,
) {
  const [foco, setFoco] = useState(false);
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.textMuted}
      selectionColor={colors.primaryLight}
      cursorColor={colors.black}
      multiline={multiline}
      onFocus={(e) => { setFoco(true); onFocus?.(e); }}
      onBlur={(e) => { setFoco(false); onBlur?.(e); }}
      style={[styles.input, multiline && styles.multiline, foco && styles.foco, invalid && styles.invalido, style]}
      {...props}
    />
  );
});

// Se ve como un campo pero abre un selector (fecha, hora)
export function CampoBoton({ icon, text, onPress, accessibilityLabel }: { icon: NombreIcono; text: string; onPress: () => void; accessibilityLabel: string }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.campoBoton, pressed && styles.presionado]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Icono name={icon} size={18} color={colors.textSecondary} />
      <Text style={[type.body, styles.flex]}>{text}</Text>
    </Pressable>
  );
}

export const inputBox = {
  backgroundColor: colors.surface,
  borderWidth: 1,
  borderColor: colors.input,
  borderRadius: radius.sm,
  paddingHorizontal: space.md,
  minHeight: touch.control,
} as const;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  field: { gap: 6 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  opcional: { fontFamily: fonts.sans, color: colors.textSecondary },
  error: { flexDirection: 'row', gap: 6 },
  errorIcono: { paddingTop: 3 },
  errorTexto: { flex: 1, color: colors.dangerText },
  input: { ...inputBox, fontFamily: fonts.sans, fontSize: fontSize.md, color: colors.textPrimary },
  multiline: { minHeight: 96, paddingTop: space.md, paddingBottom: space.md, textAlignVertical: 'top' },
  foco: { borderColor: colors.primary, borderWidth: 2, paddingHorizontal: space.md - 1 },
  invalido: { borderColor: colors.dangerText },
  campoBoton: { ...inputBox, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  presionado: { backgroundColor: colors.accent },
});
