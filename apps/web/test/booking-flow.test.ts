import { describe, expect, it } from 'vitest';

import { clampStep, initialStep, previousStep, stepPosition } from '../lib/booking-flow';

describe('etapas da marcação', () => {
  it('entra o mais adiante que a escolha já feita permite', () => {
    const startsAt = '2030-01-10T13:00:00.000Z';
    expect(initialStep({ hasItems: false, date: '2030-01-10', startsAt })).toBe('items');
    expect(initialStep({ hasItems: true, date: '', startsAt })).toBe('day');
    expect(initialStep({ hasItems: true, date: '2030-01-10', startsAt: '' })).toBe('time');
    expect(initialStep({ hasItems: true, date: '2030-01-10', startsAt })).toBe('confirm');
  });

  it('conta cinco só na confirmação de quem veio de Marcar', () => {
    expect(stepPosition('confirm', true)).toEqual({ current: 5, total: 5 });
    expect(stepPosition('confirm', false)).toEqual({ current: 4, total: 4 });
    expect(stepPosition('time', true)).toEqual({ current: 3, total: 4 });
    expect(previousStep('items')).toBeUndefined();
    expect(previousStep('confirm')).toBe('time');
  });

  it('o endereço não leva além do que foi escolhido', () => {
    expect(clampStep('confirm', 'time', 'items')).toBe('time');
    expect(clampStep('day', 'confirm', 'items')).toBe('day');
    expect(clampStep(null, 'confirm', 'time')).toBe('time');
    expect(clampStep('qualquer', 'day', 'items')).toBe('items');
  });
});
