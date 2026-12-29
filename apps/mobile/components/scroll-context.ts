import { createContext, type ComponentRef } from 'react';
import type { View } from 'react-native';

/** Deixa o resumo de erros se trazer para a área visível da tela. */
export const ScrollContext = createContext<((target: ComponentRef<typeof View>) => void) | null>(
  null,
);
