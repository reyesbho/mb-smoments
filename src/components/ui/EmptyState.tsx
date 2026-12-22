import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from './Button';
import Icono, { type NombreIcono } from './Icono';
import colors from '../../theme/colors';
import { space, type } from '../../theme/tokens';

interface EmptyStateProps {
  icon: NombreIcono;
  title: string;
  // Qué puede hacer la persona a continuación
  hint?: string;
  accion?: React.ReactNode;
}

export default function EmptyState({ icon, title, hint, accion }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Icono name={icon} size={28} color={colors.primary} />
      <Text style={[type.strong, styles.centro, styles.title]}>{title}</Text>
      {!!hint && <Text style={[type.meta, styles.centro]}>{hint}</Text>}
      {accion && <View style={styles.accion}>{accion}</View>}
    </View>
  );
}

// Falla de carga: nunca se disfraza de lista vacía, y siempre se puede reintentar ahí mismo
export function ErrorState({ que, onRetry, retrying = false }: { que: string; onRetry: () => void; retrying?: boolean }) {
  return (
    <View accessibilityLiveRegion="polite">
      <EmptyState
        icon="cloud-off"
        title={`No se pudo cargar ${que}`}
        hint="Revisa la conexión a internet e inténtalo de nuevo."
        accion={<Button label="Reintentar" variant="secondary" icon="rotate-cw" onPress={onRetry} loading={retrying} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', paddingVertical: space.xxl + space.lg, paddingHorizontal: space.xl, gap: space.xs },
  centro: { textAlign: 'center', maxWidth: 320 },
  title: { marginTop: space.sm },
  accion: { marginTop: space.lg },
});
