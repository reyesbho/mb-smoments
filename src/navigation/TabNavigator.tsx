import React from 'react';
import { Text } from 'react-native';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Icono, { type NombreIcono } from '../components/ui/Icono';
import colors from '../theme/colors';
import { fonts, fontSize, MAX_ESCALA } from '../theme/tokens';

// ─── Screens: Pedidos ─────────────────────────────────────────────────────────
import PedidosListScreen from '../screens/pedidos/PedidosListScreen';
import PedidoDetailScreen from '../screens/pedidos/PedidoDetailScreen';
import PedidoFormScreen from '../screens/pedidos/PedidoFormScreen';

// ─── Screens: Productos ───────────────────────────────────────────────────────
import ProductosListScreen from '../screens/productos/ProductosListScreen';
import ProductoDetailScreen from '../screens/productos/ProductoDetailScreen';
import ProductoFormScreen from '../screens/productos/ProductoFormScreen';

// ─── Screens: Calendario / Perfil ─────────────────────────────────────────────
import CalendarioScreen from '../screens/calendario/CalendarioScreen';
import PerfilScreen from '../screens/perfil/PerfilScreen';

// ─── Tipos de parámetros ──────────────────────────────────────────────────────
export type PedidosStackParamList = {
  PedidosList: undefined;
  PedidoDetail: { id: string };
  PedidoForm: { id?: string };
};

export type ProductosStackParamList = {
  ProductosList: undefined;
  ProductoDetail: { id: string };
  ProductoForm: { id?: string };
};

// Calendario reutiliza PedidoDetail y PedidoForm para mostrar detalles completos
export type CalendarioStackParamList = {
  Calendario: undefined;
  PedidoDetail: { id: string };
  PedidoForm: { id?: string };
};

export type PerfilStackParamList = {
  Perfil: undefined;
};

// ─── Stacks ───────────────────────────────────────────────────────────────────
const PedidosStack = createNativeStackNavigator<PedidosStackParamList>();
const ProductosStack = createNativeStackNavigator<ProductosStackParamList>();
const CalendarioStack = createNativeStackNavigator<CalendarioStackParamList>();
const PerfilStack = createNativeStackNavigator<PerfilStackParamList>();

// Header blanco sin línea: título y contenido comparten el mismo lienzo, como en el portal
const headerStyle = {
  headerStyle: { backgroundColor: colors.surface },
  headerTintColor: colors.textPrimary,
  headerTitleStyle: { fontFamily: fonts.display, fontSize: fontSize.lg },
  headerShadowVisible: false,
  headerBackTitleVisible: false,
  contentStyle: { backgroundColor: colors.background },
} as const;

// Las pantallas raíz llevan el título más grande: dicen en qué parte de la app estás
const raiz = { headerTitleStyle: { fontFamily: fonts.display, fontSize: fontSize.xl } } as const;

function PedidosNavigator() {
  return (
    <PedidosStack.Navigator screenOptions={headerStyle}>
      <PedidosStack.Screen name="PedidosList" component={PedidosListScreen} options={{ title: 'Pedidos', ...raiz }} />
      <PedidosStack.Screen name="PedidoDetail" component={PedidoDetailScreen} options={{ title: 'Pedido' }} />
      <PedidosStack.Screen name="PedidoForm" component={PedidoFormScreen} options={({ route }) => ({ title: route.params?.id ? 'Editar pedido' : 'Nuevo pedido' })} />
    </PedidosStack.Navigator>
  );
}

function ProductosNavigator() {
  return (
    <ProductosStack.Navigator screenOptions={headerStyle}>
      <ProductosStack.Screen name="ProductosList" component={ProductosListScreen} options={{ title: 'Productos', ...raiz }} />
      <ProductosStack.Screen name="ProductoDetail" component={ProductoDetailScreen} options={{ title: 'Producto' }} />
      <ProductosStack.Screen name="ProductoForm" component={ProductoFormScreen} options={({ route }) => ({ title: route.params?.id ? 'Editar producto' : 'Nuevo producto' })} />
    </ProductosStack.Navigator>
  );
}

function CalendarioNavigator() {
  return (
    <CalendarioStack.Navigator screenOptions={headerStyle}>
      <CalendarioStack.Screen
        name="Calendario"
        component={CalendarioScreen}
        options={{ title: 'Calendario', ...raiz }}
      />
      {/* Reutilizamos las pantallas de pedido dentro del stack del calendario */}
      <CalendarioStack.Screen
        name="PedidoDetail"
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        component={PedidoDetailScreen as any}
        options={{ title: 'Pedido' }}
      />
      <CalendarioStack.Screen
        name="PedidoForm"
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        component={PedidoFormScreen as any}
        options={({ route }) => ({ title: route.params?.id ? 'Editar pedido' : 'Nuevo pedido' })}
      />
    </CalendarioStack.Navigator>
  );
}

function PerfilNavigator() {
  return (
    <PerfilStack.Navigator screenOptions={headerStyle}>
      <PerfilStack.Screen name="Perfil" component={PerfilScreen} options={{ title: 'Perfil', ...raiz }} />
    </PerfilStack.Navigator>
  );
}

// ─── Tab ──────────────────────────────────────────────────────────────────────
const Tab = createBottomTabNavigator();

const TABS: Record<string, { label: string; icon: NombreIcono }> = {
  PedidosTab: { label: 'Pedidos', icon: 'clipboard' },
  ProductosTab: { label: 'Productos', icon: 'pastel' },
  CalendarioTab: { label: 'Calendario', icon: 'calendar' },
  PerfilTab: { label: 'Perfil', icon: 'user' },
};

// En un formulario la barra de guardar ocupa el lugar de las pestañas
const FORMULARIOS = ['PedidoForm', 'ProductoForm'];

export default function TabNavigator() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        // En tableta la posición automática encima el icono con el texto
        tabBarLabelPosition: 'below-icon',
        tabBarHideOnKeyboard: true,
        tabBarStyle: FORMULARIOS.includes(getFocusedRouteNameFromRoute(route) ?? '')
          ? { display: 'none' }
          : { height: 60 + insets.bottom, paddingTop: 6, backgroundColor: colors.surface, borderTopColor: colors.border, elevation: 0 },
        tabBarItemStyle: { paddingBottom: 6 },
        tabBarAccessibilityLabel: TABS[route.name].label,
        tabBarLabel: ({ focused }) => (
          <Text
            maxFontSizeMultiplier={MAX_ESCALA}
            numberOfLines={1}
            style={{ fontFamily: focused ? fonts.sansSemi : fonts.sansMedium, fontSize: fontSize.xs, color: focused ? colors.black : colors.textSecondary }}
          >
            {TABS[route.name].label}
          </Text>
        ),
        // La pestaña activa se distingue por peso y tono de la etiqueta además del color del icono
        tabBarIcon: ({ focused }) => <Icono name={TABS[route.name].icon} size={22} color={focused ? colors.primary : colors.textSecondary} />,
      })}
    >
      <Tab.Screen name="PedidosTab" component={PedidosNavigator} />
      <Tab.Screen name="ProductosTab" component={ProductosNavigator} />
      <Tab.Screen name="CalendarioTab" component={CalendarioNavigator} />
      <Tab.Screen name="PerfilTab" component={PerfilNavigator} />
    </Tab.Navigator>
  );
}
