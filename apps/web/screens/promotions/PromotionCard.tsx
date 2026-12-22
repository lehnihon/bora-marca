import type { PublicPromotion } from '@bora-marca/contracts';
import Link from 'next/link';

/** Mesmo cartão para negócios pagos e gratuitos: nada indica plano. */
export function PromotionCard({ promotion }: { readonly promotion: PublicPromotion }) {
  return (
    <li className="flex flex-col gap-1 py-4">
      <Link
        href={`/promotions/${promotion.id}`}
        className="font-semibold break-words text-brand-primary underline"
      >
        {promotion.title}
      </Link>
      <p className="break-words">{promotion.businessName}</p>
      <p className="text-sm text-ink-secondary">
        {promotion.categoryName} · {promotion.cityName}
      </p>
    </li>
  );
}
