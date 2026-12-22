import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, text, theme } from '../lib/theme';
import { Icon, type IconName } from './Icon';

const ICONS: readonly (readonly [RegExp, IconName])[] = [
  [/cabel|barb|salao/, 'cut-outline'],
  [/eletric/, 'flash-outline'],
  [/encan|hidrau/, 'water-outline'],
  [/pint/, 'color-palette-outline'],
  [/bol|doce|comida|confeit/, 'restaurant-outline'],
  [/costur|atelie|roupa/, 'shirt-outline'],
];

/** Categorias em blocos com ícone; o nome é o texto, o ícone é apoio. */
export function CategoryTiles({
  label,
  options,
  value = null,
  onChange,
}: {
  readonly label: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly value?: string | null;
  readonly onChange: (value: string) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.row}>
      {options.map((option) => {
        const checked = option.value === value;
        const icon = ICONS.find(([match]) => match.test(option.value))?.[1] ?? 'construct-outline';
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked }}
            accessibilityLabel={option.label}
            onPress={() => {
              onChange(option.value);
            }}
            style={[styles.tile, checked ? styles.checked : null]}
          >
            <Icon name={icon} size={24} color={checked ? theme.color.inverse : theme.color.ink} />
            <Text style={[styles.label, checked ? styles.checkedLabel : null]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
  tile: {
    width: '31%',
    flexGrow: 0,
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space[2],
    padding: theme.space[2],
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.color.raised,
  },
  checked: { backgroundColor: theme.color.brandPrimary, borderColor: theme.color.brandPrimary },
  label: {
    ...text.small,
    color: theme.color.ink,
    fontFamily: fonts.bodySemibold,
    textAlign: 'center',
  },
  checkedLabel: { color: theme.color.inverse },
});
