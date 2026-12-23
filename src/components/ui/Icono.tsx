import React from 'react';
import { Image } from 'react-native';
import { Feather } from '@expo/vector-icons';
import colors from '../../theme/colors';

export type NombreIcono = keyof typeof Feather.glyphMap | 'pastel';

interface IconoProps {
  name: NombreIcono;
  size?: number;
  color?: string;
}

// Iconos de la app: Feather, la familia de la que nació Lucide (la del portal), mismo trazo.
// Feather no tiene rebanada de pastel, así que esa se exportó de Lucide.
// Siempre es decorativo: el nombre accesible va en el botón que lo contiene.
export default function Icono({ name, size = 20, color = colors.textPrimary }: IconoProps) {
  if (name === 'pastel') {
    return (
      <Image
        source={require('../../../assets/icons/cake-slice.png')}
        style={{ width: size, height: size, tintColor: color }}
        accessible={false}
      />
    );
  }
  return <Feather name={name} size={size} color={color} accessible={false} importantForAccessibility="no" />;
}
