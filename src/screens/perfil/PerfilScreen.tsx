import React from 'react';
import { View, Text, StyleSheet, Alert, ScrollView, Image } from 'react-native';
import Constants from 'expo-constants';
import { useAuthStore } from '../../store/useAuthStore';
import Section from '../../components/ui/Section';
import Button from '../../components/ui/Button';
import colors from '../../theme/colors';
import { space, type } from '../../theme/tokens';
import { BASE_URL } from '../../api/client';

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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* ── Marca ── */}
      <View style={styles.brand}>
        <Image source={logo} style={styles.logo} resizeMode="contain" />
        <Text style={type.meta}>Panel de administración</Text>
      </View>

      {/* ── Cuenta ── */}
      <Section title="Cuenta">
        {!!user?.displayName && <Text style={styles.nombre}>{user.displayName}</Text>}
        <Text style={type.body}>{user?.email || 'Sin correo'}</Text>
      </Section>

      {/* ── Aplicación: datos útiles para soporte ── */}
      <Section title="Aplicación">
        <InfoRow label="Versión" value={version || 'Desconocida'} />
        {!!sdk && <InfoRow label="Expo SDK" value={sdk} />}
        <InfoRow label="Servidor" value={BASE_URL} />
      </Section>

      <Button label="Cerrar sesión" variant="danger" icon="log-out-outline" onPress={handleLogout} style={styles.logout} />
    </ScrollView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={type.meta}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={1} ellipsizeMode="middle">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, paddingBottom: space.xxl },
  brand: { alignItems: 'center', paddingVertical: space.lg, marginBottom: space.sm },
  logo: { width: 120, height: 120 },
  nombre: { ...type.body, fontWeight: '600', marginBottom: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.lg, paddingVertical: space.xs + 2 },
  rowValue: { ...type.bodySm, flex: 1, textAlign: 'right', color: colors.textPrimary },
  logout: { marginTop: space.sm },
});
