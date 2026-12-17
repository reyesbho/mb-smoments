import React, { useState } from 'react';
import {
  View, Text, StyleSheet, KeyboardAvoidingView,
  Platform, ScrollView, Alert, Image,
} from 'react-native';
import Button from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Field';
import { useAuthStore } from '../../store/useAuthStore';
import colors from '../../theme/colors';
import { radius, space, type } from '../../theme/tokens';

const logo = require('../../../assets/logo.png');

export default function LoginScreen() {
  const login = useAuthStore((state) => state.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Campos requeridos', 'Ingresa tu email y contraseña.');
      return;
    }
    setIsLoading(true);
    try {
      const ok = await login(email.trim(), password);
      if (!ok) Alert.alert('Error', 'Credenciales incorrectas. Verifica e intenta de nuevo.');
    } catch {
      Alert.alert('Error', 'Credenciales incorrectas. Verifica e intenta de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          <Image source={logo} style={styles.logo} resizeMode="contain" />
          <Text style={type.meta}>Panel de administración</Text>
        </View>

        <View style={styles.card}>
          <Text style={[type.title, styles.title]}>Inicia sesión</Text>
          <Field label="Correo electrónico">
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="correo@ejemplo.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />
          </Field>
          <Field label="Contraseña">
            <Input
              value={password}
              onChangeText={setPassword}
              placeholder="Tu contraseña"
              secureTextEntry
              autoComplete="password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={handleLogin}
            />
          </Field>

          <Button label="Entrar" onPress={handleLogin} loading={isLoading} style={styles.button} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { flexGrow: 1, justifyContent: 'center', padding: space.xl },
  brand: { alignItems: 'center', marginBottom: space.xl },
  logo: { width: 180, height: 180 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: space.xl,
  },
  title: { marginBottom: space.lg },
  button: { marginTop: space.sm },
});