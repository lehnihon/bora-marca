import { notificationPreferencesSchema } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import { toFormValues, toPreferences } from '../screens/notifications/preferences-form';

describe('preferências de lembrete', () => {
  it('ida e volta, e canal sem antecedência fica desligado', () => {
    const values = { push1440: false, push60: true, email1440: false, email60: false };
    const dto = toPreferences(values);
    expect(notificationPreferencesSchema.safeParse(dto).success).toBe(true);
    expect(dto.reminders.email.enabled).toBe(false);
    expect(toFormValues(dto)).toEqual(values);
  });
});
