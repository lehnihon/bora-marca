import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { enablePush, pushStatus } from '../lib/push';
import { text } from '../lib/theme';
import { Button } from './Button';
import { Card } from './Card';

/** Explica para que serve antes de o sistema pedir a permissão. */
export function PushPrompt({ reason }: { readonly reason: string }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    let active = true;
    void pushStatus().then((status) => {
      if (active) setAsk(status === 'ask');
    });
    return () => {
      active = false;
    };
  }, []);
  if (!ask) return null;
  return (
    <Card>
      <Text style={text.heading}>Receber avisos no celular?</Text>
      <Text style={text.body}>{reason}</Text>
      <Button
        label="Ativar avisos"
        onPress={() => {
          setAsk(false);
          void enablePush();
        }}
      />
    </Card>
  );
}
