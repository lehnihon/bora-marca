import {
  createPatternMask,
  maskBRL,
  maskCEP,
  maskInteger,
  maskPhone,
  type BitMask,
} from '@lehnihon/bit-form/mask';

/**
 * Máscaras do kit, todas do Bit Form (ADR 0003). O valor guardado no formulário é o resultado
 * do `parse` da máscara: telefone e CEP só dígitos, valor em reais (número), inteiro, data
 * `DD/MM/AAAA` e hora `HH:MM`. A conversão para o DTO canônico fica em `lib/forms/canonical`.
 *
 * Data usa `createPatternMask` porque, no Bit Form 2.2.35, `maskDate.format` não reformata o
 * próprio valor ISO que o `parse` produz (`2026-12-15` → `20/12/1215`).
 */
export const formMasks = {
  phone: maskPhone,
  cep: maskCEP,
  money: maskBRL,
  integer: maskInteger,
  date: createPatternMask('##/##/####', { saveRaw: true }),
  time: createPatternMask('##:##', { saveRaw: true }),
} as const satisfies Record<string, BitMask>;

export type FormMaskName = keyof typeof formMasks;
