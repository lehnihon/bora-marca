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

import { BackBar } from '../components/BackBar';
import { PushBridge } from '../components/PushBridge';
import { Toaster } from '../components/Toaster';
import { TopInset } from '../components/TopInset';
import { IMAGE_TOP, SCREEN_TITLES } from '../lib/screen-titles';
import { theme } from '../lib/theme';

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
          header: ({ back }) => <BackBar back={Boolean(back)} />,
          contentStyle: { backgroundColor: theme.color.canvas },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="pro/index" options={{ header: () => <TopInset /> }} />
        <Stack.Screen name="pro/[businessId]" options={{ headerShown: false }} />
        {SCREEN_TITLES.map(([name, title]) => (
          <Stack.Screen
            key={name}
            name={name}
            options={IMAGE_TOP.has(name) ? { title, header: () => <TopInset /> } : { title }}
          />
        ))}
      </Stack>
      <PushBridge />
      <Toaster />
    </SafeAreaProvider>
  );
}
