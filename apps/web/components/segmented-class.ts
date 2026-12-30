/** Abas do app: trilho suave com a escolhida em branco. Vale para links e para as abas do Base UI. */
export const segmentedTrack = 'grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-subtle p-1';

export const segmentedItem =
  'flex min-h-11 items-center justify-center rounded-md px-1 text-center text-sm font-semibold sm:px-2 sm:text-base hover:no-underline focus-visible:outline-2 focus-visible:outline-focus';

export const segmentedOn = 'bg-raised text-ink shadow-sm';
export const segmentedOff = 'text-ink-secondary';

/** Base UI marca a aba aberta com `data-active`. */
export const segmentedTab = `${segmentedItem} ${segmentedOff} data-[active]:bg-raised data-[active]:text-ink data-[active]:shadow-sm`;
