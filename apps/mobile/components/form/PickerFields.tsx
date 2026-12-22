import DateTimePicker from '@react-native-community/datetimepicker';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { useCallback, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { toDisplayDate, toDisplayTime, toIsoDate } from '../../lib/forms/canonical';
import { text, theme } from '../../lib/theme';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { accessibleName, FieldShell } from './FieldShell';
import { fieldStyles } from './styles';

interface PickerProps {
  readonly name: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly optional?: boolean | undefined;
}

/** Data pelo calendário do sistema. O valor do formulário continua `DD/MM/AAAA`. */
export function DateField({
  minimumDate,
  maximumDate,
  ...props
}: PickerProps & {
  /** Padrão: hoje. */
  readonly minimumDate?: Date;
  readonly maximumDate?: Date;
}) {
  return (
    <NativePickerField
      {...props}
      mode="date"
      minimumDate={minimumDate ?? new Date()}
      maximumDate={maximumDate}
    />
  );
}

/** Hora pelo relógio do sistema, em 24 horas. O valor do formulário continua `HH:MM`. */
export function TimeField(props: PickerProps) {
  return <NativePickerField {...props} mode="time" />;
}

function initialDate(mode: 'date' | 'time', value: string, minimumDate: Date | undefined): Date {
  if (mode === 'date') {
    const iso = toIsoDate(value);
    return iso ? new Date(`${iso}T12:00:00`) : (minimumDate ?? new Date());
  }
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  const date = new Date();
  date.setHours(match ? Number(match[1]) : 9, match ? Number(match[2]) : 0, 0, 0);
  return date;
}

function NativePickerField({
  name,
  label,
  description,
  optional,
  mode,
  minimumDate,
  maximumDate,
}: PickerProps & {
  readonly mode: 'date' | 'time';
  readonly minimumDate?: Date | undefined;
  readonly maximumDate?: Date | undefined;
}) {
  const field = useBitField(name);
  const [open, setOpen] = useState(false);
  const value = field.displayValue;
  const focus = useCallback(() => {
    setOpen(true);
  }, []);
  const close = () => {
    setOpen(false);
    field.setBlur();
  };
  const choose = (date: Date) => {
    field.onChangeText(mode === 'date' ? toDisplayDate(date) : toDisplayTime(date));
  };
  const empty = mode === 'date' ? 'Escolher data' : 'Escolher hora';
  // No Android o seletor é um diálogo do sistema; no iOS vai numa folha com "Concluir".
  const picker = (
    <DateTimePicker
      testID={`picker-${name}`}
      mode={mode}
      is24Hour
      locale="pt-BR"
      display={Platform.OS === 'ios' ? (mode === 'date' ? 'inline' : 'spinner') : 'default'}
      value={initialDate(mode, value, minimumDate)}
      {...(minimumDate ? { minimumDate } : {})}
      {...(maximumDate ? { maximumDate } : {})}
      onValueChange={(_event, date) => {
        choose(date);
        if (Platform.OS !== 'ios') close();
      }}
      onDismiss={close}
    />
  );
  return (
    <FieldShell
      name={name}
      label={label}
      description={description}
      optional={optional}
      error={field.meta.error}
      touched={field.meta.touched}
      focus={focus}
    >
      {({ visibleError, hint }) => (
        <>
          <Pressable
            testID={`field-${name}`}
            accessibilityRole="button"
            accessibilityLabel={`${accessibleName(label, optional)}: ${value || 'não escolhida'}`}
            accessibilityHint={hint ?? (mode === 'date' ? 'Abre o calendário' : 'Abre o relógio')}
            onPress={focus}
            style={[
              fieldStyles.control,
              styles.trigger,
              visibleError ? fieldStyles.controlInvalid : null,
            ]}
          >
            <Icon
              name={mode === 'date' ? 'calendar-outline' : 'time-outline'}
              color={theme.color.brandPrimary}
            />
            <Text style={[text.body, value ? null : styles.placeholder]}>{value || empty}</Text>
          </Pressable>
          {optional && value ? (
            <Button
              label="Limpar"
              accessibilityLabel={`Limpar ${label}`}
              variant="text"
              compact
              onPress={() => {
                field.onChangeText('');
                field.setBlur();
              }}
            />
          ) : null}
          {open && Platform.OS !== 'ios' ? picker : null}
          {Platform.OS === 'ios' ? (
            <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
              <View style={styles.backdrop}>
                <View style={styles.sheet} accessibilityViewIsModal>
                  {open ? picker : null}
                  <Button label="Concluir" onPress={close} />
                </View>
              </View>
            </Modal>
          ) : null}
        </>
      )}
    </FieldShell>
  );
}

const styles = StyleSheet.create({
  trigger: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  placeholder: { color: theme.color.inkSecondary },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(23, 32, 29, 0.4)' },
  sheet: {
    gap: theme.space[3],
    padding: theme.space[5],
    backgroundColor: theme.color.raised,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
  },
});
