import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { useNearestNeighborhood } from '../hooks/useNearestNeighborhood';
import { text, theme } from '../lib/theme';
import { loadOrigin, saveOrigin } from '../lib/viewer-origin';
import { Button } from './Button';

const PROBLEM = {
  none: 'A posição está imprecisa ou fora da cidade.',
  denied: 'A localização não foi liberada.',
  error: 'Não foi possível consultar agora.',
} as const;

/** Liga a distância aproximada nas listas e no perfil. Opcional e reversível. */
export function ViewerLocation({
  city,
  onChange,
}: {
  readonly city: string;
  /** Recarrega a lista com a nova origem. */
  readonly onChange: () => void;
}) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    void loadOrigin().then((slug) => {
      setActive(slug !== null);
    });
  }, []);
  const keep = (slug: string | null) => {
    void saveOrigin(slug).then(() => {
      setActive(slug !== null);
      onChange();
    });
  };
  const { state, locate } = useNearestNeighborhood(city, (found) => {
    keep(found.slug);
  });
  return (
    <View style={{ gap: theme.space[1], alignItems: 'flex-start' }}>
      {active ? (
        <>
          <Text style={text.small}>Distâncias a partir do seu bairro.</Text>
          <Button
            label="Apagar localização"
            variant="danger"
            compact
            onPress={() => {
              keep(null);
            }}
          />
        </>
      ) : (
        <>
          <Button
            label={
              state.status === 'locating' ? 'Procurando seu bairro…' : 'Usar minha localização'
            }
            variant="text"
            compact
            onPress={() => {
              if (state.status !== 'locating') void locate();
            }}
          />
          <Text style={text.small}>Para ver a distância. Só o bairro fica no aparelho.</Text>
        </>
      )}
      {state.status in PROBLEM ? (
        <Text style={text.small} accessibilityLiveRegion="polite">
          {PROBLEM[state.status as keyof typeof PROBLEM]}
        </Text>
      ) : null}
    </View>
  );
}
