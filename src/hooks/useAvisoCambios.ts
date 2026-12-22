import { useRef } from 'react';
import { Alert } from 'react-native';
import { UNSTABLE_usePreventRemove as usePreventRemove, useNavigation } from '@react-navigation/native';

// Evita perder un formulario a medias: pregunta antes de salir, igual que el portal.
// permitirSalida() se llama justo después de guardar, para que el regreso no pregunte.
export function useAvisoCambios(hayCambios: boolean) {
  const navigation = useNavigation();
  const salidaPermitida = useRef(false);

  usePreventRemove(hayCambios, ({ data }) => {
    if (salidaPermitida.current) {
      navigation.dispatch(data.action);
      return;
    }
    Alert.alert('¿Salir sin guardar?', 'Los cambios de esta pantalla se van a perder.', [
      { text: 'Seguir editando', style: 'cancel' },
      { text: 'Salir sin guardar', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  return { permitirSalida: () => { salidaPermitida.current = true; } };
}
