import type { DistanceBucket } from '@bora-marca/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { cn } from '../lib/cn';
import { DISTANCE_LABEL } from '../lib/distance';
import { BusinessMark } from './BusinessMark';

/** A linha inteira abre o perfil; o coração fica por cima e não navega. */
export function ProfessionalRow({
  slug,
  name,
  logoUrl,
  verified,
  professional,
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
        professional && 'border-l-4 border-l-brand-accent pl-3',
      )}
    >
      <BusinessMark name={name} url={logoUrl} />
      <div className="min-w-0 flex-1">
        <h3 className="font-brand text-lg font-semibold break-words text-ink">
          <Link
            href={`/profiles/${slug}`}
            className="text-ink after:absolute after:inset-0 hover:no-underline focus-visible:outline-none"
          >
            {name}
          </Link>
        </h3>
        {professional ? (
          <p className="inline-block rounded-sm bg-action-accent px-2 text-xs font-semibold text-ink">
            Destaque
          </p>
        ) : null}
        {facts.length > 0 ? (
          <p className="text-sm text-ink-secondary">{facts.join(' · ')}</p>
        ) : null}
      </div>
      {action ? <div className="relative z-10">{action}</div> : null}
    </li>
  );
}
