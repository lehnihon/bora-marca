import { ButtonLink } from '../components/ButtonLink';
import { PageHeading } from '../components/PageHeading';
import { routes } from '../lib/navigation';

export function NotFoundScreen() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading
        title="Página não encontrada"
        lead="O endereço pode ter mudado ou não existe mais. Volte ao início para continuar."
      />
      <div>
        <ButtonLink href={routes.home}>Ir para o início</ButtonLink>
      </div>
    </div>
  );
}
