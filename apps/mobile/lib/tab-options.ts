import { theme } from './theme';

/** Aparência da barra de abas, igual no modo cliente e no profissional. */
export const tabScreenOptions = {
  tabBarActiveTintColor: theme.color.brandPrimary,
  tabBarInactiveTintColor: theme.color.inkSecondary,
  tabBarStyle: { backgroundColor: theme.color.raised, borderTopColor: theme.color.borderSubtle },
  sceneStyle: { backgroundColor: theme.color.canvas },
};
