import type { PointsSummary } from '@bora-marca/contracts';
import Link from 'next/link';

import { cn } from '../lib/cn';
import { LevelIcon } from './icons';
import { LEVEL_TONES } from './Medal';

/** O nível da própria conta: medalha, nome, posição entre os níveis e o que falta. */
export function LevelBadge({
  summary,
  href,
}: {
  readonly summary: PointsSummary;
  /** Ausente na própria tela de pontos. */
  readonly href?: string;
}) {
  const { level, levels, points, nextLevel } = summary;
  const body = (
    <>
      <span className="flex items-center gap-3">
        <span
          className={cn(
            'flex size-12 shrink-0 items-center justify-center rounded-full',
            LEVEL_TONES[level.order - 1],
          )}
        >
          <LevelIcon order={level.order} />
        </span>
        <span className="flex min-w-0 flex-col">
          <strong className="font-brand text-lg text-ink">{level.name}</strong>
          <span className="text-sm text-ink-secondary">
            Nível {level.order} de {levels.length} · {points} pontos
          </span>
        </span>
      </span>
      <span aria-hidden="true" className="flex gap-1">
        {levels.map((item) => (
          <span
            key={item.order}
            className={cn(
              'h-2 flex-1 rounded-full',
              item.order <= level.order ? 'bg-brand-accent' : 'bg-border-subtle',
            )}
          />
        ))}
      </span>
      <span className="text-sm text-ink-secondary">
        {nextLevel
          ? `Faltam ${String(nextLevel.minimumPoints - points)} pontos para ${nextLevel.name}.`
          : 'Você está no último nível.'}
      </span>
    </>
  );
  const box = 'flex flex-col gap-3 rounded-lg border border-border-subtle bg-raised p-4';
  return href ? (
    <Link href={href} className={cn(box, 'hover:bg-subtle hover:no-underline')}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}
