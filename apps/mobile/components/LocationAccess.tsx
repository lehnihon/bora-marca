import { useEffect, useRef } from 'react';
import { Linking } from 'react-native';

import { type LocationModule, useNearestNeighborhood } from '../hooks/useNearestNeighborhood';
import { toast } from '../lib/toast';
import { saveOrigin, takeLocationTurn } from '../lib/viewer-origin';

const REMINDER = 'Ative a localização para ver quem está perto de você.';
const loadNative = () => import('expo-location');

/** Pede a localização no acesso e, se negada, lembra de vez em quando. Não desenha nada. */
export function LocationAccess({
  city,
  onFound,
  loadLocation = loadNative,
}: {
  readonly city: string;
  /** Recarrega a tela com a nova origem. */
  readonly onFound: () => void;
  /** Injetável nos testes: o Jest não executa `import()` dinâmico sem flag. */
  readonly loadLocation?: () => Promise<LocationModule>;
}) {
  const started = useRef(false);
  const { state, locate } = useNearestNeighborhood(
    city,
    (found) => {
      void saveOrigin(found.slug).then(onFound);
    },
    loadLocation,
  );

  /** Sem poder perguntar de novo, o caminho é abrir os ajustes do aparelho. */
  const remind = (canAskAgain: boolean) => {
    toast.info(REMINDER, {
      label: 'Ativar',
      run: () => {
        if (canAskAgain) void locate();
        else void Linking.openSettings();
      },
    });
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      try {
        const permission = await (await loadLocation()).getForegroundPermissionsAsync();
        if (!(await takeLocationTurn(permission.granted))) return;
        const status: string = permission.status;
        // Ainda dá para perguntar e nunca foi negada: o sistema mostra o pedido.
        if (permission.granted || (permission.canAskAgain && status !== 'denied')) {
          await locate();
        } else remind(permission.canAskAgain);
      } catch {
        // Build sem o módulo nativo: a tela segue sem localização.
      }
    })();
  });

  useEffect(() => {
    if (state.status === 'denied') remind(false);
    // Só a mudança de estado interessa: o lembrete não pode repetir a cada desenho.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);

  return null;
}
