import type { PublicPromotion } from '@bora-marca/contracts';

import { ButtonLink } from '../../components/ButtonLink';
import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { ReportPromotionForm } from './ReportPromotionForm';

const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' });

export function PromotionScreen({
  promotion,
  signedIn,
}: {
  readonly promotion: PublicPromotion;
  readonly signedIn: boolean;
}) {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading
        title={promotion.title}
        lead={`${promotion.businessName} · ${promotion.categoryName} · ${promotion.cityName}`}
      />
      <p className="break-words whitespace-pre-line">{promotion.description}</p>
      {promotion.offerTerms ? (
        <p className="break-words text-ink-secondary">Condições: {promotion.offerTerms}</p>
      ) : null}
      <p className="text-ink-secondary">
        Válida até {day.format(new Date(promotion.endsAt))}. A oferta é do profissional: o pagamento
        e a contratação são combinados direto com ele.
      </p>
      <div>
        <ButtonLink href={`/profiles/${promotion.businessSlug}`}>Ver o perfil</ButtonLink>
      </div>
      {signedIn ? (
        <ReportPromotionForm promotionId={promotion.id} />
      ) : (
        <p>
          <a
            className="font-semibold text-brand-primary underline"
            href={`${routes.signIn}?next=${encodeURIComponent(`/promotions/${promotion.id}`)}`}
          >
            Entre para ver o perfil completo ou denunciar
          </a>
        </p>
      )}
    </div>
  );
}
