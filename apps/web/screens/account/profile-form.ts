import type { UpdateUserProfileRequest, UserProfile } from '@bora-marca/contracts';
import { z } from 'zod';

import type { FieldOption } from '../../components/form';
import { fromPhoneE164, toPhoneE164 } from '../../lib/forms/canonical';

/** Fusos IANA do Brasil; o fuso atual do perfil entra na lista se estiver fora dela. */
export const brazilTimezones: readonly FieldOption[] = [
  { value: 'America/Sao_Paulo', label: 'Brasília (São Paulo, Rio, Minas, Sul, Nordeste)' },
  { value: 'America/Manaus', label: 'Amazonas (Manaus)' },
  { value: 'America/Cuiaba', label: 'Mato Grosso (Cuiabá)' },
  { value: 'America/Campo_Grande', label: 'Mato Grosso do Sul (Campo Grande)' },
  { value: 'America/Porto_Velho', label: 'Rondônia (Porto Velho)' },
  { value: 'America/Boa_Vista', label: 'Roraima (Boa Vista)' },
  { value: 'America/Rio_Branco', label: 'Acre (Rio Branco)' },
  { value: 'America/Noronha', label: 'Fernando de Noronha' },
];

export function timezoneOptions(current: string): readonly FieldOption[] {
  return brazilTimezones.some((option) => option.value === current)
    ? brazilTimezones
    : [...brazilTimezones, { value: current, label: current }];
}

const time = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Use o formato HH:MM, entre 00:00 e 23:59.');

/** Schema visual do perfil. O servidor revalida com `updateUserProfileRequestSchema`. */
export const profileFormSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, 'Informe seu nome.')
      .max(80, 'Use no máximo 80 caracteres.'),
    phone: z.string().regex(/^(?:\d{10,11})?$/, 'Informe DDD e número, com 10 ou 11 dígitos.'),
    timezone: z.string().min(1, 'Escolha seu fuso horário.'),
    quietHoursStartLocal: time,
    quietHoursEndLocal: time,
  })
  .refine((value) => value.quietHoursStartLocal !== value.quietHoursEndLocal, {
    path: ['quietHoursEndLocal'],
    error: 'O fim precisa ser diferente do início.',
  });

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

/** Campos do formulário e paths do DTO que diferem do nome do campo. */
export const profileFormFields = [
  'displayName',
  'phone',
  'timezone',
  'quietHoursStartLocal',
  'quietHoursEndLocal',
] as const;
export const profilePathMap = { phoneE164: 'phone' } as const;

export function toProfileFormValues(profile: UserProfile): ProfileFormValues {
  return {
    displayName: profile.displayName,
    phone: fromPhoneE164(profile.phoneE164),
    timezone: profile.timezone,
    quietHoursStartLocal: profile.quietHoursStartLocal,
    quietHoursEndLocal: profile.quietHoursEndLocal,
  };
}

/** Valores do formulário → DTO canônico (telefone E.164, horários HH:MM). */
export function toUpdateProfileRequest(values: ProfileFormValues): UpdateUserProfileRequest {
  return {
    displayName: values.displayName.trim(),
    phoneE164: toPhoneE164(values.phone),
    timezone: values.timezone,
    quietHoursStartLocal: values.quietHoursStartLocal,
    quietHoursEndLocal: values.quietHoursEndLocal,
  };
}
