import { createContext, type ComponentRef, type RefObject } from 'react';
import type { ScrollView, View } from 'react-native';

/** Deixa o resumo de erros se trazer para a área visível da tela. */
export const ScrollContext = createContext<((target: ComponentRef<typeof View>) => void) | null>(
  null,
);
export type ScrollRef = RefObject<ComponentRef<typeof ScrollView> | null>;
