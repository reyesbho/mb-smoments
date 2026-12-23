import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Modal, Pressable, StyleSheet, Text, View, type TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMenosMovimiento } from '../../hooks/useMenosMovimiento';
import colors from '../../theme/colors';
import { radius, space, type } from '../../theme/tokens';
import BotonIcono from './BotonIcono';
import EvitaTeclado from './EvitaTeclado';

interface HojaProps {
  visible: boolean;
  onClose: () => void;
  titulo: string;
  detalle?: string;
  // Casi toda la pantalla, para listas largas
  alta?: boolean;
  // Campo que recibe el foco al abrir: autoFocus dentro de un Modal no abre el teclado en Android
  foco?: React.RefObject<TextInput | null>;
  children: React.ReactNode;
}

// Hoja inferior: el equivalente móvil de los diálogos del portal, al alcance del pulgar.
// Se cierra con la X, tocando fuera o con el botón atrás.
export default function Hoja({ visible, onClose, titulo, detalle, alta = false, foco, children }: HojaProps) {
  const insets = useSafeAreaInsets();
  const quieto = useMenosMovimiento();
  const [montada, setMontada] = useState(visible);
  const avance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) setMontada(true);
    Animated.timing(avance, {
      toValue: visible ? 1 : 0,
      duration: quieto ? 0 : visible ? 240 : 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => { if (finished && !visible) setMontada(false); });
  }, [visible, quieto, avance]);

  if (!montada && !visible) return null;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose} onShow={() => setTimeout(() => foco?.current?.focus(), 80)}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.fondo, { opacity: avance }]} />
      <EvitaTeclado style={styles.marco}>
        <Pressable style={styles.fuera} onPress={onClose} accessible={false} importantForAccessibility="no" />
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.hoja,
            alta && styles.alta,
            { paddingBottom: Math.max(insets.bottom, space.lg) },
            { transform: [{ translateY: avance.interpolate({ inputRange: [0, 1], outputRange: [Dimensions.get('window').height * 0.6, 0] }) }] },
          ]}
        >
          <View style={styles.encabezado}>
            <View style={styles.flex}>
              <Text style={type.title} accessibilityRole="header">{titulo}</Text>
              {!!detalle && <Text style={[type.meta, type.tabular]}>{detalle}</Text>}
            </View>
            <BotonIcono icon="x" label="Cerrar" onPress={onClose} />
          </View>
          {children}
        </Animated.View>
      </EvitaTeclado>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fondo: { backgroundColor: colors.overlay },
  marco: { flex: 1, justifyContent: 'flex-end' },
  fuera: { flex: 1, minHeight: space.xxl * 2 },
  hoja: {
    flexShrink: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg + space.xs,
    borderTopRightRadius: radius.lg + space.xs,
  },
  alta: { flexGrow: 1000, flexBasis: 0 },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    paddingTop: space.md,
    paddingBottom: space.sm,
  },
});
