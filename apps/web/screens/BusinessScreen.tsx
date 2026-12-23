import { ButtonLink } from '../components/ButtonLink';
import { Notice } from '../components/Notice';
import { PageHeading } from '../components/PageHeading';
import { routes } from '../lib/navigation';

/** Apresentação para quem ainda não tem conta de profissional. */
export function BusinessScreen({ signedIn = false }: { readonly signedIn?: boolean }) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title="Seu negócio no Bora Marca"
        lead="Organize serviços, agenda e pedidos de orçamento em um só lugar. O essencial é gratuito, e o pagamento do atendimento continua direto entre você e o cliente."
      />
      {signedIn ? (
        <Notice tone="info" title="Use uma conta de profissional">
          Esta conta é para contratar. Para atender, saia e crie outra conta com um e-mail
          diferente.
        </Notice>
      ) : (
        <div>
          <ButtonLink href={`${routes.signUp}?type=professional`}>
            Criar conta de profissional
          </ButtonLink>
        </div>
      )}
    </div>
  );
}
