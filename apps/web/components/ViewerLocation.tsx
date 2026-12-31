'use client';

import { useRouter } from 'next/navigation';

import { useNearestNeighborhood } from '../hooks/useNearestNeighborhood';
import { saveOrigin } from '../lib/viewer-origin-action';
import { dangerButton } from './danger-class';

const link =
  'inline-flex min-h-11 cursor-pointer items-center rounded-sm font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

const PROBLEM = {
  none: 'A posição está imprecisa ou fora da cidade.',
  denied: 'A localização não foi liberada.',
  error: 'Não foi possível consultar agora.',
} as const;

/** Liga a distância aproximada nas listas e no perfil. Opcional e reversível. */
export function ViewerLocation({
  city,
  active,
}: {
  readonly city: string;
  readonly active: boolean;
}) {
  const router = useRouter();
  const { state, locate } = useNearestNeighborhood(city, (found) => {
    void saveOrigin(found.slug).then(() => {
      router.refresh();
    });
  });
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-x-4">
        {active ? (
          <>
            <p className="text-sm text-ink-secondary">Distâncias a partir do seu bairro.</p>
            <button
              type="button"
              className={dangerButton}
              onClick={() => {
                void saveOrigin(null).then(() => {
                  router.refresh();
                });
              }}
            >
              Apagar localização
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={link}
              disabled={state.status === 'locating'}
              onClick={locate}
            >
              {state.status === 'locating' ? 'Procurando seu bairro…' : 'Usar minha localização'}
            </button>
            <p className="text-sm text-ink-secondary">
              Para ver a distância. Só o bairro fica no aparelho.
            </p>
          </>
        )}
      </div>
      <p role="status" className="text-sm text-ink-secondary">
        {state.status in PROBLEM ? PROBLEM[state.status as keyof typeof PROBLEM] : null}
      </p>
    </div>
  );
}
