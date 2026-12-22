import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, text, theme } from '../lib/theme';

/** Escolha única em botões lado a lado, para navegar entre opções (não é campo de formulário). */
export function Chips({
  label,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly value: string | null;
  readonly onChange: (value: string) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.row}>
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked }}
            accessibilityLabel={option.label}
            onPress={() => {
              onChange(option.value);
            }}
            style={[styles.chip, checked ? styles.checked : null]}
          >
            <Text style={[text.body, styles.center, checked ? styles.checkedLabel : null]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
  chip: {
    minHeight: theme.target.minSize,
    minWidth: 68,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space[3],
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.raised,
  },
  checked: { backgroundColor: theme.color.brandPrimary, borderColor: theme.color.brandPrimary },
  center: { textAlign: 'center' },
  checkedLabel: { color: theme.color.inverse, fontFamily: fonts.bodySemibold },
});
