import type { ReactNode } from 'react';

import { LogoReverse } from '../../components/LogoReverse';

const POINTS = [
  'Marque horário com quem atende perto de você.',
  'Peça propostas e compare antes de escolher.',
  'O pagamento do atendimento é direto com o profissional.',
];

/** Marca de um lado, formulário do outro; no celular a marca vira o alto da tela. */
export function AuthLayout({
  title,
  lead,
  children,
}: {
  readonly title: string;
  readonly lead?: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="mx-auto grid w-full max-w-4xl overflow-hidden md:grid-cols-[5fr_6fr] md:rounded-lg md:border md:border-border-subtle">
      <div className="-mx-4 -mt-6 flex flex-col gap-5 rounded-b-2xl bg-brand-primary p-6 text-inverse sm:-mx-6 md:m-0 md:justify-center md:rounded-none md:p-8">
        <LogoReverse />
        <p className="font-brand text-2xl font-bold text-balance md:text-3xl">
          Seu bairro tem talento. Bora marcar?
        </p>
        <ul className="hidden flex-col gap-3 md:flex">
          {POINTS.map((point) => (
            <li key={point} className="flex gap-2">
              <span aria-hidden="true" className="font-bold text-brand-accent">
                ✓
              </span>
              {point}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-5 py-6 md:bg-raised md:p-8">
        <div className="flex flex-col gap-1">
          <h1 id="auth-title" className="font-brand text-2xl font-bold text-ink">
            {title}
          </h1>
          {lead ? <p className="text-ink-secondary">{lead}</p> : null}
        </div>
        {children}
      </div>
    </div>
  );
}
