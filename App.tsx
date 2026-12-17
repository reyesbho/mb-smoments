import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  useFonts,
  BricolageGrotesque_500Medium,
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
} from '@expo-google-fonts/bricolage-grotesque';
import { useAuthStore } from './src/store/useAuthStore';
import RootNavigator from './src/navigation/RootNavigator';

const queryClient = new QueryClient();

export default function App() {
  const checkStatus = useAuthStore((state) => state.checkStatus);
  const [fontsLoaded] = useFonts({
    BricolageGrotesque_500Medium,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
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
      <RootNavigator />
    </QueryClientProvider>
  );
}
