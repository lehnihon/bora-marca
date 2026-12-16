import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Button } from '../components/Button';
import { Heading } from '../components/Heading';
import { Notice } from '../components/Notice';
import { Screen } from '../components/Screen';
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
      <Notice tone="info" title="A busca ainda não está aberta">
        Estamos preparando a ativação da primeira cidade. Enquanto isso, você já pode criar sua
        conta e deixar seus dados prontos.
      </Notice>
      <View style={{ gap: theme.space[3] }}>
        <Button
          label="Criar conta"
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
    </Screen>
  );
}
