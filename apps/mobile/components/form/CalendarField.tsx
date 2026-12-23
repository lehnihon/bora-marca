import { useBitField } from '@lehnihon/bit-form/react-native';

import { Calendar } from '../Calendar';
import { FieldShell } from './FieldShell';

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
  return (
    <FieldShell name={name} label={label} error={field.meta.error} touched={field.meta.touched}>
      {() => (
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
      )}
    </FieldShell>
  );
}
