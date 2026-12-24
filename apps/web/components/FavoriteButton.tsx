'use client';

import { favoriteListSchema } from '@bora-marca/contracts';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { api } from '../lib/api/client';
import { cn } from '../lib/cn';
import { HeartIcon } from './icons';
import { ActionButton } from '../components/ActionButton';

export function FavoriteButton({
  businessId,
  name,
  initial,
}: {
  readonly businessId: string;
  readonly name: string;
  readonly initial: boolean;
}) {
  const router = useRouter();
  const [favorite, setFavorite] = useState(initial);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    const next = !favorite;
    setFavorite(next);
    setFailed(false);
    try {
      await api.request(`/me/favorites/${businessId}`, favoriteListSchema, {
        method: next ? 'PUT' : 'DELETE',
      });
      router.refresh();
    } catch {
      setFavorite(!next);
      setFailed(true);
    }
  }

  return (
    <span className="flex flex-col items-end">
      <ActionButton
        aria-pressed={favorite}
        aria-label={`Favoritar ${name}`}
        onClick={() => toggle()}
        className={cn(
          'flex size-11 items-center justify-center rounded-full hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
          favorite ? 'text-error' : 'text-ink-secondary',
        )}
      >
        <HeartIcon filled={favorite} />
      </ActionButton>
      {failed ? (
        <span role="alert" className="text-sm text-error">
          Não foi possível salvar.
        </span>
      ) : null}
    </span>
  );
}
