import type { NotificationPreferences } from '@bora-marca/contracts';
import { z } from 'zod';

export const preferencesFormSchema = z.object({
  push1440: z.boolean(),
  push60: z.boolean(),
  email1440: z.boolean(),
  email60: z.boolean(),
});
export type PreferencesFormValues = z.infer<typeof preferencesFormSchema>;

export function toFormValues({ reminders }: NotificationPreferences): PreferencesFormValues {
  const has = (channel: 'push' | 'email', offset: 1440 | 60) =>
    reminders[channel].enabled && reminders[channel].offsetsMinutes.includes(offset);
  return {
    push1440: has('push', 1440),
    push60: has('push', 60),
    email1440: has('email', 1440),
    email60: has('email', 60),
  };
}

/** Sem nenhuma antecedência marcada, o canal fica desligado. */
function channel(day: boolean, hour: boolean) {
  const offsetsMinutes: (1440 | 60)[] = [
    ...(day ? [1440 as const] : []),
    ...(hour ? [60 as const] : []),
  ];
  return offsetsMinutes.length > 0
    ? { enabled: true, offsetsMinutes }
    : { enabled: false, offsetsMinutes: [1440 as const] };
}

export const toPreferences = (values: PreferencesFormValues): NotificationPreferences => ({
  reminders: {
    push: channel(values.push1440, values.push60),
    email: channel(values.email1440, values.email60),
  },
});
