import { ButtonLink } from '../components/ButtonLink';
import { Notice } from '../components/Notice';
import { PageHeading } from '../components/PageHeading';
import type { loadHomePromotions } from '../lib/api/promotions';
import { routes } from '../lib/navigation';
import { PromotionCard } from './promotions/PromotionCard';

/** Início do web app: busca e a vitrine de promoções, que trata negócios pagos e gratuitos igual. */
export function HomeScreen({
  promotions,
}: {
  readonly promotions: Awaited<ReturnType<typeof loadHomePromotions>>;
}) {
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
      <section aria-labelledby="promotions-title" className="flex flex-col gap-2">
        <h2 id="promotions-title" className="font-brand text-xl font-semibold text-ink">
          Promoções perto de você
        </h2>
        {promotions.status === 'unavailable' ? (
          <p>Não foi possível carregar as promoções agora. Tente de novo em instantes.</p>
        ) : promotions.promotions.length === 0 ? (
          <p className="text-ink-secondary">Nenhuma promoção no ar neste momento.</p>
        ) : (
          <ul className="divide-y divide-border-subtle border-y border-border-subtle">
            {promotions.promotions.map((item) => (
              <PromotionCard key={item.id} promotion={item} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
