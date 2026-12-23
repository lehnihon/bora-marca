import { type AccountType, meResponseSchema } from '@bora-marca/contracts';

import { api } from '../lib/api/client';
import { authClient } from '../lib/auth/client';
import { useResource } from './useResource';

/** Cliente ou profissional (ADR 0026); `guest` sem sessão, `loading` enquanto confere. */
export function useAccountType(): AccountType | 'guest' | 'loading' {
  const session = authClient.useSession();
  const userId = session.data?.user.id;
  const { resource } = useResource(`account-type:${userId ?? ''}`, async () =>
    userId ? (await api.request('/me', meResponseSchema)).accountType : ('guest' as const),
  );
  if (session.isPending) return 'loading';
  if (!userId) return 'guest';
  if (resource.status === 'loading') return 'loading';
  // Sem resposta, segue como cliente: o servidor continua recusando o que não couber.
  return resource.status === 'ready' ? resource.data : 'customer';
}
