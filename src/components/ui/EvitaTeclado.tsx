import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space } from '../../theme/tokens';

const IOS = Platform.OS === 'ios';

// Deja libre el espacio del teclado. Con la app de borde a borde Android ya no encoge la ventana,
// y KeyboardAvoidingView calcula mal porque ahí las posiciones no cuentan la barra de estado.
// Úsalo solo en vistas que llegan hasta el borde inferior de la pantalla y ya respetan su margen seguro.
export default function EvitaTeclado({ style, children }: { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const [alto, setAlto] = useState(0);
  const { bottom } = useSafeAreaInsets();

  useEffect(() => {
    const abrir = Keyboard.addListener(IOS ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setAlto(e.endCoordinates.height));
    const cerrar = Keyboard.addListener(IOS ? 'keyboardWillHide' : 'keyboardDidHide', () => setAlto(0));
    return () => { abrir.remove(); cerrar.remove(); };
  }, []);

  // En iOS el alto incluye el margen inferior; en Android no
  const cubierto = Math.max(0, IOS ? alto - bottom : alto);
  return <View style={[style, cubierto > 0 && { paddingBottom: cubierto + space.md }]}>{children}</View>;
}
