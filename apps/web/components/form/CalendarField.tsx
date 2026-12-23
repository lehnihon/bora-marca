'use client';

import { useBitField } from '@lehnihon/bit-form/react';
import { useEffect } from 'react';

import { Calendar } from '../Calendar';
import { useFormUi } from './form-context';

/** Campo de data que só aceita dia com horário livre; o valor é a data ISO. */
export function CalendarField({
  name,
  label,
  today,
  loadKey,
  loadDays,
  onPicked,
}: {
  readonly name: string;
  readonly label: string;
  readonly today: string;
  readonly loadKey: string;
  readonly loadDays: (from: string, to: string) => Promise<readonly string[]>;
  readonly onPicked?: (date: string) => void;
}) {
  const field = useBitField(name);
  const value = typeof field.value === 'string' ? field.value : '';
  const { submitted, registerLabel } = useFormUi();
  useEffect(() => {
    registerLabel(name, label);
  }, [name, label, registerLabel]);
  const error = field.meta.touched || submitted ? field.meta.error : undefined;
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="font-semibold text-ink">{label}</legend>
      <Calendar
        today={today}
        value={value || null}
        loadKey={loadKey}
        loadDays={loadDays}
        onSelect={(date) => {
          field.setValue(date);
          field.setBlur();
          onPicked?.(date);
        }}
      />
      {error ? <p className="text-sm font-semibold text-error">{error}</p> : null}
    </fieldset>
  );
}
