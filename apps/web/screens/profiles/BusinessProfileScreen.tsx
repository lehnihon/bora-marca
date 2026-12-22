import type { BusinessProfile } from '@bora-marca/contracts';
import Link from 'next/link';

import { ButtonLink } from '../../components/ButtonLink';
import { PageHeading } from '../../components/PageHeading';
import { formatPrice } from '../../lib/price';
import { profileJsonLd, serializeJsonLd } from './profile-jsonld';

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const;

function Hours({ hours }: { readonly hours: BusinessProfile['hours'] }) {
  if (hours.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-brand text-xl font-semibold text-ink">Horários</h2>
      <dl className="grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-1">
        {hours.map((slot) => (
          <div key={`${String(slot.weekday)}-${slot.start}`} className="contents">
            <dt className="text-ink-secondary">{WEEKDAYS[slot.weekday]}</dt>
            <dd className="text-ink">
              {slot.start} às {slot.end}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Photos({
  urls,
  alts,
  of,
  className,
}: {
  readonly urls: readonly string[];
  readonly alts: readonly (string | null)[];
  readonly of: string;
  readonly className: string;
}) {
  if (urls.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {urls.map((url, index) => (
        <li key={url}>
          {/* URL assinada e curta: não passa pelo otimizador. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={alts[index] ?? `Foto ${String(index + 1)} de ${of}`}
            loading="lazy"
            className={`${className} rounded-md object-cover`}
          />
        </li>
      ))}
    </ul>
  );
}

function Offers({
  title,
  items,
}: {
  readonly title: string;
  readonly items: BusinessProfile['services'];
}) {
  if (items.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-brand text-xl font-semibold text-ink">{title}</h2>
      <ul className="flex flex-col divide-y divide-border-subtle">
        {items.map((item) => (
          <li key={item.name} className="py-3">
            <p className="font-semibold break-words text-ink">
              {item.name}: {formatPrice(item)}
              {item.priceNote ? ` (${item.priceNote})` : null}
            </p>
            {item.description ? (
              <p className="break-words text-ink-secondary">{item.description}</p>
            ) : null}
            <Photos
              urls={item.photoUrls}
              alts={item.photoAlts}
              of={item.name}
              className="size-24"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function BusinessProfileScreen({
  profile,
  visitor,
  canonicalUrl,
}: {
  readonly profile: BusinessProfile;
  readonly visitor: boolean;
  /** Endereço absoluto da página, para os dados estruturados. Ausente fora de produção. */
  readonly canonicalUrl?: string | undefined;
}) {
  const base = `/profiles/${profile.slug}`;
  const { average, count } = profile.reviews;
  const actions = [
    { href: `${base}/quote`, label: 'Pedir orçamento', show: true },
    { href: `${base}/book`, label: 'Agendar horário', show: profile.services.length > 0 },
    { href: `${base}/order`, label: 'Montar pedido', show: profile.products.length > 0 },
    { href: `${base}/contact`, label: 'Falar no WhatsApp', show: profile.hasWhatsapp },
  ];
  return (
    <div className="flex max-w-xl flex-col gap-6">
      {visitor && profile.professional && canonicalUrl ? (
        <script
          type="application/ld+json"
          // Conteúdo próprio já escapado por `serializeJsonLd`.
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(profileJsonLd(profile, canonicalUrl)),
          }}
        />
      ) : null}
      {profile.coverUrl ? (
        // URL assinada e curta: não passa pelo otimizador.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={profile.coverUrl}
          alt={profile.coverAlt ?? `Capa de ${profile.name}`}
          className="aspect-video w-full rounded-md object-cover"
        />
      ) : null}
      {profile.logoUrl ? (
        // URL assinada e curta: não passa pelo otimizador. O nome vem logo abaixo.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={profile.logoUrl}
          alt=""
          width={96}
          height={96}
          className="size-24 rounded-md object-cover"
        />
      ) : null}
      <PageHeading
        title={profile.name}
        lead={[...profile.categories, profile.neighborhood, profile.cityName]
          .filter(Boolean)
          .join(' · ')}
      />
      {profile.verified ? (
        <p className="text-ink-secondary">
          Cadastro verificado: o responsável comprovou o vínculo com o negócio.
        </p>
      ) : null}
      {profile.professional ? (
        <p className="text-ink-secondary">
          Destaque do plano Profissional Plus. Não é uma verificação.
        </p>
      ) : null}
      {profile.communityFeatured ? (
        <p className="text-ink-secondary">
          Destaque da comunidade: muitos atendimentos recentes e boas avaliações. Não é uma
          verificação nem um anúncio.
        </p>
      ) : null}
      {profile.description ? <p className="break-words">{profile.description}</p> : null}
      <p className="text-ink">
        {average === null ? (
          'Ainda sem avaliações.'
        ) : (
          <>
            Média {average.toLocaleString('pt-BR')} de 5 ·{' '}
            {visitor ? (
              `${String(count)} ${count === 1 ? 'avaliação' : 'avaliações'}`
            ) : (
              <Link href={`${base}/reviews`} className="text-brand-primary underline">
                {String(count)} {count === 1 ? 'avaliação' : 'avaliações'}
              </Link>
            )}
          </>
        )}
      </p>
      {profile.acceptsBooking ? (
        <p className="text-ink">Aceita reserva de horário. Entre na conta para escolher o seu.</p>
      ) : null}
      <Hours hours={profile.hours} />
      <Offers title="Serviços" items={profile.services} />
      <Offers title="Produtos" items={profile.products} />
      {profile.galleryUrls.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h2 className="font-brand text-xl font-semibold text-ink">Fotos</h2>
          <Photos
            urls={profile.galleryUrls}
            alts={profile.galleryAlts}
            of={profile.name}
            className="size-32"
          />
        </section>
      ) : null}
      {visitor ? (
        <div className="flex flex-col gap-2">
          <p>Entre na sua conta para pedir orçamento, agendar ou falar com o negócio.</p>
          <ButtonLink href={`/sign-in?next=${encodeURIComponent(base)}`}>Entrar</ButtonLink>
        </div>
      ) : (
        <ul className="flex flex-col">
          {actions
            .filter((action) => action.show)
            .map((action) => (
              <li key={action.href}>
                <Link
                  href={action.href}
                  className="inline-flex min-h-11 items-center text-brand-primary underline"
                >
                  {action.label}
                </Link>
              </li>
            ))}
        </ul>
      )}
      <Link href={`${base}/request`} className="inline-flex min-h-11 items-center underline">
        Informar um erro nesta página
      </Link>
    </div>
  );
}
