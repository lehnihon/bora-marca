/** Regras das etapas da marcação, sem tela: ordem, ponto de entrada e numeração. */

/** Marca, na rota, que a marcação começou na tela Marcar. */
export const FROM_BOOK_SCREEN = 'marcar';

/** Em "Marcar" são categoria, dia, horário e quem está livre; a confirmação é a quinta. */
export const BOOK_SCREEN_STEPS = 5;

export type StepName = 'items' | 'day' | 'time' | 'confirm';

const STEPS: readonly StepName[] = ['items', 'day', 'time', 'confirm'];

export const STEP_TITLES: Record<StepName, string> = {
  items: 'O que você quer?',
  day: 'Que dia?',
  time: 'Que horário?',
  confirm: 'Confirme',
};

/** Até onde a escolha que já veio permite chegar. */
export function initialStep({
  hasItems,
  date,
  startsAt,
}: {
  /** Itens já escolhidos que dá para marcar pela plataforma. */
  readonly hasItems: boolean;
  readonly date: string;
  readonly startsAt: string;
}): StepName {
  if (!hasItems) return 'items';
  if (!date) return 'day';
  return startsAt ? 'confirm' : 'time';
}

/** A etapa pedida pelo endereço, sem passar do que já foi escolhido. */
export function clampStep(requested: string | null, furthest: StepName, base: StepName): StepName {
  const step = STEPS.find((item) => item === requested) ?? base;
  return STEPS.indexOf(step) > STEPS.indexOf(furthest) ? furthest : step;
}

export const previousStep = (step: StepName): StepName | undefined =>
  STEPS[STEPS.indexOf(step) - 1];

/** `direct`: o horário veio de "Marcar", então a confirmação continua a contagem de lá. */
export function stepPosition(step: StepName, direct: boolean) {
  if (direct && step === 'confirm') return { current: BOOK_SCREEN_STEPS, total: BOOK_SCREEN_STEPS };
  return { current: STEPS.indexOf(step) + 1, total: STEPS.length };
}
