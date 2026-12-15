import { useRouter } from 'expo-router';

import { Button } from '../components/Button';
import { Heading } from '../components/Heading';
import { Notice } from '../components/Notice';
import { Screen } from '../components/Screen';
import { routes } from '../lib/navigation';

export function BusinessScreen() {
  const router = useRouter();
  return (
    <Screen>
      <Heading
        title="Seu negócio no Bora Marca"
        lead="Organize serviços, agenda e pedidos de orçamento em um só lugar. O essencial é gratuito, e o pagamento do atendimento continua direto entre você e o cliente."
      />
      <Notice tone="info" title="O cadastro de negócios ainda não está aberto">
        Crie sua conta pessoal agora. Quando o cadastro abrir, você poderá cadastrar seu negócio ou
        reivindicar um perfil existente usando essa mesma conta.
      </Notice>
      <Button
        label="Criar conta"
        onPress={() => {
          router.push(routes.signUp);
        }}
      />
    </Screen>
  );
}
