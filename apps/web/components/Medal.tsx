import type { Medal as MedalCode } from '@bora-marca/contracts';

import { cn } from '../lib/cn';
import { LevelIcon } from './icons';

/** Ordem 1 (Bronze) a 5 (Diamante). Classes completas para o Tailwind encontrá-las. */
export const LEVEL_TONES = [
  'bg-level-bronze-surface text-level-bronze',
  'bg-level-silver-surface text-level-silver',
  'bg-level-gold-surface text-level-gold',
  'bg-level-platinum-surface text-level-platinum',
  'bg-level-diamond-surface text-level-diamond',
] as const;

export const MEDALS: Record<MedalCode, { readonly name: string; readonly order: number }> = {
  gold: { name: 'Ouro', order: 3 },
  platinum: { name: 'Platina', order: 4 },
  diamond: { name: 'Diamante', order: 5 },
};

/** Medalha com o nome, para listas e perfil. Não é verificação. */
export function Medal({ medal }: { readonly medal: MedalCode }) {
  const { name, order } = MEDALS[medal];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm px-2 text-xs font-semibold [&_svg]:size-3.5',
        LEVEL_TONES[order - 1],
      )}
    >
      <LevelIcon order={order} />
      {name}
    </span>
  );
}
