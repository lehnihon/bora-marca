import { Inject, Injectable } from '@nestjs/common';
import type {
  BusinessSearchQuery,
  BusinessSummary,
  OfferKind,
  PriceFilter,
  ServiceCategory,
  UnclaimedProfile,
  BusinessProfile,
  PublicProfileIndex,
  WhatsappLink,
} from '@bora-marca/contracts';

import { decodeCursor } from '../../../common/cursor.js';
import { notFound } from '../../../common/errors.js';
import { PageResult, toPage } from '../../../common/page.js';
import { BusinessGalleryService } from '../../businesses/media/business-gallery.service.js';
import { BusinessLogoService } from '../../businesses/media/business-logo.service.js';
import { PublicMediaPublisher } from '../../media/public/public-media.publisher.js';
import { CatalogPhotosService } from '../photos/catalog-photos.service.js';
import { evaluateCoverage, type ServiceArea } from '../../businesses/location/coverage.js';
import type { LocatedPoint } from '../../businesses/location/distance.js';
import { distanceTo, locatedPoints } from './viewer-distance.js';
import { cityNotFound, invalidCursor } from '../../businesses/location/neighborhoods.errors.js';
import { NeighborhoodsRepository } from '../../businesses/location/neighborhoods.repository.js';
import { unknownCategory, unknownNeighborhood } from './discovery.errors.js';
import { type BusinessRow, DiscoveryRepository } from './discovery.repository.js';
import { matchesOffer } from './offer-match.js';
import { decodeRankCursor, encodeRankCursor } from './rank-cursor.js';
import { EntitlementService } from '../../plans/entitlement.service.js';
import { GamificationService } from '../../gamification/gamification.service.js';
import { ReviewRepository } from '../../reviews/review.repository.js';
import { FEATURED } from '../../gamification/community-featured.js';
import { byRank, organicScore, proximityScore, type Ranked, reputationScore } from './ranking.js';
import { mentions, searchTerms, nameMatches, textMatch } from './text-match.js';
import { whatsappUrl } from './whatsapp.js';

type Details = Awaited<ReturnType<DiscoveryRepository['details']>>;

interface Candidate extends Ranked {
  readonly summary: BusinessSummary;
}

type Category = Awaited<ReturnType<DiscoveryRepository['activeCategories']>>[number];

interface Filters {
  readonly reputations: Awaited<ReturnType<ReviewRepository['summaries']>>;
  readonly cityId: string;
  /** De onde se mede a distância: o bairro escolhido ou o de onde o cliente está. */
  readonly origin: LocatedPoint | null;
  /** Só o bairro escolhido filtra pela área atendida. */
  readonly areaOrigin: LocatedPoint | null;
  readonly wanted: ReadonlySet<string> | null;
  readonly terms: readonly string[] | null;
  readonly offer: OfferKind | undefined;
  readonly price: PriceFilter | undefined;
  readonly categories: readonly Category[];
}

/** Nomes das categorias usadas e das suas mães: procurar “reformas” acha quem faz elétrica. */
function categoryNames(
  all: readonly Category[],
  used: readonly { readonly categoryId: string }[],
): string[] {
  const byId = new Map(all.map((category) => [category.id, category]));
  const names = new Set<string>();
  for (const { categoryId } of used) {
    let next = byId.get(categoryId);
    while (next && !names.has(next.name)) {
      names.add(next.name);
      next = next.parentId ? byId.get(next.parentId) : undefined;
    }
  }
  return [...names];
}

type Item = Details['items'][number];

/** Até três itens, os procurados antes. */
function highlights<T extends Item>(items: readonly T[], sought: (item: T) => boolean) {
  return [...items]
    .sort((a, b) => Number(sought(b)) - Number(sought(a)))
    .slice(0, 3)
    .map(({ name, action, priceType, priceMinMinor, priceMaxMinor, priceNote }) => ({
      name,
      action,
      priceType,
      priceMinMinor,
      priceMaxMinor,
      priceNote,
    }));
}

/**
 * Descoberta por cidade: filtros obrigatórios e depois o ranking. Ordena em memória, o que basta para o volume do
 * piloto; paginar no banco é trabalho para quando a medição pedir.
 */
@Injectable()
export class DiscoveryService {
  constructor(
    @Inject(EntitlementService) private readonly entitlements: EntitlementService,
    @Inject(ReviewRepository) private readonly reviews: ReviewRepository,
    @Inject(GamificationService) private readonly gamification: GamificationService,
    @Inject(DiscoveryRepository) private readonly repo: DiscoveryRepository,
    @Inject(NeighborhoodsRepository) private readonly neighborhoods: NeighborhoodsRepository,
    @Inject(BusinessLogoService) private readonly logos: BusinessLogoService,
    @Inject(PublicMediaPublisher) private readonly publicMedia: PublicMediaPublisher,
    @Inject(BusinessGalleryService) private readonly gallery: BusinessGalleryService,
    @Inject(CatalogPhotosService) private readonly itemPhotos: CatalogPhotosService,
  ) {}

  async listCategories(
    limit: number,
    cursor: string | undefined,
  ): Promise<PageResult<ServiceCategory>> {
    const after = cursor ? decodeCursor(cursor) : null;
    if (cursor && !after) throw invalidCursor();
    const rows = await this.repo.pageCategories(limit, after);
    return toPage(rows, limit, (row) => ({ at: row.createdAt, id: row.id })).map(
      ({ id, name, slug, parentSlug }) => ({ id, name, slug, parentSlug }),
    );
  }

  async unclaimedProfile(slug: string): Promise<UnclaimedProfile> {
    const found = await this.repo.findUnclaimed(slug);
    if (!found) throw notFound();
    const { business, cityName } = found;
    const [source, details, categories] = await Promise.all([
      this.repo.latestSource(business.id),
      this.repo.details([business.id]),
      this.repo.activeCategories(),
    ]);
    if (!source) throw notFound();
    return {
      slug: business.slug,
      name: business.name,
      cityName,
      neighborhood: details.locations.find((item) => item.district)?.district ?? null,
      categories: details.quoteCategories.flatMap(
        ({ categoryId }) => categories.find((item) => item.id === categoryId)?.name ?? [],
      ),
      source: {
        name: source.sourceName,
        url: source.sourceUrl,
        attribution: source.attributionText,
        collectedAt: source.collectedAt.toISOString(),
      },
    };
  }

  /** Visitante só vê a página de quem tem plano profissional vigente (ADR 0009). */
  async profile(
    slug: string,
    { visitor, from }: { visitor: boolean; from?: string | undefined },
  ): Promise<BusinessProfile> {
    const found = await this.repo.findProfile(slug);
    if (!found) throw notFound();
    const { business, cityName, timezone } = found;
    const professional = await this.entitlements.isProfessional(business.id);
    if (visitor && !professional) throw notFound();
    const cdn = professional
      ? await this.publicMedia.cdnUrls(business.id)
      : new Map<string, string>();
    const origin = await this.viewerOrigin(business.cityId, from);
    const [details, categories, logos, reviews, hours, scheduling, photos, itemPhotos] =
      await Promise.all([
        this.repo.details([business.id]),
        this.repo.activeCategories(),
        this.logos.urls([business.id], cdn),
        this.reviews.summary(business.id),
        this.repo.businessHours(business.id),
        this.repo.acceptsScheduling(business.id),
        this.gallery.forProfile(business.id, cdn),
        this.itemPhotos.forProfile(business.id, cdn),
      ]);
    const offer = (item: Item) => ({
      id: item.id,
      durationMinutes: item.action === 'book' ? (item.durationMinutes ?? 0) : 0,
      name: item.name,
      action: item.action,
      description: item.description,
      priceType: item.priceType,
      priceMinMinor: item.priceMinMinor,
      priceMaxMinor: item.priceMaxMinor,
      priceNote: item.priceNote,
      photoUrls: itemPhotos.get(item.id)?.urls ?? [],
      photoAlts: itemPhotos.get(item.id)?.alts ?? [],
    });
    const used = new Set(
      [...details.quoteCategories, ...details.items].map((item) => item.categoryId),
    );
    return {
      id: business.id,
      slug: business.slug,
      name: business.name,
      description: business.description,
      logoUrl: logos.get(business.id) ?? null,
      coverUrl: photos.cover,
      coverAlt: photos.coverAlt,
      galleryUrls: photos.gallery,
      galleryAlts: photos.galleryAlts,
      cityName,
      timezone,
      neighborhood: details.locations.find((item) => item.district)?.district ?? null,
      distanceBucket: distanceTo(origin, details, business.id),
      categories: categories.filter((item) => used.has(item.id)).map((item) => item.name),
      items: business.catalogVisible ? details.items.map(offer) : [],
      hasWhatsapp: business.whatsappEnabled && business.phoneE164 !== null,
      hours: hours.map((row) => ({
        weekday: row.weekday,
        start: row.start.slice(0, 5),
        end: row.end.slice(0, 5),
      })),
      acceptsBooking: scheduling && details.items.some((item) => item.action === 'book'),
      professional,
      verified: (await this.repo.verifiedAmong([business.id])).has(business.id),
      reviews,
      diamond: (await this.gamification.medals([business.id])).get(business.id) === 'diamond',
      communityFeatured: await this.gamification.communityFeatured(business.id, {
        average: (await this.reviews.summaries([business.id])).get(business.id)?.average ?? null,
        count: reviews.count,
      }),
    };
  }

  /** Perfis com página pública: só quem tem plano profissional vigente, para o sitemap. */
  async publicProfileIndex(): Promise<PublicProfileIndex> {
    const rows = await this.repo.claimedApproved();
    const paid = await this.entitlements.professionalAmong(rows.map((row) => row.id));
    return rows
      .filter((row) => paid.has(row.id))
      .map((row) => ({ slug: row.slug, updatedAt: row.updatedAt.toISOString() }));
  }

  /** Categoria pedida e descendentes; quem consulta disponibilidade usa a mesma árvore da busca. */
  async categoryIds(slug: string): Promise<ReadonlySet<string>> {
    return this.categoryTree(await this.repo.activeCategories(), slug);
  }

  async whatsappLink(slug: string, item?: string): Promise<WhatsappLink> {
    const business = await this.repo.findContactable(slug);
    if (!business?.phoneE164 || !business.whatsappEnabled) throw notFound();
    if (item !== undefined) {
      if (!business.catalogVisible) throw notFound();
      const { items } = await this.repo.details([business.id]);
      if (!items.some((offer) => offer.name === item)) throw notFound();
    }
    return {
      businessName: business.name,
      url: whatsappUrl(business.phoneE164, business.slug, item),
    };
  }

  async search(citySlug: string, query: BusinessSearchQuery): Promise<PageResult<BusinessSummary>> {
    const after = query.cursor ? decodeRankCursor(query.cursor) : null;
    if (query.cursor && !after) throw invalidCursor();
    const cityId = await this.neighborhoods.findActiveCityId(citySlug);
    if (!cityId) throw cityNotFound();

    const areaOrigin = await this.originOf(cityId, query.neighborhood);
    const origin = areaOrigin ?? (await this.viewerOrigin(cityId, query.from));
    const terms = query.q === undefined ? null : searchTerms(query.q);
    const nameTerms = query.name === undefined ? null : searchTerms(query.name);
    const all = query.category || terms ? await this.repo.activeCategories() : [];
    const wanted = query.category ? this.categoryTree(all, query.category) : null;
    const rows = await this.repo.listPublishable(cityId);
    const details = await this.repo.details(rows.map((row) => row.id));
    const reputations = await this.reviews.summaries(
      rows.filter((row) => row.claimState === 'claimed').map((row) => row.id),
    );

    const ranked = rows
      .filter(
        (row) => !nameTerms || (row.claimState === 'claimed' && nameMatches(nameTerms, row.name)),
      )
      .map((row) =>
        this.candidate(row, details, {
          cityId,
          origin,
          areaOrigin,
          wanted,
          terms,
          categories: all,
          reputations,
          offer: query.offer,
          price: query.price,
        }),
      )
      .filter((candidate) => candidate !== null);
    // Plano profissional multiplica o score só depois dos filtros, e nunca perfil sem responsável.
    const weights = await this.entitlements.searchWeights(
      ranked.filter((candidate) => !candidate.summary.unclaimed).map((candidate) => candidate.id),
    );
    const featured = await this.featuredAmong(ranked, reputations);
    const ordered = ranked
      .map((candidate) => ({
        ...candidate,
        featured: featured.has(candidate.id),
        score: Math.round(candidate.score * (weights.get(candidate.id) ?? 1) * 1e6) / 1e6,
      }))
      .sort(byRank);
    const remaining = after ? ordered.filter((c) => byRank(c, after) > 0) : ordered;
    const items = remaining.slice(0, query.limit);
    const hasMore = remaining.length > items.length;
    const last = items.at(-1);
    // Só a página devolvida assina URL; perfil sem responsável não mostra imagem.
    const logos = await this.logos.urls(
      items.filter((candidate) => !candidate.summary.unclaimed).map((candidate) => candidate.id),
    );
    const verified = await this.repo.verifiedAmong(
      items.filter((candidate) => !candidate.summary.unclaimed).map((candidate) => candidate.id),
    );
    const bookable = await this.repo.bookableAmong(
      items.filter((candidate) => !candidate.summary.unclaimed).map((candidate) => candidate.id),
    );
    const medals = await this.gamification.medals(
      items.filter((candidate) => !candidate.summary.unclaimed).map((candidate) => candidate.id),
    );
    return new PageResult(
      items.map((candidate) => ({
        ...candidate.summary,
        bookable: bookable.has(candidate.id),
        professional: weights.has(candidate.id),
        verified: verified.has(candidate.id),
        medal: medals.get(candidate.id) ?? null,
        logoUrl: logos.get(candidate.id) ?? null,
      })),
      {
        limit: query.limit,
        hasMore,
        nextCursor: hasMore && last ? encodeRankCursor(last) : null,
      },
    );
  }

  /** O selo exige 5 avaliações com média 4,5: só quem chega lá é consultado. */
  private async featuredAmong(
    candidates: readonly Candidate[],
    reputations: ReadonlyMap<string | null, { average: number; count: number }>,
  ): Promise<Set<string>> {
    const found = new Set<string>();
    for (const { id, summary } of candidates) {
      const reputation = reputations.get(id);
      if (summary.unclaimed || !reputation) continue;
      if (
        reputation.count < FEATURED.minimumReviews ||
        reputation.average < FEATURED.minimumAverage
      ) {
        continue;
      }
      if (await this.gamification.communityFeatured(id, reputation)) found.add(id);
    }
    return found;
  }

  private async originOf(cityId: string, slug: string | undefined): Promise<LocatedPoint | null> {
    if (!slug) return null;
    const row = await this.neighborhoods.findActive(cityId, slug);
    if (!row) throw unknownNeighborhood();
    return {
      point: { latitude: row.centroidLatitude, longitude: row.centroidLongitude },
      precision: row.precision,
    };
  }

  /** Bairro que já não existe não quebra a tela: só fica sem distância. */
  private async viewerOrigin(
    cityId: string,
    slug: string | undefined,
  ): Promise<LocatedPoint | null> {
    if (!slug) return null;
    const row = await this.neighborhoods.findActive(cityId, slug);
    if (!row) return null;
    return {
      point: { latitude: row.centroidLatitude, longitude: row.centroidLongitude },
      precision: row.precision,
    };
  }

  private categoryTree(all: readonly Category[], slug: string): ReadonlySet<string> {
    const root = all.find((category) => category.kind === 'item' && category.slug === slug);
    if (!root) throw unknownCategory();
    const ids = new Set([root.id]);
    for (let size = 0; size !== ids.size;) {
      size = ids.size;
      for (const category of all) {
        if (category.parentId && ids.has(category.parentId)) ids.add(category.id);
      }
    }
    return ids;
  }

  private candidate(
    row: BusinessRow,
    details: Details,
    { cityId, origin, areaOrigin, wanted, terms, categories, reputations, offer, price }: Filters,
  ): Candidate | null {
    const unclaimed = row.claimState !== 'claimed';
    // Sem responsável só aparece a quem procura uma categoria ou um nome, e sem catálogo (FR-PROFILE-001).
    // Os filtros de tipo e preço dependem de catálogo, que o perfil sem responsável não mostra.
    if (unclaimed && ((!wanted && !terms) || offer || price)) return null;
    const offered = details.quoteCategories.filter((item) => item.businessId === row.id);
    const published = unclaimed ? [] : details.items.filter((item) => item.businessId === row.id);
    if (wanted && ![...offered, ...published].some((item) => wanted.has(item.categoryId))) {
      return null;
    }

    const takesQuotes = offered.length > 0;
    if (!matchesOffer({ items: published, takesQuotes }, offer, price)) {
      return null;
    }

    const match = terms
      ? textMatch(terms, {
          name: row.name,
          offer: [
            ...published.flatMap((item) => [item.name, item.description ?? '']),
            ...categoryNames(categories, [...offered, ...published]),
          ],
          description: unclaimed ? null : row.description,
        })
      : 1;
    if (match === 0) return null;

    const areas: ServiceArea[] = details.areas.flatMap((area): ServiceArea[] => {
      if (area.businessId !== row.id) return [];
      if (area.areaKind === 'municipality') {
        return area.cityId ? [{ kind: 'municipality', cityId: area.cityId }] : [];
      }
      const { centerLatitude: latitude, centerLongitude: longitude, radiusM } = area;
      if (latitude === null || longitude === null || radiusM === null) return [];
      return [{ kind: 'radius', center: { latitude, longitude }, radiusM }];
    });
    // Quem não declarou área atende no próprio local e não é filtrado.
    if (
      areaOrigin &&
      areas.length > 0 &&
      evaluateCoverage(areas, { cityId, location: areaOrigin }) === 'not_covered'
    ) {
      return null;
    }

    const points = locatedPoints(details, row.id);
    const filled = [
      unclaimed ? null : row.description,
      unclaimed ? null : row.phoneE164,
      points.length > 0,
      offered.length + published.length > 0,
    ];
    const proximity = proximityScore(origin, points);
    const score = organicScore({
      match,
      proximity,
      completeness: filled.filter(Boolean).length / filled.length,
      reputation: reputationScore(reputations.get(row.id)),
    });
    return {
      id: row.id,
      score,
      // Preenchido depois: só vale para quem já tem avaliações suficientes.
      featured: false,
      proximity,
      reviewCount: unclaimed ? 0 : (reputations.get(row.id)?.count ?? 0),
      updatedAt: row.updatedAt.getTime(),
      summary: {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: unclaimed ? null : row.description,
        logoUrl: null,
        unclaimed,
        hasWhatsapp: !unclaimed && row.whatsappEnabled && row.phoneE164 !== null,
        // Preenchidos depois, só para a página devolvida ou com o peso do plano.
        professional: false,
        verified: false,
        medal: null,
        bookable: false,
        distanceBucket: distanceTo(origin, details, row.id),
        // A amostra mostra primeiro o que foi procurado.
        // A busca ainda encontra pelo que ele faz; só a lista deixa de aparecer.
        items: highlights(
          row.catalogVisible ? published : [],
          (item) => (wanted?.has(item.categoryId) ?? false) || mentions(terms ?? [], item.name),
        ),
      },
    };
  }
}
