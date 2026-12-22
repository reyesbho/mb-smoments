import React from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useAuthStore } from '../../store/useAuthStore';
import Section from '../../components/ui/Section';
import Button from '../../components/ui/Button';
import colors from '../../theme/colors';
import { contenido, space, type } from '../../theme/tokens';
import { BASE_URL } from '../../api/config';

const logo = require('../../../assets/logo.png');

export default function PerfilScreen() {
  const user   = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  function handleLogout() {
    Alert.alert(
      'Cerrar sesión',
      '¿Quieres cerrar sesión en este dispositivo?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            await logout();
          },
        },
      ]
    );
  }

  const version = Constants.expoConfig?.version ?? '';
  const sdk = Constants.expoConfig?.sdkVersion?.split('.')[0];

  return (
    <ScrollView style={styles.container} contentContainerStyle={[contenido, styles.content]}>
      {/* ── Cuenta ── */}
      <View style={styles.cuenta}>
        <Image source={logo} style={styles.logo} resizeMode="contain" accessible={false} />
        <View style={styles.flex}>
          <Text style={type.title}>{user?.displayName || 'Tu cuenta'}</Text>
          <Text style={type.meta}>{user?.email || 'Sin correo'}</Text>
        </View>
      </View>

      {/* ── Aplicación: datos útiles para soporte ── */}
      <Section title="Aplicación" alRas>
        <InfoRow label="Versión" value={version || 'Desconocida'} />
        {!!sdk && <InfoRow label="Expo SDK" value={sdk} linea />}
        <InfoRow label="Servidor" value={BASE_URL} linea />
      </Section>

      <Button label="Cerrar sesión" variant="secondary" icon="log-out" onPress={handleLogout} />
    </ScrollView>
  );
}

function InfoRow({ label, value, linea = false }: { label: string; value: string; linea?: boolean }) {
  return (
    <View style={[styles.row, linea && styles.linea]} accessible>
      <Text style={type.meta}>{label}</Text>
      <Text style={[type.bodySm, styles.rowValue]} numberOfLines={1} ellipsizeMode="middle">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, paddingTop: space.sm, gap: space.lg },
  cuenta: { flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingBottom: space.sm },
  logo: { width: 72, height: 72 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.lg, paddingHorizontal: space.lg, paddingVertical: space.md },
  linea: { borderTopWidth: 1, borderTopColor: colors.border },
  rowValue: { flex: 1, textAlign: 'right' },
});
