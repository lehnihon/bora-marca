import type { CreditBalance } from '@bora-marca/contracts';
import Link from 'next/link';

const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' });

/** Barra única do saldo. O texto diz o mesmo que a barra, sem depender de cor. */
export function CreditStatus({
  credits,
  spending = false,
}: {
  readonly credits: CreditBalance;
  /** Na revisão de um envio: avisa que ele usa 1 crédito. */
  readonly spending?: boolean;
}) {
  const { balance, limit, nextRechargeAt } = credits;
  const label = `${String(balance)} de ${String(limit)} créditos`;
  return (
    <div className="flex flex-col gap-1 rounded-md border border-border-subtle p-4">
      <p className="font-semibold text-ink">{label}</p>
      <progress className="h-2 w-full" max={limit} value={balance} aria-label={label} />
      <p className="text-sm text-ink-secondary">
        {balance === 0
          ? 'Sem créditos, não é possível enviar um pedido de orçamento nem publicar uma promoção. '
          : spending
            ? 'Esta ação usa 1 crédito, que não volta se ela for cancelada, pausada ou vencer. '
            : 'Cada pedido de orçamento ou promoção usa 1 crédito. '}
        {nextRechargeAt
          ? `Próxima recarga do plano em ${day.format(new Date(nextRechargeAt))}.`
          : 'Você ganha créditos ao subir de nível.'}
      </p>
      {balance === 0 ? (
        <Link href="/points" className="text-sm font-semibold underline">
          Ver pontos e nível
        </Link>
      ) : null}
    </div>
  );
}
