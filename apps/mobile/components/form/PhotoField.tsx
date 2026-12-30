import { useBitField } from '@lehnihon/bit-form/react-native';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { pickPhoto } from '../../lib/photo';
import { theme } from '../../lib/theme';
import { Button } from '../Button';
import { accessibleName, FieldShell } from './FieldShell';

/** Escolha de foto num formulário; o valor do campo é o endereço local da cópia reduzida. */
export function PhotoField({
  name,
  label,
  description,
}: {
  readonly name: string;
  readonly label: string;
  readonly description?: string;
}) {
  const field = useBitField(name);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const uri = typeof field.value === 'string' ? field.value : '';

  async function pick() {
    setFailed(false);
    try {
      const saved = await pickPhoto(() => {
        setBusy(true);
      });
      if (!saved) return;
      field.setValue(saved);
      field.setBlur();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <FieldShell
      name={name}
      label={label}
      description={description}
      error={failed ? 'Não foi possível ler essa foto. Escolha outra.' : field.meta.error}
      touched={failed || field.meta.touched}
    >
      {({ hint }) => (
        <View style={styles.box}>
          {uri ? (
            <Image
              source={{ uri }}
              style={styles.preview}
              accessibilityLabel="Foto escolhida, ainda não enviada"
            />
          ) : null}
          <Button
            label={busy ? 'Preparando a foto…' : uri ? 'Trocar foto' : 'Escolher foto'}
            accessibilityLabel={`${accessibleName(label)}: ${uri ? 'trocar foto' : 'escolher foto'}`}
            {...(hint ? { hint } : {})}
            icon="image-outline"
            variant="secondary"
            onPress={() => {
              if (!busy) void pick();
            }}
          />
        </View>
      )}
    </FieldShell>
  );
}

const styles = StyleSheet.create({
  box: { gap: theme.space[3] },
  preview: { width: '100%', aspectRatio: 4 / 3, borderRadius: theme.radius.md },
});
