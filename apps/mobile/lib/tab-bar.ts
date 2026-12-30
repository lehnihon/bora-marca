import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useSyncExternalStore } from 'react';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

/** Medidas da barra flutuante das abas. */
export const TAB_BAR = {
  height: 64,
  /** Folga até o fim da tela, além da área segura, para a barra aparecer solta. */
  gap: 16,
  side: 12,
  /** Metade do botão central, que passa da borda de cima. */
  overhang: 30,
} as const;

let hidden = false;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
function setHidden(next: boolean) {
  if (next === hidden) return;
  hidden = next;
  for (const listener of listeners) listener();
}

export const useTabBarHidden = () => useSyncExternalStore(subscribe, () => hidden);

/** Tela com botão de voltar não mostra o menu; numa aba, vale enquanto ela está na frente. */
export function useHideTabBar(hide: boolean) {
  useFocusEffect(
    useCallback(() => {
      if (!hide) return undefined;
      setHidden(true);
      return () => {
        setHidden(false);
      };
    }, [hide]),
  );
}

/** Verdadeiro nas telas desenhadas atrás da barra de abas. */
export const InTabsContext = createContext(false);

/**
 * Quanto a barra ocupa do fim da tela até a borda de cima; zero fora das abas, onde quem chama
 * continua com a área segura normal.
 */
export function useTabBarSpace(): number {
  const inTabs = useContext(InTabsContext);
  const insets = useContext(SafeAreaInsetsContext);
  const away = useTabBarHidden();
  return inTabs && !away ? (insets?.bottom ?? 0) + TAB_BAR.gap + TAB_BAR.height : 0;
}
