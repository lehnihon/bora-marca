import * as SecureStore from 'expo-secure-store';

/** Só o bairro mais próximo fica no aparelho, nunca a posição. */
const KEY = 'viewer_neighborhood';

export async function loadOrigin(): Promise<string | null> {
  try {
    return (await SecureStore.getItemAsync(KEY)) || null;
  } catch {
    return null;
  }
}

export async function saveOrigin(slug: string | null): Promise<void> {
  if (slug) await SecureStore.setItemAsync(KEY, slug);
  else await SecureStore.deleteItemAsync(KEY);
}

/** Acrescenta `from` ao caminho quando a pessoa informou de onde está. */
export async function withOrigin(path: string): Promise<string> {
  const slug = await loadOrigin();
  if (!slug) return path;
  return `${path}${path.includes('?') ? '&' : '?'}from=${encodeURIComponent(slug)}`;
}
