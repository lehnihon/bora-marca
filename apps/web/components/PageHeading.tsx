import type { ReactNode } from 'react';

import { cn } from '../lib/cn';
import { AlertBell } from './AlertBell';
import { BackButton } from './BackButton';
import { InfoDialog } from './InfoDialog';

export function PageHeading({
  title,
  lead,
  info,
  id,
  level = 1,
  bell = false,
  back,
}: {
  /** Tela interna: mostra o voltar à esquerda do título, com esta rota de reserva. */
  readonly back?: string | undefined;
  /** Sino de alertas à direita do título, nas telas das abas (no computador ele fica no topo). */
  readonly bell?: boolean | undefined;
  readonly title: string;
  /** Dado da tela (data, nome, situação): sempre visível. */
  readonly lead?: ReactNode;
  /** Explicação da tela: só aparece ao tocar no ícone. */
  readonly info?: string | undefined;
  readonly id?: string;
  /** `2` para o título de uma parte da tela. */
  readonly level?: 1 | 2;
}) {
  const Title = level === 1 ? 'h1' : 'h2';
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1">
        {back ? <BackButton fallback={back} className="mr-2" /> : null}
        <Title
          id={id}
          className={cn(
            'min-w-0 flex-1 font-brand break-words text-ink',
            level === 1 ? 'text-2xl font-bold sm:text-3xl' : 'text-xl font-semibold',
          )}
        >
          {title}
        </Title>
        {info ? <InfoDialog title={title} info={info} /> : null}
        {bell ? (
          <span className="shrink-0 md:hidden">
            <AlertBell />
          </span>
        ) : null}
      </div>
      {lead ? <p className="max-w-prose text-lg text-ink-secondary">{lead}</p> : null}
    </div>
  );
}
