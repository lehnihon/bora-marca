import { Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { type LocationModule, useNearestNeighborhood } from '../../hooks/useNearestNeighborhood';
import { text, theme } from '../../lib/theme';

/**
 * Escolhe o bairro pela posição do aparelho, só quando a pessoa toca no botão e o sistema libera a permissão
 * (apenas durante o uso do app). A posição vai à API somente para achar o bairro: não fica no estado, em
 * armazenamento nem em URL. O módulo nativo é carregado no toque, então um build sem ele cai no fluxo manual.
 */
export function UseMyLocation({
  city,
  onFound,
  loadLocation,
}: {
  readonly city: string;
  readonly onFound: (slug: string) => void;
  /** Injetável nos testes: o Jest não executa `import()` dinâmico sem flag. */
  readonly loadLocation?: () => Promise<LocationModule>;
}) {
  const { state, locate } = useNearestNeighborhood(
    city,
    (found) => {
      onFound(found.slug);
    },
    loadLocation,
  );

  return (
    <View style={{ gap: theme.space[2] }}>
      <Button
        label={state.status === 'locating' ? 'Procurando seu bairro…' : 'Usar minha localização'}
        variant="secondary"
        onPress={() => {
          if (state.status !== 'locating') void locate();
        }}
      />
      <Text style={text.small}>
        Opcional. A posição só é usada para escolher o bairro e não é guardada.
      </Text>
      <View accessibilityLiveRegion="polite" style={{ gap: theme.space[2] }}>
        {state.status === 'found' ? (
          <Notice tone="success" title={`Bairro escolhido: ${state.name}`}>
            Confira abaixo e toque em Buscar.
          </Notice>
        ) : null}
        {state.status === 'none' ? (
          <Notice tone="warning" title="Não foi possível achar o seu bairro">
            A posição está imprecisa ou fora da cidade. Escolha o bairro na lista.
          </Notice>
        ) : null}
        {state.status === 'denied' ? (
          <Notice tone="warning" title="A localização não foi liberada">
            Tudo bem: escolha o bairro na lista.
          </Notice>
        ) : null}
        {state.status === 'error' ? (
          <Notice tone="warning" title="Não foi possível usar a localização agora">
            Escolha o bairro na lista.
          </Notice>
        ) : null}
      </View>
    </View>
  );
}
