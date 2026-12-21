import { useBitField } from '@lehnihon/bit-form/react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { theme } from '../../lib/theme';
import { Button } from '../Button';
import { accessibleName, FieldShell } from './FieldShell';

/** Lado maior enviado: mantém o JPEG bem abaixo do limite de 5 MB da API. */
const MAX_SIDE = 2048;

/**
 * Foto da galeria pelo seletor do sistema (não pede permissão). A cópia local é reduzida e salva em
 * JPEG, o que resolve HEIC e orientação e descarta EXIF. O valor do campo é o endereço local.
 */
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
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
      const asset = result.canceled ? undefined : result.assets[0];
      if (!asset) return;
      setBusy(true);
      const context = ImageManipulator.manipulate(asset.uri);
      if (Math.max(asset.width, asset.height) > MAX_SIDE) {
        context.resize(asset.width >= asset.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
      }
      const image = await context.renderAsync();
      const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
      field.setValue(saved.uri);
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
