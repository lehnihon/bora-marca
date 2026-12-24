import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { describeApiError } from '../../lib/api/errors';
import { text, theme } from '../../lib/theme';
import { toast } from '../../lib/toast';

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

  async function confirm() {
    try {
      await onRemove();
      toast.success(`“${name}” removido`);
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }

  return (
    <View style={{ gap: theme.space[3] }}>
      {confirming ? (
        <>
          <Text style={text.body}>Remover “{name}” do seu catálogo?</Text>
          <Button label="Confirmar remoção" variant="danger" onPress={() => confirm()} />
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
