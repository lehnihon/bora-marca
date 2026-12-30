import { ButtonLink } from '../components/ButtonLink';
import { PageHeading } from '../components/PageHeading';
import { routes } from '../lib/navigation';

/** Apresentação para quem ainda não entrou. */
export function BusinessScreen() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title="Seu negócio no Bora Marca"
        lead="Organize serviços, agenda e pedidos de orçamento em um só lugar. O essencial é gratuito, e o pagamento do atendimento continua direto entre você e o cliente."
      />
      <div>
        <ButtonLink href={`${routes.signUp}?type=professional`}>
          Criar conta de profissional
        </ButtonLink>
      </div>
    </div>
  );
}
