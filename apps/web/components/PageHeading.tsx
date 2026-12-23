'use client';

import { type ReactNode, useId, useState } from 'react';

import { cn } from '../lib/cn';
import { AlertBell } from './AlertBell';
import { InfoIcon } from './icons';

export function PageHeading({
  title,
  lead,
  info,
  id,
  level = 1,
  bell = false,
}: {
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
  const [open, setOpen] = useState(false);
  const panel = useId();
  const Title = level === 1 ? 'h1' : 'h2';
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1">
        <Title
          id={id}
          className={cn(
            'min-w-0 flex-1 font-brand break-words text-ink',
            level === 1 ? 'text-2xl font-bold sm:text-3xl' : 'text-xl font-semibold',
          )}
        >
          {title}
        </Title>
        {info ? (
          <button
            type="button"
            aria-label="Sobre esta tela"
            aria-expanded={open}
            aria-controls={panel}
            className="flex size-11 shrink-0 items-center justify-center rounded-md text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            onClick={() => {
              setOpen(!open);
            }}
          >
            <InfoIcon />
          </button>
        ) : null}
        {bell ? (
          <span className="shrink-0 md:hidden">
            <AlertBell />
          </span>
        ) : null}
      </div>
      {info ? (
        <p
          id={panel}
          hidden={!open}
          className="max-w-prose rounded-md border border-border-subtle bg-raised p-3 text-ink"
        >
          {info}
        </p>
      ) : null}
      {lead ? <p className="max-w-prose text-lg text-ink-secondary">{lead}</p> : null}
    </div>
  );
}
