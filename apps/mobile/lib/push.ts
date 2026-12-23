import { deviceTokenSchema } from '@bora-marca/contracts';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { api } from './api/client';
import { AUTH_STORAGE_PREFIX } from './env';

const DEVICE_KEY = `${AUTH_STORAGE_PREFIX}_push_device`;

/** Sem o projeto EAS não há token da Expo: nada é pedido à pessoa (TASK-034). */
function projectId(): string | null {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? null;
}

/** `ask` é oferecer o botão; `granted` é registrar direto; `off` não faz nada. */
export async function pushStatus(): Promise<'ask' | 'granted' | 'off'> {
  if (!projectId()) return 'off';
  const permission = await Notifications.getPermissionsAsync();
  if (permission.granted) return 'granted';
  return permission.canAskAgain ? 'ask' : 'off';
}

/** Registra este aparelho para a conta atual; repetir só atualiza o mesmo registro. */
export async function registerDevice(): Promise<void> {
  const id = projectId();
  if (!id) return;
  try {
    const token = await Notifications.getExpoPushTokenAsync({ projectId: id });
    const saved = await api.request('/me/device-tokens', deviceTokenSchema, {
      method: 'POST',
      body: { platform: Platform.OS, token: token.data, deviceName: null },
    });
    await SecureStore.setItemAsync(DEVICE_KEY, saved.id);
  } catch {
    // Sem rede ou sem credencial de push no build: a área de alertas continua valendo.
  }
}

export async function enablePush(): Promise<void> {
  // No Android o canal precisa existir antes do pedido de permissão.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Avisos',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const permission = await Notifications.requestPermissionsAsync();
  if (permission.granted) await registerDevice();
}

/** Antes de sair da conta: este aparelho deixa de receber os avisos dela. */
export async function unregisterDevice(): Promise<void> {
  try {
    const id = await SecureStore.getItemAsync(DEVICE_KEY);
    if (!id) return;
    await api.request(`/me/device-tokens/${id}`, deviceTokenSchema, { method: 'DELETE' });
    await SecureStore.deleteItemAsync(DEVICE_KEY);
  } catch {
    // Sem rede: o registro passa para quem entrar depois neste aparelho.
  }
}
