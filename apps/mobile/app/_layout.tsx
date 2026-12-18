import '../lib/platform/window-events';
// Só os pesos usados (BRAND.md §5); o índice do pacote embutiria a família inteira.
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Sora_600SemiBold } from '@expo-google-fonts/sora/600SemiBold';
import { Sora_700Bold } from '@expo-google-fonts/sora/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { fonts, theme } from '../lib/theme';

/** Raiz: fontes da marca (OFL-1.1, empacotadas no app) e pilha nativa com abas + telas de conta. */
export default function RootLayout() {
  const [loaded, error] = useFonts({
    Sora_600SemiBold,
    Sora_700Bold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });
  // Sem fonte (falha de carregamento) o app segue com a fonte do sistema, nunca trava.
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.color.raised },
          headerTintColor: theme.color.ink,
          headerTitleStyle: { fontFamily: fonts.brandSemibold },
          contentStyle: { backgroundColor: theme.color.canvas },
          headerBackTitle: 'Voltar',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="sign-in" options={{ title: 'Entrar' }} />
        <Stack.Screen name="sign-up" options={{ title: 'Criar conta' }} />
        <Stack.Screen name="appointments/[appointmentId]" options={{ title: 'Horário' }} />
        <Stack.Screen name="requests/index" options={{ title: 'Pedidos de orçamento' }} />
        <Stack.Screen name="requests/new" options={{ title: 'Pedir orçamentos' }} />
        <Stack.Screen name="requests/[requestId]" options={{ title: 'Pedido' }} />
        <Stack.Screen name="opportunities/[businessId]" options={{ title: 'Oportunidades' }} />
        <Stack.Screen name="agenda/[businessId]" options={{ title: 'Agenda' }} />
        <Stack.Screen name="promotions/[promotionId]" options={{ title: 'Promoção' }} />
        <Stack.Screen name="notifications" options={{ title: 'Avisos' }} />
        <Stack.Screen name="manage-promotions/[businessId]" options={{ title: 'Promoções' }} />
        <Stack.Screen name="book/[slug]" options={{ title: 'Agendar' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Página não encontrada' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
