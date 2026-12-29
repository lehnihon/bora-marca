'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { useNearestNeighborhood } from '../hooks/useNearestNeighborhood';
import { toast } from '../lib/toast';
import { saveOrigin, takeLocationTurn } from '../lib/viewer-origin-action';

const REMINDER = 'Ative a localização para ver quem está perto de você.';

const permission = async () => {
  try {
    return (await navigator.permissions.query({ name: 'geolocation' })).state;
  } catch {
    return 'prompt' as const;
  }
};

/** Pede a localização no acesso e, se negada, lembra de vez em quando. Não desenha nada. */
export function LocationAccess({ city }: { readonly city: string }) {
  const router = useRouter();
  const started = useRef(false);
  const tapped = useRef(false);
  const { state, locate } = useNearestNeighborhood(city, (found) => {
    void saveOrigin(found.slug).then(() => {
      router.refresh();
    });
  });
  const remind = () => {
    toast.info(REMINDER, {
      label: 'Ativar',
      run: () => {
        tapped.current = true;
        locate();
      },
    });
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void permission().then(async (status) => {
      if (!(await takeLocationTurn(status === 'granted'))) return;
      if (status === 'denied') remind();
      else locate();
    });
  });

  useEffect(() => {
    if (state.status !== 'denied') return;
    if (tapped.current) toast.error('Libere a localização nas permissões do navegador');
    else remind();
    // Só a mudança de estado interessa: o lembrete não pode repetir a cada desenho.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);

  return null;
}
