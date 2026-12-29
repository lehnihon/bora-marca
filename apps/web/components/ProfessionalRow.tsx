import type { DistanceBucket, Medal as MedalCode } from '@bora-marca/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { cn } from '../lib/cn';
import { DISTANCE_LABEL } from '../lib/distance';
import { HIGHLIGHT_STRIPE, HighlightMark, HighlightTags } from './Highlights';

/** A linha inteira abre o perfil; o coração fica por cima e não navega. */
export function ProfessionalRow({
  slug,
  name,
  logoUrl,
  verified,
  professional,
  medal = null,
  unclaimed = false,
  distanceBucket,
  action,
}: {
  readonly slug: string;
  readonly name: string;
  readonly logoUrl: string | null;
  readonly verified: boolean;
  /** Destaque pago do plano: marcado em texto e na lateral. */
  readonly professional: boolean;
  /** Nível Ouro ou acima; o Diamante ganha também contorno na foto. Soma ao destaque do plano. */
  readonly medal?: MedalCode | null;
  readonly unclaimed?: boolean;
  readonly distanceBucket: DistanceBucket | null;
  readonly action?: ReactNode;
}) {
  const facts = [
    unclaimed ? 'Perfil não verificado' : verified ? 'Cadastro verificado' : null,
    distanceBucket ? DISTANCE_LABEL[distanceBucket] : null,
  ].filter(Boolean);
  return (
    <li
      className={cn(
        'relative flex items-center gap-3 border-b border-border-subtle py-3 hover:bg-subtle has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-focus',
        professional && HIGHLIGHT_STRIPE,
      )}
    >
      <HighlightMark name={name} url={logoUrl} medal={medal} />
      <div className="min-w-0 flex-1">
        <h3 className="font-brand text-lg font-semibold break-words text-ink">
          <Link
            href={`/profiles/${slug}`}
            className="text-ink after:absolute after:inset-0 hover:no-underline focus-visible:outline-none"
          >
            {name}
          </Link>
        </h3>
        <HighlightTags professional={professional} medal={medal} />
        {facts.length > 0 ? (
          <p className="text-sm text-ink-secondary">{facts.join(' · ')}</p>
        ) : null}
      </div>
      {action ? <div className="relative z-10">{action}</div> : null}
    </li>
  );
}
