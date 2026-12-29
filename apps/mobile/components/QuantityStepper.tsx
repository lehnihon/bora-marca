import { CART_MAX_QUANTITY } from '@bora-marca/contracts';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';

/** Contador de unidades; o nome do item vai nos rótulos para o leitor de tela. */
export function QuantityStepper({
  name,
  value,
  onChange,
}: {
  readonly name: string;
  readonly value: number;
  readonly onChange: (value: number) => void;
}) {
  return (
    <View style={styles.row}>
      {value > 0 ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Tirar uma unidade de ${name}`}
            onPress={() => {
              onChange(value - 1);
            }}
            style={styles.button}
          >
            <Text style={styles.mark}>−</Text>
          </Pressable>
          <Text
            style={[text.label, styles.value]}
            accessibilityLiveRegion="polite"
            accessibilityLabel={`${name}: ${String(value)}`}
          >
            {value}
          </Text>
        </>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Adicionar ${name}`}
        disabled={value >= CART_MAX_QUANTITY}
        onPress={() => {
          onChange(value + 1);
        }}
        style={[styles.button, styles.add]}
      >
        <Text style={[styles.mark, styles.addMark]}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space[1] },
  button: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    borderRadius: theme.target.minSize / 2,
    borderWidth: 2,
    borderColor: theme.color.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  add: { borderColor: theme.color.brandPrimary },
  mark: { fontSize: 22, lineHeight: 26, color: theme.color.ink },
  addMark: { color: theme.color.brandPrimary },
  value: { minWidth: 24, textAlign: 'center' },
});
