import type { ReactNode } from 'react';

import { cn } from '../lib/cn';

/** O formato de cada tela enquanto carrega: os blocos ocupam o lugar do que vai aparecer. */
export type SkeletonShape =
  | 'cards'
  | 'rows'
  | 'menu'
  | 'form'
  | 'hours'
  | 'detail'
  | 'profile'
  | 'home'
  | 'today'
  | 'business'
  | 'agenda'
  | 'tiles'
  | 'chips'
  | 'plans'
  | 'points'
  | 'account';

/** Bloco parado com redução de movimento. */
export function Bone({ className }: { readonly className: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-sm bg-subtle motion-reduce:animate-none', className)}
    />
  );
}

const times = (count: number) => Array.from({ length: count }, (_, index) => index);
const box = 'flex flex-col gap-2 rounded-lg border border-border-subtle p-4';

const cards = (count: number) =>
  times(count).map((item) => (
    <div key={item} className={box}>
      <Bone className="h-4 w-3/4" />
      <Bone className="h-4 w-11/12" />
      <Bone className="h-3 w-2/5" />
    </div>
  ));

/** Linhas com quadrado (avatar ou data) e duas linhas de texto. */
const rows = (count: number) =>
  times(count).map((item) => (
    <div key={item} className={cn(box, 'flex-row items-center gap-3')}>
      <Bone className="size-12 shrink-0 rounded-md" />
      <div className="flex flex-1 flex-col gap-2">
        <Bone className="h-4 w-2/3" />
        <Bone className="h-3 w-2/5" />
      </div>
    </div>
  ));

const menu = (count: number) => (
  <div className="flex flex-col divide-y divide-border-subtle rounded-lg border border-border-subtle">
    {times(count).map((item) => (
      <div key={item} className="flex min-h-12 items-center gap-3 px-4">
        <Bone className="h-4 w-1/2" />
      </div>
    ))}
  </div>
);

const fields = (count: number) =>
  times(count).map((item) => (
    <div key={item} className="flex flex-col gap-2">
      <Bone className="h-4 w-1/3" />
      <Bone className="h-12 w-full rounded-md" />
    </div>
  ));

const button = <Bone className="h-12 w-full rounded-md sm:w-48" />;
const title = <Bone className="h-5 w-1/3" />;

const grid = (count: number, height: string) => (
  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
    {times(count).map((item) => (
      <Bone key={item} className={cn('w-full rounded-lg', height)} />
    ))}
  </div>
);

const shapes: Record<SkeletonShape, () => ReactNode> = {
  cards: () => cards(3),
  rows: () => rows(4),
  menu: () => menu(5),
  form: () => (
    <>
      {fields(4)}
      {button}
    </>
  ),
  hours: () => (
    <>
      {times(7).map((item) => (
        <div key={item} className="flex items-center gap-3">
          <Bone className="h-4 w-1/4" />
          <Bone className="h-11 flex-1 rounded-md" />
          <Bone className="h-11 flex-1 rounded-md" />
        </div>
      ))}
      {button}
    </>
  ),
  detail: () => (
    <>
      <div className={box}>
        {times(4).map((item) => (
          <div key={item} className="flex flex-col gap-1">
            <Bone className="h-3 w-1/4" />
            <Bone className="h-4 w-2/3" />
          </div>
        ))}
      </div>
      {button}
    </>
  ),
  profile: () => (
    <>
      <div className="flex items-center gap-3">
        <Bone className="size-18 shrink-0 rounded-lg" />
        <div className="flex flex-1 flex-col gap-2">
          <Bone className="h-6 w-3/4" />
          <Bone className="h-4 w-1/2" />
        </div>
      </div>
      {button}
      {title}
      {cards(3)}
    </>
  ),
  home: () => (
    <>
      <Bone className="h-32 w-full rounded-lg" />
      {title}
      <Bone className="size-14 rounded-lg" />
      {title}
      <Bone className="h-32 w-full rounded-lg" />
      {title}
      {grid(4, 'h-20')}
    </>
  ),
  today: () => (
    <>
      {title}
      {cards(2)}
      {grid(3, 'h-20')}
      {menu(3)}
    </>
  ),
  business: () => (
    <>
      {times(3).map((item) => (
        <div key={item} className="flex min-h-12 items-center justify-between">
          <Bone className="h-4 w-2/5" />
          <Bone className="h-6 w-11 rounded-full" />
        </div>
      ))}
      {button}
      {menu(4)}
    </>
  ),
  agenda: () => (
    <>
      <Bone className="h-12 w-full rounded-md" />
      {fields(3)}
      {button}
      {rows(2)}
    </>
  ),
  tiles: () => (
    <>
      <Bone className="h-12 w-full rounded-md" />
      <Bone className="h-4 w-1/2" />
      {grid(6, 'h-22')}
    </>
  ),
  chips: () => grid(9, 'h-11'),
  plans: () =>
    times(2).map((item) => (
      <div key={item} className={box}>
        <Bone className="h-5 w-1/2" />
        <Bone className="h-7 w-1/3" />
        <Bone className="h-4 w-4/5" />
        {button}
      </div>
    )),
  points: () => (
    <>
      <Bone className="h-32 w-full rounded-lg" />
      {title}
      {rows(3)}
    </>
  ),
  account: () => (
    <>
      <Bone className="h-44 w-full rounded-lg" />
      {grid(3, 'h-18')}
      {menu(4)}
    </>
  ),
};

export function Skeleton({ shape = 'cards' }: { readonly shape?: SkeletonShape | undefined }) {
  return (
    <div aria-hidden="true" className="flex w-full max-w-xl flex-col gap-3">
      {shapes[shape]()}
    </div>
  );
}
