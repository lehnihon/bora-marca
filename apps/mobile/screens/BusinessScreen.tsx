import { Redirect } from 'expo-router';

import { Button } from '../components/Button';
import { Heading } from '../components/Heading';
import { Notice } from '../components/Notice';
import { Screen } from '../components/Screen';
import { useAccountType } from '../hooks/useAccountType';
import { routes } from '../lib/navigation';
import { useRouter } from '../lib/router';

/** Apresentação para quem ainda não é profissional; a conta de profissional vai direto ao negócio. */
export function BusinessScreen() {
  const router = useRouter();
  const type = useAccountType();
  if (type === 'professional') return <Redirect href="/pro" />;
  return (
    <Screen>
      <Heading
        back
        title="Seu negócio no Bora Marca"
        lead="Organize serviços, agenda e pedidos de orçamento em um só lugar. O essencial é gratuito, e o pagamento do atendimento continua direto entre você e o cliente."
      />
      {type === 'customer' ? (
        <Notice tone="info" title="Use uma conta de profissional">
          Esta conta é para contratar. Para atender, saia e crie outra conta com um e-mail
          diferente.
        </Notice>
      ) : null}
      {type === 'guest' ? (
        <Button
          label="Criar conta de profissional"
          onPress={() => {
            router.push({ pathname: routes.signUp, params: { type: 'professional' } });
          }}
        />
      ) : null}
    </Screen>
  );
}
