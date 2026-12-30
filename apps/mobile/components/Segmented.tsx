import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, theme } from '../lib/theme';

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly value: T;
  readonly onChange: (value: T) => void;
}) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={styles.track}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              onChange(option.value);
            }}
            style={[styles.item, selected ? styles.selected : null]}
          >
            <Text style={[styles.label, selected ? styles.selectedLabel : null]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    gap: theme.space[1],
    padding: theme.space[1],
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.subtle,
  },
  item: {
    // Divide a sobra a partir do tamanho do texto: o rótulo maior não quebra linha.
    flexGrow: 1,
    flexShrink: 1,
    minHeight: theme.target.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.space[2],
  },
  selected: { backgroundColor: theme.color.raised },
  label: {
    fontFamily: fonts.bodySemibold,
    fontSize: theme.fontSize.sm.size,
    color: theme.color.inkSecondary,
    textAlign: 'center',
  },
  selectedLabel: { color: theme.color.ink },
});
