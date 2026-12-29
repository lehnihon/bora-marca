import { useBitField } from '@lehnihon/bit-form/react-native';
import { type ReactNode, useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { fonts, text, theme } from '../../lib/theme';
import { Icon } from '../Icon';
import { FieldShell, accessibleName } from './FieldShell';
import { labelOf, type FieldOption } from './options';
import { fieldStyles } from './styles';

interface ChoiceProps {
  readonly name: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly optional?: boolean | undefined;
}

interface ListProps extends ChoiceProps {
  readonly options: readonly FieldOption[];
  readonly placeholder?: string | undefined;
}

/** Até esta quantidade as opções aparecem todas, como rádio. */
const RADIO_MAX = 3;

/** Lista fechada: poucas opções viram rádio; mais que isso abre folha modal, fechável por "Cancelar". */
export function SelectField(props: ListProps) {
  const count = props.options.length;
  if (count === 0 || count > RADIO_MAX) return <ListSelect {...props} />;
  return (
    <RadioGroupField
      name={props.name}
      label={props.label}
      options={props.options}
      {...(props.description ? { description: props.description } : {})}
    />
  );
}

function ListSelect({ name, label, description, optional, options, placeholder }: ListProps) {
  return (
    <PickerField
      name={name}
      label={label}
      description={description}
      optional={optional}
      options={options}
      placeholder={placeholder ?? 'Selecione'}
      searchable={false}
    />
  );
}

/** Lista longa: igual ao select, com busca por texto no topo da folha. */
export function ComboboxField({
  name,
  label,
  description,
  optional,
  options,
  placeholder,
  allowCustom,
  labelHidden,
}: ListProps & {
  readonly labelHidden?: boolean;
  /** Aceita o texto digitado mesmo sem opção correspondente (busca livre). */
  readonly allowCustom?: boolean;
}) {
  return (
    <PickerField
      name={name}
      label={label}
      description={description}
      optional={optional}
      options={options}
      placeholder={placeholder ?? 'Buscar'}
      searchable
      allowCustom={allowCustom}
      labelHidden={labelHidden}
    />
  );
}

function PickerField({
  name,
  label,
  description,
  optional,
  options,
  placeholder,
  searchable,
  allowCustom = false,
  labelHidden,
}: ListProps & {
  readonly labelHidden?: boolean | undefined;
  readonly searchable: boolean;
  readonly placeholder: string;
  readonly allowCustom?: boolean | undefined;
}) {
  const field = useBitField(name);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const value = typeof field.value === 'string' ? field.value : '';
  const selected = labelOf(options, value) || (allowCustom ? value : '');
  const typed = query.trim();
  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('pt-BR');
    return q
      ? options.filter((option) => option.label.toLocaleLowerCase('pt-BR').includes(q))
      : options;
  }, [options, query]);
  const focus = useCallback(() => {
    setOpen(true);
  }, []);
  const close = () => {
    setOpen(false);
    setQuery('');
    field.setBlur();
  };
  return (
    <FieldShell
      name={name}
      label={label}
      description={description}
      optional={optional}
      error={field.meta.error}
      touched={field.meta.touched}
      focus={focus}
      labelHidden={labelHidden}
    >
      {({ visibleError, hint }) => (
        <>
          <Pressable
            testID={`field-${name}`}
            accessibilityRole="button"
            accessibilityLabel={`${accessibleName(label, optional)}: ${selected || 'nenhuma opção escolhida'}`}
            accessibilityHint={hint ?? 'Abre a lista de opções'}
            onPress={() => {
              setOpen(true);
            }}
            style={[
              fieldStyles.control,
              styles.trigger,
              visibleError ? fieldStyles.controlInvalid : null,
            ]}
          >
            <Text style={selected ? text.body : [text.body, styles.placeholder]}>
              {selected || placeholder}
            </Text>
            <Icon name="chevron-down" size={18} color={theme.color.inkSecondary} />
          </Pressable>
          <Modal visible={open} animationType="slide" transparent onRequestClose={close}>
            <View style={styles.backdrop}>
              <View style={styles.sheet} accessibilityViewIsModal>
                <Text style={text.heading} accessibilityRole="header">
                  {label}
                </Text>
                {searchable ? (
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    accessibilityLabel={`Buscar em ${label}`}
                    placeholder={placeholder}
                    placeholderTextColor={theme.color.inkSecondary}
                    autoFocus
                    style={fieldStyles.control}
                  />
                ) : null}
                {allowCustom && (typed || value) ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      field.setValue(typed);
                      close();
                    }}
                    style={styles.option}
                  >
                    <Text style={[text.body, styles.optionCheckedText]}>
                      {typed ? `Buscar por “${typed}”` : 'Limpar a busca'}
                    </Text>
                  </Pressable>
                ) : null}
                <FlatList
                  data={filtered}
                  keyExtractor={(item) => item.value}
                  accessibilityRole="radiogroup"
                  accessibilityLabel={label}
                  ListEmptyComponent={<Text style={text.small}>Nenhuma opção encontrada.</Text>}
                  renderItem={({ item }) => {
                    const checked = item.value === value;
                    return (
                      <Pressable
                        accessibilityRole="radio"
                        accessibilityState={{ checked }}
                        accessibilityLabel={item.label}
                        onPress={() => {
                          field.setValue(item.value);
                          close();
                        }}
                        style={[styles.option, checked ? styles.optionChecked : null]}
                      >
                        <Text style={[text.body, checked ? styles.optionCheckedText : null]}>
                          {item.label}
                        </Text>
                        {checked ? (
                          <Text style={[styles.optionCheckedText, styles.optionMark]}>
                            Selecionado
                          </Text>
                        ) : null}
                      </Pressable>
                    );
                  }}
                />
                <Pressable accessibilityRole="button" onPress={close} style={styles.cancel}>
                  <Text style={text.label}>Cancelar</Text>
                </Pressable>
              </View>
            </View>
          </Modal>
        </>
      )}
    </FieldShell>
  );
}

interface RadioGroupProps extends ChoiceProps {
  readonly options: readonly FieldOption[];
  /** `chips`: opções curtas lado a lado (horários). */
  readonly layout?: 'list' | 'chips';
  /** Desenho ao lado do texto (estrelas); o nome acessível continua sendo o rótulo. */
  readonly renderAdornment?: ((value: string) => ReactNode) | undefined;
}

export function RadioGroupField({
  name,
  label,
  description,
  options,
  layout = 'list',
  renderAdornment,
}: RadioGroupProps) {
  const chips = layout === 'chips';
  const field = useBitField(name);
  const value = typeof field.value === 'string' ? field.value : '';
  return (
    <FieldShell
      name={name}
      label={label}
      description={description}
      error={field.meta.error}
      touched={field.meta.touched}
    >
      {({ hint }) => (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={label}
          accessibilityHint={hint}
          style={chips ? styles.chips : styles.group}
        >
          {options.map((option) => {
            const checked = option.value === value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked }}
                accessibilityLabel={option.label}
                onPress={() => {
                  field.setValue(option.value);
                  field.setBlur();
                }}
                style={[
                  chips ? styles.chip : styles.radioRow,
                  checked ? (chips ? styles.chipChecked : styles.radioRowChecked) : null,
                ]}
              >
                {chips ? null : (
                  <View style={[styles.radio, checked ? styles.radioChecked : null]}>
                    {checked ? <View style={styles.radioDot} /> : null}
                  </View>
                )}
                <Text
                  style={[
                    text.body,
                    chips ? null : styles.radioLabel,
                    chips && checked ? styles.chipLabelChecked : null,
                  ]}
                >
                  {option.label}
                </Text>
                {renderAdornment?.(option.value)}
              </Pressable>
            );
          })}
        </View>
      )}
    </FieldShell>
  );
}

export function CheckboxField({ name, label, description }: ChoiceProps) {
  const field = useBitField(name);
  const checked = field.value === true;
  return (
    <FieldShell
      name={name}
      label={label}
      description={description}
      inlineLabel
      error={field.meta.error}
      touched={field.meta.touched}
    >
      {({ hint }) => (
        <Pressable
          testID={`field-${name}`}
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          accessibilityLabel={label}
          accessibilityHint={hint}
          onPress={() => {
            field.setValue(!checked);
            field.setBlur();
          }}
          style={styles.choice}
        >
          <View style={[styles.box, checked ? styles.boxChecked : null]}>
            {checked ? <Icon name="checkmark" size={16} color={theme.color.inverse} /> : null}
          </View>
          <Text
            style={[text.body, styles.choiceLabel]}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            {label}
          </Text>
        </Pressable>
      )}
    </FieldShell>
  );
}

export function SwitchField({ name, label, description }: ChoiceProps) {
  const field = useBitField(name);
  const checked = field.value === true;
  return (
    <FieldShell
      name={name}
      label={label}
      description={description}
      error={field.meta.error}
      touched={field.meta.touched}
    >
      {({ hint }) => (
        <View style={styles.switchRow}>
          <Text style={text.body} accessibilityElementsHidden importantForAccessibility="no">
            {checked ? 'Ligado' : 'Desligado'}
          </Text>
          <Switch
            testID={`field-${name}`}
            value={checked}
            onValueChange={(next) => {
              field.setValue(next);
              field.setBlur();
            }}
            accessibilityLabel={label}
            accessibilityHint={hint}
            trackColor={{ true: theme.color.action, false: theme.color.borderStrong }}
            thumbColor={theme.color.raised}
          />
        </View>
      )}
    </FieldShell>
  );
}

const styles = StyleSheet.create({
  trigger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  placeholder: { color: theme.color.inkSecondary },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(23, 32, 29, 0.4)' },
  sheet: {
    maxHeight: '80%',
    gap: theme.space[3],
    padding: theme.space[5],
    backgroundColor: theme.color.raised,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
  },
  // Coluna: rótulo longo (fuso horário) ou fonte ampliada nunca espreme nem corta a marca
  // "Selecionado", que fica abaixo do rótulo.
  option: {
    minHeight: theme.target.minSize,
    justifyContent: 'center',
    paddingHorizontal: theme.space[3],
    paddingVertical: theme.space[2],
    borderRadius: theme.radius.sm,
  },
  optionChecked: { backgroundColor: theme.color.subtle },
  optionCheckedText: { fontFamily: fonts.bodySemibold, color: theme.color.brandPrimary },
  optionMark: { fontSize: theme.fontSize.sm.size, lineHeight: theme.fontSize.sm.lineHeight },
  cancel: {
    minHeight: theme.target.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.sm,
  },
  group: { gap: theme.space[2] },
  radioRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    paddingHorizontal: theme.space[3],
    paddingVertical: theme.space[2],
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.raised,
  },
  radioRowChecked: { borderColor: theme.color.brandPrimary, borderWidth: 2 },
  radioLabel: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
  chip: {
    minHeight: theme.target.minSize,
    minWidth: 84,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space[3],
    borderWidth: 1,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.raised,
  },
  chipChecked: { backgroundColor: theme.color.brandPrimary, borderColor: theme.color.brandPrimary },
  chipLabelChecked: { color: theme.color.inverse, fontFamily: fonts.bodySemibold },
  choice: {
    minHeight: theme.target.minSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
  },
  choiceLabel: { flex: 1 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.color.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioChecked: { borderColor: theme.color.brandPrimary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: theme.color.brandPrimary },
  box: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: theme.color.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: { backgroundColor: theme.color.brandPrimary, borderColor: theme.color.brandPrimary },
  switchRow: {
    minHeight: theme.target.minSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
