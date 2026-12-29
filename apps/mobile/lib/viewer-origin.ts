import * as SecureStore from 'expo-secure-store';

/** Só o bairro mais próximo fica no aparelho, nunca a posição. */
const KEY = 'viewer_neighborhood';
const OFF_KEY = 'viewer_location_off';
const ASKED_KEY = 'viewer_location_asked';
const EVERY_MS = 3 * 24 * 60 * 60 * 1000;

export async function loadOrigin(): Promise<string | null> {
  try {
    return (await SecureStore.getItemAsync(KEY)) || null;
  } catch {
    return null;
  }
}

export async function saveOrigin(slug: string | null): Promise<void> {
  if (slug) {
    await SecureStore.deleteItemAsync(OFF_KEY);
    await SecureStore.setItemAsync(KEY, slug);
    return;
  }
  // Quem apagou não é perguntado de novo sozinho.
  await SecureStore.setItemAsync(OFF_KEY, '1');
  await SecureStore.deleteItemAsync(KEY);
}

/**
 * Se é hora de pedir a localização sozinho. Com a permissão já dada, sempre; sem ela, no máximo uma vez a
 * cada 3 dias; nunca depois de a pessoa apagar.
 */
export async function takeLocationTurn(granted: boolean, now = Date.now()): Promise<boolean> {
  if (await SecureStore.getItemAsync(OFF_KEY)) return false;
  if (granted) return true;
  if (now - Number((await SecureStore.getItemAsync(ASKED_KEY)) ?? 0) < EVERY_MS) return false;
  await SecureStore.setItemAsync(ASKED_KEY, String(now));
  return true;
}

/** Acrescenta `from` ao caminho quando a pessoa informou de onde está. */
export async function withOrigin(path: string): Promise<string> {
  const slug = await loadOrigin();
  if (!slug) return path;
  return `${path}${path.includes('?') ? '&' : '?'}from=${encodeURIComponent(slug)}`;
}
