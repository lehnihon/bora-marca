'use client';

import { Dialog } from '@base-ui/react/dialog';
import { color, markGrid } from '@bora-marca/brand';
import { type CSSProperties, useEffect, useSyncExternalStore } from 'react';

import { celebration, type Celebration as Current } from '../lib/celebration';

const SUBTITLE = {
  appointment: 'Está na sua Agenda. Veja os detalhes e compartilhe no WhatsApp.',
  order: 'Seu pedido está na Agenda. Veja os detalhes.',
} as const;

const AUTO_CLOSE_MS = 5000;
/** Espalhamento fixo por posição: o desenho é o mesmo a cada render. */
function scatter(index: number, salt: number): number {
  const value = Math.sin((index + 1) * salt) * 10_000;
  return value - Math.floor(value);
}

const PITCH = 28;
const DOT = 9;
const CHOSEN = 14;

const DOTS = Array.from({ length: markGrid.columns * markGrid.rows }, (_, index) => ({
  x: DOT + (index % markGrid.columns) * PITCH,
  y: DOT + Math.floor(index / markGrid.columns) * PITCH,
  chosen: index === markGrid.chosen,
}));

const CONFETTI_COLORS = [
  color.brand.accent,
  color.surface.raised,
  color.level.diamond.background,
  color.state.warning.background,
] as const;

const CONFETTI = Array.from({ length: 48 }, (_, index) => ({
  left: `${String(scatter(index, 12.9898) * 100)}%`,
  width: index % 3 === 0 ? 9 : 6,
  height: index % 3 === 0 ? 9 : 12,
  borderRadius: index % 3 === 0 ? 9 : 1,
  backgroundColor: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  animationDelay: `${String(0.95 + scatter(index, 78.233) * 0.8)}s`,
  animationDuration: `${String(1.4 + scatter(index, 39.425) * 1.1)}s`,
  '--spin': `${String(Math.round(scatter(index, 4.1414) * 1000 - 500))}deg`,
}));

function Mark() {
  return (
    <svg aria-hidden="true" viewBox="-5 -5 84 84" className="w-36 overflow-visible">
      {DOTS.map((dot, index) =>
        dot.chosen ? (
          <g key={index} className="celebration-check">
            <circle cx={dot.x} cy={dot.y} r={CHOSEN} fill={color.surface.raised} />
            <path
              d={`M${String(dot.x - 6)} ${String(dot.y)}l4 4 8-8`}
              fill="none"
              stroke={color.brand.primary}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ) : (
          <circle
            key={index}
            cx={dot.x}
            cy={dot.y}
            r={DOT}
            className="celebration-mark-dot fill-action-accent"
            style={
              {
                '--x': `${String(Math.round(scatter(index, 12.9898) * 240 - 120))}px`,
                '--y': `${String(Math.round(scatter(index, 78.233) * 300 - 140))}px`,
                animationDelay: `${String(index * 0.05)}s`,
              } as CSSProperties
            }
          />
        ),
      )}
    </svg>
  );
}

function Overlay({ current }: { readonly current: Current }) {
  useEffect(() => {
    const timer = setTimeout(celebration.dismiss, AUTO_CLOSE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [current.id]);

  return (
    <Dialog.Popup
      onClick={celebration.dismiss}
      className="celebration-backdrop fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 overflow-hidden bg-brand-primary/95 px-8 text-center text-inverse"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {CONFETTI.map((piece) => (
          <span
            key={piece.left}
            className="celebration-confetti absolute -top-4"
            style={piece as CSSProperties}
          />
        ))}
      </div>
      <Mark />
      <Dialog.Title className="celebration-title font-brand text-4xl font-bold">
        Marcou!
      </Dialog.Title>
      <Dialog.Description className="celebration-text max-w-xs text-lg">
        {SUBTITLE[current.kind]}
      </Dialog.Description>
    </Dialog.Popup>
  );
}

export function Celebration() {
  const current = useSyncExternalStore(celebration.subscribe, celebration.snapshot, () => null);
  return (
    <Dialog.Root
      open={current !== null}
      onOpenChange={(open) => {
        if (!open) celebration.dismiss();
      }}
    >
      <Dialog.Portal>
        {current ? <Overlay key={current.id} current={current} /> : null}
      </Dialog.Portal>
    </Dialog.Root>
  );
}
