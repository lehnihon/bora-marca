/** Regras versão 1 (PRD §12.1). Funções puras: recebem os fatos válidos e o extrato e dizem o que lançar. */
export type AwardRule =
  'recurrence_completed' | 'review_published' | 'punctuality_confirmed' | 'profile_completed';

export const RULES: Record<AwardRule, { points: number; monthlyCap: number | null }> = {
  recurrence_completed: { points: 20, monthlyCap: 5 },
  review_published: { points: 5, monthlyCap: 5 },
  punctuality_confirmed: { points: 10, monthlyCap: 20 },
  profile_completed: { points: 25, monthlyCap: null },
};

export interface Fact {
  readonly rule: AwardRule;
  /** Estável por origem: repetir o mesmo fato não premia de novo. */
  readonly key: string;
  readonly at: Date;
}

export interface Entry {
  readonly id: string;
  readonly type: string;
  readonly rule: string;
  readonly key: string;
  readonly points: number;
  readonly at: Date;
  readonly reverses: string | null;
}

const month = (at: Date) => at.toISOString().slice(0, 7);

export function plan(facts: readonly Fact[], ledger: readonly Entry[]) {
  const reversed = new Set(ledger.flatMap((entry) => entry.reverses ?? []));
  const active = ledger.filter((entry) => entry.type === 'earn' && !reversed.has(entry.id));
  const valid = new Set(facts.map((fact) => fact.key));
  // Perfil completo vale uma vez: editar depois não estorna nem premia outra vez.
  const reversals = active.filter(
    (entry) => entry.rule !== 'profile_completed' && !valid.has(entry.key),
  );

  const known = new Set(ledger.map((entry) => entry.key));
  const used = new Map<string, number>();
  const count = (rule: string, at: Date) => `${rule}:${month(at)}`;
  for (const entry of active) {
    if (reversals.includes(entry)) continue;
    const slot = count(entry.rule, entry.at);
    used.set(slot, (used.get(slot) ?? 0) + 1);
  }
  const awards: Fact[] = [];
  for (const fact of [...facts].sort((a, b) => a.at.getTime() - b.at.getTime())) {
    if (known.has(fact.key)) continue;
    const slot = count(fact.rule, fact.at);
    const cap = RULES[fact.rule].monthlyCap;
    if (cap !== null && (used.get(slot) ?? 0) >= cap) continue;
    used.set(slot, (used.get(slot) ?? 0) + 1);
    known.add(fact.key);
    awards.push(fact);
  }
  return { awards, reversals };
}

const RECURRENCE_WINDOW = 90 * 86_400_000;

/** A partir da segunda conclusão com o mesmo fornecedor em 90 dias. */
export function recurrences(
  completions: readonly { key: string; businessId: string; at: Date }[],
): Fact[] {
  return completions.flatMap((current) =>
    completions.some(
      (other) =>
        other.key !== current.key &&
        other.businessId === current.businessId &&
        other.at < current.at &&
        current.at.getTime() - other.at.getTime() <= RECURRENCE_WINDOW,
    )
      ? [
          {
            rule: 'recurrence_completed' as const,
            key: `recurrence:${current.key}`,
            at: current.at,
          },
        ]
      : [],
  );
}

const LATE_MS = 10 * 60_000;
/** Marcar o início muito antes da hora não comprova pontualidade. */
const EARLY_MS = 60 * 60_000;

export const punctual = (confirmed: Date, started: Date): boolean =>
  started.getTime() - confirmed.getTime() <= LATE_MS &&
  confirmed.getTime() - started.getTime() <= EARLY_MS;
