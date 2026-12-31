import type { CreditBalance } from '@bora-marca/contracts';
import Link from 'next/link';

import { cn } from '../lib/cn';

const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' });

/** Barra única do saldo. O texto diz o mesmo que a barra, sem depender de cor. */
export function CreditStatus({
  credits,
  spending = false,
  featured = false,
  caption = 'pedidos de propostas disponíveis',
}: {
  /** Cartão azul no alto de Propostas e Promoções, com um traço por crédito. */
  readonly featured?: boolean;
  /** O que os créditos pagam, no cartão azul. */
  readonly caption?: string;
  readonly credits: CreditBalance;
  /** Na revisão de um envio: avisa que ele usa 1 crédito. */
  readonly spending?: boolean;
}) {
  const { balance, limit, nextRechargeAt } = credits;
  const label = `${String(balance)} de ${String(limit)} créditos`;
  if (featured) {
    return (
      <div className="flex flex-col gap-3 rounded-lg bg-brand-primary p-5 text-inverse">
        <p>
          <strong className="font-brand text-3xl">
            {balance} de {limit}
          </strong>{' '}
          {caption}
        </p>
        <div role="img" aria-label={label} className="flex gap-1.5">
          {Array.from({ length: limit }, (_, index) => (
            <span
              key={index}
              className={cn(
                'h-2 flex-1 rounded-full',
                index < balance ? 'bg-brand-accent' : 'bg-raised/25',
              )}
            />
          ))}
        </div>
        <p className="text-sm">
          {nextRechargeAt
            ? `Próxima recarga do plano em ${day.format(new Date(nextRechargeAt))}.`
            : 'Você ganha créditos ao subir de nível.'}
        </p>
        {balance === 0 ? (
          <Link href="/points" className="text-sm font-semibold text-inverse underline">
            Ver pontos e nível
          </Link>
        ) : null}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1 rounded-md border border-border-subtle p-4">
      <p className="font-semibold text-ink">{label}</p>
      <progress className="h-2 w-full" max={limit} value={balance} aria-label={label} />
      <p className="text-sm text-ink-secondary">
        {balance === 0
          ? 'Sem créditos, não é possível enviar um pedido de propostas nem publicar uma promoção. '
          : spending
            ? 'Esta ação usa 1 crédito, que não volta se ela for cancelada, pausada ou vencer. '
            : 'Cada pedido de propostas ou promoção usa 1 crédito. '}
        {nextRechargeAt
          ? `Próxima recarga do plano em ${day.format(new Date(nextRechargeAt))}.`
          : 'Você ganha créditos ao subir de nível.'}
      </p>
      {balance === 0 ? (
        <Link href="/points" className="text-sm font-semibold">
          Ver pontos e nível
        </Link>
      ) : null}
    </div>
  );
}

/** Onde o saldo não aparece: só avisa quando não há crédito para enviar. */
export function NoCreditsNotice() {
  return (
    <p className="rounded-md border border-border-subtle bg-raised p-4 text-ink">
      Você está sem créditos para pedir propostas.{' '}
      <Link href="/points" className="font-semibold">
        Ver pontos e nível
      </Link>
    </p>
  );
}
