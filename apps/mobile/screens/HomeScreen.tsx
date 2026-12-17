import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Button } from '../components/Button';
import { Heading } from '../components/Heading';
import { Screen } from '../components/Screen';
import { PromotionsSection } from './promotions/PromotionsSection';
import { routes } from '../lib/navigation';
import { theme } from '../lib/theme';

/** Início: mesmo conteúdo honesto do web, sem profissionais fictícios. */
export function HomeScreen() {
  const router = useRouter();
  return (
    <Screen>
      <Heading
        title="Encontre quem atende perto de você"
        lead="Busque profissionais e negócios por serviço, bairro e horário disponível, e combine o atendimento direto com quem você escolher."
      />
      <View style={{ gap: theme.space[3] }}>
        <Button
          label="Buscar profissionais"
          onPress={() => {
            router.push(routes.search);
          }}
        />
        <Button
          label="Criar conta"
          variant="secondary"
          onPress={() => {
            router.push(routes.signUp);
          }}
        />
        <Button
          label="Já tenho conta"
          variant="secondary"
          onPress={() => {
            router.push(routes.signIn);
          }}
        />
      </View>
      <PromotionsSection />
    </Screen>
  );
}
