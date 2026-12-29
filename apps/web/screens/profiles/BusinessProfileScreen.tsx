import type { BusinessProfile } from '@bora-marca/contracts';
import Link from 'next/link';

import { BackButton } from '../../components/BackButton';
import { ButtonLink } from '../../components/ButtonLink';
import { BusinessMark } from '../../components/BusinessMark';
import { Medal } from '../../components/Medal';
import { FavoriteButton } from '../../components/FavoriteButton';
import { WhatsappIcon } from '../../components/icons';
import { ShareButton } from '../../components/ShareButton';
import { Stars } from '../../components/Stars';
import { DISTANCE_LABEL } from '../../lib/distance';
import { openingLabel } from '../../lib/open-hours';
import { ReviewList } from '../reviews/ReviewList';
import { ProfileItems } from './ProfileItems';
import { profileJsonLd, serializeJsonLd } from './profile-jsonld';
import { ProfileTabs } from './ProfileTabs';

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
}: {
  readonly urls: readonly string[];
  readonly alts: readonly (string | null)[];
  readonly of: string;
}) {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {urls.map((url, index) => (
        <li key={url}>
          {/* URL assinada e curta: não passa pelo otimizador. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={alts[index] ?? `Foto ${String(index + 1)} de ${of}`}
            loading="lazy"
            className="aspect-square w-full rounded-md object-cover"
          />
        </li>
      ))}
    </ul>
  );
}

export function BusinessProfileScreen({
  profile,
  visitor,
  canonicalUrl,
  favorite = false,
  canHire = true,
  tab = 'about',
  chosen,
}: {
  readonly favorite?: boolean;
  /** Quem atende vê a página, mas não contrata (ADR 0026). */
  readonly canHire?: boolean;
  readonly profile: BusinessProfile;
  readonly visitor: boolean;
  /** Endereço absoluto da página, para os dados estruturados. Ausente fora de produção. */
  readonly canonicalUrl?: string | undefined;
  readonly tab?: 'items' | 'reviews' | 'about' | undefined;
  /** Carrinho já começado (`id:quantidade`). */
  readonly chosen?: string | undefined;
}) {
  const base = `/profiles/${profile.slug}`;
  const { average, count } = profile.reviews;
  const hero = profile.coverUrl ?? profile.logoUrl;
  const opening = openingLabel(profile.hours, profile.timezone);
  const consultHref = !visitor && profile.hasWhatsapp ? `${base}/contact` : undefined;
  const reviewsLabel = `${String(count)} ${count === 1 ? 'avaliação' : 'avaliações'}`;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col">
      {visitor && profile.professional && canonicalUrl ? (
        <script
          type="application/ld+json"
          // Conteúdo próprio já escapado por `serializeJsonLd`.
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(profileJsonLd(profile, canonicalUrl)),
          }}
        />
      ) : null}
      <div className="relative -mx-4 -mt-6 sm:mx-0 md:mt-0">
        {hero ? (
          // URL assinada e curta: não passa pelo otimizador.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={hero}
            alt={
              profile.coverUrl
                ? (profile.coverAlt ?? `Capa de ${profile.name}`)
                : `Imagem de ${profile.name}`
            }
            className="h-64 w-full object-cover sm:rounded-lg md:h-80"
          />
        ) : (
          <BusinessMark
            name={profile.name}
            url={null}
            className="h-40 w-full text-5xl sm:rounded-lg"
          />
        )}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between">
          <BackButton className="mb-0 rounded-full bg-raised px-4" />
          <div className="ml-auto flex gap-2">
            {!visitor && profile.hasWhatsapp ? (
              <Link
                href={`${base}/contact`}
                aria-label="Conversar no WhatsApp"
                className="flex size-11 items-center justify-center rounded-full bg-raised text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <WhatsappIcon />
              </Link>
            ) : null}
            <ShareButton title={profile.name} className="bg-raised text-ink" />
            {visitor || !canHire ? null : (
              <span className="rounded-full bg-raised">
                <FavoriteButton businessId={profile.id} name={profile.name} initial={favorite} />
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="relative -mx-4 -mt-6 flex flex-col gap-4 rounded-t-2xl bg-canvas px-4 pt-5 sm:mx-0 sm:px-0">
        <header className="flex items-start gap-3">
          {profile.coverUrl && profile.logoUrl ? (
            <BusinessMark name={profile.name} url={profile.logoUrl} />
          ) : null}
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="font-brand text-2xl font-bold break-words text-ink">{profile.name}</h1>
            {average === null ? (
              <p className="text-ink-secondary">Ainda sem avaliações.</p>
            ) : (
              <p className="flex flex-wrap items-center gap-2 text-ink">
                <span aria-hidden="true" className="font-semibold">
                  {average.toLocaleString('pt-BR')}
                </span>
                <Stars value={average} />
                <span className="text-ink-secondary">({reviewsLabel})</span>
              </p>
            )}
            <p className="break-words text-ink-secondary">
              {[
                ...profile.categories,
                profile.neighborhood,
                profile.cityName,
                profile.distanceBucket ? DISTANCE_LABEL[profile.distanceBucket] : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {opening ? <p className="font-semibold text-ink">{opening}</p> : null}
            {profile.diamond ? (
              <p className="flex flex-wrap items-center gap-2 text-sm text-ink-secondary">
                <Medal medal="diamond" />
                Nível mais alto de participação. Não é uma verificação.
              </p>
            ) : null}
            {profile.professional ? (
              <p className="text-sm text-ink-secondary">
                Destaque do plano Profissional Plus. Não é uma verificação.
              </p>
            ) : null}
          </div>
        </header>
        {visitor ? (
          <div className="flex flex-col gap-2">
            <p>Entre na sua conta para marcar horário ou falar com o negócio.</p>
            <ButtonLink href={`/sign-in?next=${encodeURIComponent(base)}`}>Entrar</ButtonLink>
          </div>
        ) : null}
        <ProfileTabs
          initial={tab}
          items={
            profile.items.length === 0 ? null : (
              <ProfileItems
                profile={profile}
                hire={!visitor && canHire}
                consultHref={consultHref}
                chosen={chosen}
              />
            )
          }
          reviews={
            visitor ? (
              <p className="text-ink-secondary">Entre na sua conta para ler as avaliações.</p>
            ) : (
              <ReviewList slug={profile.slug} />
            )
          }
          about={
            <div className="flex flex-col gap-5">
              {profile.description ? <p className="break-words">{profile.description}</p> : null}
              {profile.verified ? (
                <p className="text-ink-secondary">
                  Cadastro verificado: o responsável comprovou o vínculo com o negócio.
                </p>
              ) : null}
              {profile.communityFeatured ? (
                <p className="text-ink-secondary">
                  Destaque da comunidade: muitos atendimentos recentes e boas avaliações. Não é uma
                  verificação nem um anúncio.
                </p>
              ) : null}
              <Hours hours={profile.hours} />
              {profile.galleryUrls.length > 0 ? (
                <section className="flex flex-col gap-2">
                  <h2 className="font-brand text-xl font-semibold text-ink">Fotos</h2>
                  <Photos urls={profile.galleryUrls} alts={profile.galleryAlts} of={profile.name} />
                </section>
              ) : null}
              <Link
                href={`${base}/request`}
                className="inline-flex min-h-11 items-center font-semibold"
              >
                Informar um erro nesta página
              </Link>
            </div>
          }
        />
      </div>
    </div>
  );
}
