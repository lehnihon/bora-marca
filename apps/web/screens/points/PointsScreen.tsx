import type { PointRule, PointsSummary, ProviderUnlock as Unlock } from '@bora-marca/contracts';

import { PageHeading } from '../../components/PageHeading';
import { ProviderUnlock } from './ProviderUnlock';

const RULE: Record<PointRule, string> = {
  recurrence_completed: 'Voltou a contratar o mesmo profissional',
  review_published: 'Avaliação publicada',
  punctuality_confirmed: 'Atendimento iniciado no horário',
  profile_completed: 'Perfil do negócio completo',
  admin_adjustment: 'Ajuste da equipe',
  reversal: 'Estorno: a origem deixou de valer ou a equipe corrigiu',
};

const HOW = [
  'Voltar a contratar o mesmo profissional em até 90 dias: 20 pontos (até 5 por mês).',
  'Avaliar um atendimento concluído, com qualquer nota: 5 pontos (até 5 por mês).',
  'Profissional que inicia até 10 minutos após o horário: 10 pontos (até 20 por mês).',
  'Dono que completa o perfil (descrição, telefone, horários, área, logo e um item): 25 pontos.',
];

const day = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

export function PointsScreen({
  summary,
  unlocks = [],
  businesses = [],
}: {
  readonly summary: PointsSummary;
  readonly unlocks?: readonly Unlock[];
  readonly businesses?: readonly { readonly id: string; readonly name: string }[];
}) {
  const { points, level, nextLevel, entries } = summary;
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading title="Pontos e nível" />
      <p className="text-ink">
        <strong>{level.name}</strong> · {String(points)} pontos.{' '}
        {nextLevel
          ? `Faltam ${String(nextLevel.minimumPoints - points)} para o ${nextLevel.name}.`
          : 'Você está no último nível.'}
      </p>
      <p className="text-ink-secondary">
        Pontos não valem dinheiro, não se transferem e não são trocados por serviços.
      </p>
      {unlocks.map((unlock) => (
        <ProviderUnlock key={unlock.id} unlock={unlock} businesses={businesses} />
      ))}
      <section className="flex flex-col gap-2">
        <h2 className="font-brand text-lg font-semibold text-ink">Como ganhar</h2>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {HOW.map((item) => (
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
