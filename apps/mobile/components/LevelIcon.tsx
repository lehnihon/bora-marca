import { Image } from 'react-native';

import level1 from '../assets/levels/level-1.png';
import level2 from '../assets/levels/level-2.png';
import level3 from '../assets/levels/level-3.png';
import level4 from '../assets/levels/level-4.png';
import level5 from '../assets/levels/level-5.png';

/** Um desenho por nível (1 a 5), o mesmo do web. Ver apps/api/scripts/generate-level-icons.mjs. */
const SOURCES = [level1, level2, level3, level4, level5] as const;

export function LevelIcon({
  order,
  size,
  color,
}: {
  readonly order: number;
  readonly size: number;
  readonly color: string;
}) {
  return (
    <Image
      source={SOURCES[order - 1] ?? SOURCES[0]}
      style={{ width: size, height: size, tintColor: color }}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
