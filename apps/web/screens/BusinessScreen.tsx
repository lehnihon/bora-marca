import { ButtonLink } from '../components/ButtonLink';
import { Notice } from '../components/Notice';
import { PageHeading } from '../components/PageHeading';
import { routes } from '../lib/navigation';

/** Entrada da área de negócios; cadastro e reivindicação de perfil chegam em tarefas próprias. */
export function BusinessScreen({ signedIn = false }: { readonly signedIn?: boolean }) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title="Seu negócio no Bora Marca"
        lead="Organize serviços, agenda e pedidos de orçamento em um só lugar. O essencial é gratuito, e o pagamento do atendimento continua direto entre você e o cliente."
      />
      <Notice tone="info" title="O cadastro de negócios ainda não está aberto">
        {signedIn ? 'Sua conta não administra nenhum negócio. ' : 'Crie sua conta pessoal agora. '}
        Quando o cadastro abrir, você poderá cadastrar seu negócio ou reivindicar um perfil
        existente usando essa mesma conta.
      </Notice>
      {signedIn ? null : (
        <div>
          <ButtonLink href={routes.signUp}>Criar conta</ButtonLink>
        </div>
      )}
    </div>
  );
}
