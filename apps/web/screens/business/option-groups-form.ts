import type { ProductOptionGroup } from '@bora-marca/contracts';
import { z } from 'zod';

import { toMinorUnits } from '../../lib/forms/canonical';
import { numeric, toNumber } from './price-form';

export const MAX_GROUPS = 5;
export const MAX_OPTIONS = 10;

/** A tela troca mínimo e máximo por duas perguntas: precisa escolher? pode mais de uma? */
export const optionGroupsShape = z.array(
  z.object({
    name: z.string().trim().max(80, 'Use no máximo 80 caracteres.'),
    required: z.boolean(),
    multiple: z.boolean(),
    options: z.array(
      z.object({
        name: z.string().trim().max(80, 'Use no máximo 80 caracteres.'),
        additionalPrice: numeric,
        available: z.boolean(),
      }),
    ),
  }),
);
export type OptionGroupsValues = z.infer<typeof optionGroupsShape>;
export type OptionGroupValues = OptionGroupsValues[number];

export const emptyOption = (): OptionGroupValues['options'][number] => ({
  name: '',
  additionalPrice: '',
  available: true,
});
export const emptyGroup = (): OptionGroupValues => ({
  name: '',
  required: false,
  multiple: false,
  options: [emptyOption()],
});

/** Nomes dos campos de valor, para registrar a máscara antes de o grupo existir. */
export const optionPriceFields = Array.from({ length: MAX_GROUPS }, (_, group) =>
  Array.from(
    { length: MAX_OPTIONS },
    (_, option) => `optionGroups.${String(group)}.options.${String(option)}.additionalPrice`,
  ),
).flat();

export function refineOptionGroups(groups: OptionGroupsValues, ctx: z.RefinementCtx): void {
  const issue = (path: (string | number)[], message: string) => {
    ctx.addIssue({ code: 'custom', path: ['optionGroups', ...path], message });
  };
  groups.forEach((group, g) => {
    if (group.name.trim().length < 2) issue([g, 'name'], 'Dê um nome ao grupo.');
    group.options.forEach((option, o) => {
      if (!option.name.trim()) issue([g, 'options', o, 'name'], 'Dê um nome à opção.');
    });
    if (group.required && !group.options.some((option) => option.available)) {
      issue([g, 'required'], 'Deixe ao menos uma opção disponível.');
    }
  });
}

export function toOptionGroupsValues(groups: readonly ProductOptionGroup[]): OptionGroupsValues {
  return groups.map((group) => ({
    name: group.name,
    required: group.minSelections > 0,
    multiple: group.maxSelections > 1,
    options: group.options.map((option) => ({
      name: option.name,
      additionalPrice: option.additionalPriceMinor ? option.additionalPriceMinor / 100 : '',
      available: option.isAvailable,
    })),
  }));
}

export function toOptionGroupsInput(groups: OptionGroupsValues): ProductOptionGroup[] {
  return groups.map((group) => ({
    name: group.name.trim(),
    minSelections: group.required ? 1 : 0,
    maxSelections: group.multiple ? group.options.length : 1,
    options: group.options.map((option) => ({
      name: option.name.trim(),
      additionalPriceMinor: toMinorUnits(toNumber(option.additionalPrice)),
      isAvailable: option.available,
    })),
  }));
}
