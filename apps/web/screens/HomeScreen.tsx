import { ButtonLink } from '../components/ButtonLink';
import { Notice } from '../components/Notice';
import { PageHeading } from '../components/PageHeading';
import { routes } from '../lib/navigation';

/**
 * Início do web app. A descoberta (busca, categorias, promoções) depende de domínios ainda
 * não implementados; a tela diz isso com clareza em vez de exibir profissionais fictícios.
 */
export function HomeScreen() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title="Encontre quem atende perto de você"
        lead="Busque profissionais e negócios por serviço, bairro e horário disponível, e combine o atendimento direto com quem você escolher."
      />
      <Notice tone="info" title="A busca ainda não está aberta">
        Estamos preparando a ativação da primeira cidade. Enquanto isso, você já pode criar sua
        conta e deixar seus dados prontos.
      </Notice>
      <div className="flex flex-col gap-3 sm:flex-row">
        <ButtonLink href={routes.signUp}>Criar conta</ButtonLink>
        <ButtonLink href={routes.signIn} variant="secondary">
          Já tenho conta
        </ButtonLink>
      </div>
    </div>
  );
}
