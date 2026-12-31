'use client';

import {
  type CreditBalance,
  PROMOTION_ACTIVE_LIMIT,
  type Promotion,
  promotionSchema,
} from '@bora-marca/contracts';
import { useRouter } from 'next/navigation';

import { ActionButton } from '../../components/ActionButton';
import { CreditStatus } from '../../components/CreditStatus';
import { ListHeading } from '../../components/ListHeading';
import { StatusPill } from '../../components/StatusPill';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import type { BadgeTone } from '../../lib/status-tones';
import { toast } from '../../lib/toast';
import { dangerButton } from '../../components/danger-class';
import { cn } from '../../lib/cn';

const STATUS: Record<Promotion['status'], readonly [string, BadgeTone]> = {
  active: ['No ar', 'success'],
  paused: ['Pausada', 'warning'],
  ended: ['Encerrada', 'info'],
  expired: ['Expirada', 'warning'],
  removed: ['Removida pela moderação', 'error'],
};
const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' });
const button =
  'inline-flex min-h-11 flex-1 items-center justify-center rounded-md border-2 border-border-strong bg-raised px-3 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Promoções do negócio: a lista com pausar, retomar e encerrar; publicar fica em outra página. */
export function PromotionsScreen({
  businessId,
  promotions,
  credits,
}: {
  readonly businessId: string;
  readonly promotions: readonly Promotion[];
  readonly credits: CreditBalance | null;
}) {
  const router = useRouter();

  async function act(item: Promotion, action: 'pause' | 'resume' | 'end') {
    try {
      await api.request(
        `/businesses/${businessId}/promotions/${item.id}/transitions`,
        promotionSchema,
        { method: 'POST', body: { action } },
      );
      toast.success('Promoção atualizada');
      router.refresh();
    } catch (error) {
      toast.error(
        mapSubmitError(error, { fields: [] }).summary[0] ?? 'Não foi possível atualizar.',
      );
    }
  }

  return (
    <div className="flex flex-col gap-6 pb-20 md:pb-0">
      <ListHeading
        bell
        title="Promoções"
        info={`Aparecem na página inicial, sem aprovação prévia e sem aviso por push. Até ${String(PROMOTION_ACTIVE_LIMIT)} no ar por negócio. Pausar, encerrar ou deixar vencer não devolve o crédito.`}
        addHref={`${routes.business}/${businessId}/promotions/new`}
        addLabel="Nova promoção"
      />
      {credits ? (
        <CreditStatus
          credits={credits}
          featured
          caption="créditos para publicar e pedir propostas"
        />
      ) : null}
      {promotions.length === 0 ? (
        <p>Nenhuma promoção ainda. Use o botão de adicionar para publicar a primeira.</p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {promotions.map((item) => (
          <li
            key={item.id}
            className="flex flex-col gap-2 rounded-lg border border-border-subtle bg-raised p-4"
          >
            <StatusPill tone={STATUS[item.status][1]} label={STATUS[item.status][0]} />
            <p className="font-brand text-lg font-semibold break-words text-ink">{item.title}</p>
            <p className="text-sm text-ink-secondary">
              {item.categoryName} · até {day.format(new Date(item.endsAt))}
            </p>
            {item.removalReason ? (
              <p className="break-words">Motivo: {item.removalReason}</p>
            ) : null}
            {item.status === 'active' || item.canResume ? (
              <div className="flex gap-2">
                {item.status === 'active' ? (
                  <ActionButton className={button} onClick={() => act(item, 'pause')}>
                    Pausar
                  </ActionButton>
                ) : null}
                {item.canResume ? (
                  <ActionButton className={button} onClick={() => act(item, 'resume')}>
                    Retomar
                  </ActionButton>
                ) : null}
                <ActionButton
                  className={cn(dangerButton, 'flex-1')}
                  onClick={() => act(item, 'end')}
                >
                  Encerrar
                </ActionButton>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
