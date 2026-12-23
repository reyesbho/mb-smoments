import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// Respeta «Quitar animaciones» del sistema
export function useMenosMovimiento() {
  const [activo, setActivo] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setActivo).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setActivo);
    return () => sub.remove();
  }, []);
  return activo;
}
