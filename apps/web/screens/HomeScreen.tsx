import { ButtonLink } from '../components/ButtonLink';
import { Notice } from '../components/Notice';
import { PageHeading } from '../components/PageHeading';
import { routes } from '../lib/navigation';

/** Início do web app. Promoções e categorias em destaque dependem de domínios ainda não implementados. */
export function HomeScreen() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title="Encontre quem atende perto de você"
        lead="Busque profissionais e negócios por serviço, bairro e horário disponível, e combine o atendimento direto com quem você escolher."
      />
      <Notice tone="info" title="A primeira cidade está em preparação">
        Crie sua conta para buscar. Os profissionais aparecem conforme forem cadastrados.
      </Notice>
      <div className="flex flex-col gap-3 sm:flex-row">
        <ButtonLink href={routes.search}>Buscar profissionais</ButtonLink>
        <ButtonLink href={routes.signUp} variant="secondary">
          Criar conta
        </ButtonLink>
        <ButtonLink href={routes.signIn} variant="secondary">
          Já tenho conta
        </ButtonLink>
      </div>
    </div>
  );
}
