import * as SecureStore from 'expo-secure-store';

const KEY = 'bora-marca.default-business';

/** Negócio que abre ao entrar; vale neste aparelho. Sem leitura, abre o primeiro da lista. */
export async function readDefaultBusiness(): Promise<string | null> {
  try {
    return (await SecureStore.getItemAsync(KEY)) || null;
  } catch {
    return null;
  }
}

export async function saveDefaultBusiness(businessId: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, businessId);
  } catch {
    // Sem gravar, a troca vale só agora.
  }
}
