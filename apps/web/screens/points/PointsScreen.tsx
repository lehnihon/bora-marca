import type {
  AccountType,
  PointRule,
  PointsSummary,
  ProviderUnlock as Unlock,
} from '@bora-marca/contracts';

import { LevelBadge } from '../../components/LevelBadge';
import { LevelIcon } from '../../components/icons';
import { LEVEL_TONES } from '../../components/Medal';
import { PageHeading } from '../../components/PageHeading';
import { cn } from '../../lib/cn';
import { HOW_TO_EARN, PERKS } from './perks';
import { ProviderUnlock } from './ProviderUnlock';

const RULE: Record<PointRule, string> = {
  recurrence_completed: 'Voltou a contratar o mesmo profissional',
  review_published: 'Avaliação publicada',
  punctuality_confirmed: 'Atendimento iniciado no horário',
  profile_completed: 'Perfil do negócio completo',
  admin_adjustment: 'Ajuste da equipe',
  reversal: 'Estorno: a origem deixou de valer ou a equipe corrigiu',
};

const day = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

export function PointsScreen({
  accountType,
  summary,
  unlocks = [],
  businesses = [],
}: {
  readonly accountType: AccountType;
  readonly summary: PointsSummary;
  readonly unlocks?: readonly Unlock[];
  readonly businesses?: readonly { readonly id: string; readonly name: string }[];
}) {
  const { level, levels, entries } = summary;
  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        back="/account"
        title="Pontos e nível"
        info="Pontos não valem dinheiro, não se transferem e não são trocados por serviços."
      />
      <LevelBadge summary={summary} />
      {(accountType === 'professional' ? unlocks : []).map((unlock) => (
        <ProviderUnlock key={unlock.id} unlock={unlock} businesses={businesses} />
      ))}
      <section className="flex flex-col gap-2">
        <h2 className="font-brand text-lg font-semibold text-ink">O que cada nível dá</h2>
        <ol className="flex flex-col divide-y divide-border-subtle overflow-hidden rounded-lg border border-border-subtle bg-raised">
          {levels.map((item) => (
            <li
              key={item.order}
              aria-current={item.order === level.order ? 'true' : undefined}
              className={cn('flex gap-3 p-3', item.order === level.order && 'bg-subtle')}
            >
              <span
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-full',
                  LEVEL_TONES[item.order - 1],
                )}
              >
                <LevelIcon order={item.order} />
              </span>
              <span className="flex min-w-0 flex-col">
                <strong className="text-ink">
                  {item.name}
                  {item.order === level.order ? ' · seu nível' : ''}
                </strong>
                <span className="text-sm text-ink-secondary">
                  A partir de {item.minimumPoints} pontos. {PERKS[accountType][item.order - 1]}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-brand text-lg font-semibold text-ink">Como ganhar</h2>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {HOW_TO_EARN[accountType].map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-brand text-lg font-semibold text-ink">Extrato</h2>
        {entries.length === 0 ? <p>Nenhum ponto ainda.</p> : null}
        <ul className="flex flex-col divide-y divide-border-subtle">
          {entries.map((entry) => (
            <li key={entry.id} className="flex flex-col py-3">
              <span className="font-semibold break-words text-ink">
                {entry.points > 0 ? '+' : ''}
                {String(entry.points)} · {RULE[entry.rule]}
              </span>
              <span className="text-sm text-ink-secondary">
                {day.format(new Date(entry.createdAt))}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
