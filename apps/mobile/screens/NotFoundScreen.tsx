import { Button } from '../components/Button';
import { Heading } from '../components/Heading';
import { Screen } from '../components/Screen';
import { routes } from '../lib/navigation';
import { useRouter } from '../lib/router';

/** Deep link para rota inexistente: explica e volta ao início, sem seguir o endereço recebido. */
export function NotFoundScreen() {
  const router = useRouter();
  return (
    <Screen>
      <Heading
        back
        title="Página não encontrada"
        lead="Este link não existe no app. Volte ao início para continuar."
      />
      <Button
        label="Ir para o início"
        onPress={() => {
          router.replace(routes.home);
        }}
      />
    </Screen>
  );
}
