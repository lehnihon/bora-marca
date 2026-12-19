import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

import { theme } from '../lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Ícone outline sempre decorativo: o nome acessível vem do texto ao lado. */
export function Icon({
  name,
  size = 22,
  color = theme.color.ink,
}: {
  readonly name: IconName;
  readonly size?: number;
  readonly color?: string;
}) {
  return (
    <Ionicons
      name={name}
      size={size}
      color={color}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
