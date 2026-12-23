import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';

import { theme } from '../lib/theme';

/** Só o espaço da barra do sistema: as telas das abas não têm barra de título. */
export function TopInset({ color = theme.color.canvas }: { readonly color?: string }) {
  const { top } = useSafeAreaInsets();
  return <View style={{ paddingTop: top, backgroundColor: color }} />;
}
