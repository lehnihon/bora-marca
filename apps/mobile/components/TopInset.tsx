import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';

import { theme } from '../lib/theme';
import { AlertBell } from './AlertBell';

/** Só o espaço da barra do sistema: as telas das abas não têm barra de título. */
export function TopInset({
  color = theme.color.canvas,
  bell = false,
}: {
  readonly color?: string;
  /** No modo profissional o sino fica aqui, igual em todas as abas. */
  readonly bell?: boolean;
}) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: top, backgroundColor: color }}>
      {bell ? (
        <View style={{ alignItems: 'flex-end', paddingHorizontal: theme.space[3] }}>
          <AlertBell />
        </View>
      ) : null}
    </View>
  );
}
