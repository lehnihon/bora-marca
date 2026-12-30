import { type TabIconName, tabIconPaths } from '@bora-marca/brand';

import { cn } from '../lib/cn';

/** Ícone de aba, decorativo. A aba aberta ganha o círculo âmbar atrás do desenho. */
export function TabIcon({
  name,
  active = false,
  animate = false,
}: {
  readonly name: TabIconName;
  readonly active?: boolean;
  /** Acabou de ser escolhida: o ícone amassa e estica e a bola cresce. */
  readonly animate?: boolean;
}) {
  const [outline, detail] = tabIconPaths[name];
  return (
    <svg
      viewBox="-1 -1 26 26"
      aria-hidden="true"
      className="size-6.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {active ? (
        <circle
          cx="15.5"
          cy="14.5"
          r="8"
          className={cn('fill-action-accent stroke-none', animate && 'tab-ball')}
        />
      ) : null}
      <g className={animate ? 'tab-squash' : undefined}>
        <path d={outline} />
        <path d={detail} />
      </g>
    </svg>
  );
}
