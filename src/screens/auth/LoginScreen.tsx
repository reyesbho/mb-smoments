import React, { useRef, useState } from 'react';
import { Keyboard, Image, ScrollView, StyleSheet, Text, View, type TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BotonIcono from '../../components/ui/BotonIcono';
import Button from '../../components/ui/Button';
import EvitaTeclado from '../../components/ui/EvitaTeclado';
import { Field, Input, MensajeError } from '../../components/ui/Field';
import { useAuthStore } from '../../store/useAuthStore';
import colors from '../../theme/colors';
import { radius, space, touch, type } from '../../theme/tokens';

const logo = require('../../../assets/logo.png');

export default function LoginScreen() {
  const login = useAuthStore((state) => state.login);
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [faltan, setFaltan] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<TextInput>(null);

  const handleLogin = async () => {
    setError(null);
    Keyboard.dismiss(); // que el resultado y el botón queden a la vista
    const incompleto = !email.trim() || !password.trim();
    setFaltan(incompleto);
    if (incompleto) return;

    setIsLoading(true);
    // El login no distingue entre credenciales y conexión, así que el mensaje cubre las dos
    const mensaje = 'No pudimos iniciar sesión. Revisa tu correo, tu contraseña y tu conexión.';
    try {
      const ok = await login(email.trim(), password);
      if (!ok) setError(mensaje);
    } catch {
      setError(mensaje);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <EvitaTeclado style={styles.flex}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.contenido}>
          <Image source={logo} style={styles.logo} resizeMode="contain" accessibilityLabel="Dulces Momentos Pastelería" />
          <View style={styles.titulo}>
            <Text style={type.heading} accessibilityRole="header">Entra a tu cuenta</Text>
            <Text style={[type.body, styles.sub]}>Usa la cuenta que te dio el administrador.</Text>
          </View>

          <Field label="Correo" error={faltan && !email.trim() ? 'Escribe tu correo.' : undefined}>
            <Input
              value={email}
              onChangeText={setEmail}
              invalid={(faltan && !email.trim()) || !!error}
              accessibilityLabel="Correo"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
          </Field>
          <Field label="Contraseña" error={faltan && !password.trim() ? 'Escribe tu contraseña.' : undefined}>
            <View style={styles.password}>
              <Input
                ref={passwordRef}
                value={password}
                onChangeText={setPassword}
                invalid={(faltan && !password.trim()) || !!error}
                accessibilityLabel="Contraseña"
                secureTextEntry={!verPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={handleLogin}
                style={styles.passwordInput}
              />
              <BotonIcono
                icon={verPassword ? 'eye-off' : 'eye'}
                label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                onPress={() => setVerPassword((v) => !v)}
                color={colors.textSecondary}
                style={styles.ojo}
              />
            </View>
          </Field>

          {error && <View style={styles.error}><MensajeError>{error}</MensajeError></View>}
          <Button label="Entrar" onPress={handleLogin} loading={isLoading} />
        </View>
      </ScrollView>
    </EvitaTeclado>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: space.xl },
  contenido: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: space.lg + space.xs },
  logo: { width: 112, height: 112, marginLeft: -space.sm },
  titulo: { gap: space.xs, marginBottom: space.sm },
  sub: { color: colors.textSecondary },
  password: { justifyContent: 'center' },
  passwordInput: { paddingRight: touch.control },
  ojo: { position: 'absolute', right: 2 },
  error: { backgroundColor: colors.dangerBg, borderRadius: radius.md, padding: space.md },
});
