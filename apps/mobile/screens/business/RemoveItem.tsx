import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { describeApiError } from '../../lib/api/errors';
import { text, theme } from '../../lib/theme';

/** Remoção em dois passos. */
export function RemoveItem({
  name,
  label,
  onRemove,
}: {
  readonly name: string;
  readonly label: string;
  readonly onRemove: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setError(null);
    try {
      await onRemove();
    } catch (caught) {
      setError(describeApiError(caught));
    }
  }

  return (
    <View style={{ gap: theme.space[3] }}>
      {error ? <Notice tone="error" live="assertive" title={error} /> : null}
      {confirming ? (
        <>
          <Text style={text.body}>Remover “{name}” do seu catálogo?</Text>
          <Button label="Confirmar remoção" variant="danger" onPress={() => void confirm()} />
          <Button
            label="Cancelar"
            variant="secondary"
            onPress={() => {
              setConfirming(false);
            }}
          />
        </>
      ) : (
        <Button
          label={label}
          variant="danger"
          onPress={() => {
            setConfirming(true);
          }}
        />
      )}
    </View>
  );
}
