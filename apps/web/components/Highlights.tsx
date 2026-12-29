import type { Medal as MedalCode } from '@bora-marca/contracts';

import { BusinessMark } from './BusinessMark';
import { LevelIcon } from './icons';
import { Medal } from './Medal';

/** Destaques de uma linha de profissional (plano pago e medalha); somam e não mudam a ordem. */
export const HIGHLIGHT_STRIPE = 'border-l-4 border-l-brand-accent pl-3';

/** O Diamante ganha contorno na foto e o selo no canto. */
export function HighlightMark({
  name,
  url,
  medal,
}: {
  readonly name: string;
  readonly url: string | null;
  readonly medal: MedalCode | null;
}) {
  if (medal !== 'diamond') return <BusinessMark name={name} url={url} />;
  return (
    <span className="relative shrink-0">
      <BusinessMark
        name={name}
        url={url}
        className="size-14 rounded-md ring-2 ring-level-diamond ring-offset-2 ring-offset-canvas"
      />
      <span
        aria-hidden="true"
        className="absolute -right-2 -bottom-2 flex size-6 items-center justify-center rounded-full bg-level-diamond-surface text-level-diamond [&_svg]:size-4"
      >
        <LevelIcon order={5} />
      </span>
    </span>
  );
}

export function HighlightTags({
  professional,
  medal,
}: {
  readonly professional: boolean;
  readonly medal: MedalCode | null;
}) {
  if (!professional && !medal) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {professional ? (
        <span className="rounded-sm bg-action-accent px-2 text-xs font-semibold text-ink">
          Destaque
        </span>
      ) : null}
      {medal ? <Medal medal={medal} /> : null}
    </span>
  );
}
