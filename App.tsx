import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
// Cada peso se importa por separado: el índice del paquete metería los 18 archivos en la app
import { useFonts } from 'expo-font';
import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque/600SemiBold';
import { HankenGrotesk_400Regular } from '@expo-google-fonts/hanken-grotesk/400Regular';
import { HankenGrotesk_500Medium } from '@expo-google-fonts/hanken-grotesk/500Medium';
import { HankenGrotesk_600SemiBold } from '@expo-google-fonts/hanken-grotesk/600SemiBold';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Aviso from './src/components/ui/Aviso';
import { useAuthStore } from './src/store/useAuthStore';
import RootNavigator from './src/navigation/RootNavigator';

const queryClient = new QueryClient();

export default function App() {
  const checkStatus = useAuthStore((state) => state.checkStatus);
  const [fontsLoaded] = useFonts({
    BricolageGrotesque_600SemiBold,
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_600SemiBold,
  });

  useEffect(() => {
    checkStatus();
  }, []);

  // Sin fuentes los títulos saltarían de tipografía al cargar; el splash cubre esta espera
  if (!fontsLoaded) return null;

  return (
    <QueryClientProvider client={queryClient}>
      {/* Headers blancos en toda la app: íconos oscuros en la barra de estado */}
      <StatusBar style="dark" />
      <SafeAreaProvider>
        <RootNavigator />
        <Aviso />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
