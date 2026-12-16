import { ButtonLink } from '../components/ButtonLink';
import { PageHeading } from '../components/PageHeading';
import { routes } from '../lib/navigation';

/** API indisponível: não confunde com "deslogado" nem apaga a sessão. */
export function ServiceUnavailableScreen() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading
        title="Serviço temporariamente indisponível"
        lead="Não conseguimos falar com o servidor agora. Sua conta e seus dados estão seguros; tente de novo em alguns minutos."
      />
      <div>
        <ButtonLink href={routes.account}>Tentar novamente</ButtonLink>
      </div>
    </div>
  );
}
