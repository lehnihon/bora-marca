import type {
  BusinessLogo,
  ManagedBusiness,
  ManagedBusinessSummary,
  PointsSummary,
} from '@bora-marca/contracts';

import { BusinessMark } from '../../components/BusinessMark';
import { ButtonLink } from '../../components/ButtonLink';
import { PhotoButton } from '../../components/form/PhotoButton';
import { LevelBadge } from '../../components/LevelBadge';
import { LinkGroup } from '../../components/LinkGroup';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { PlanBadge } from '../../components/PlanBadge';
import { routes } from '../../lib/navigation';
import { BusinessSwitcher } from './BusinessSwitcher';

const GROUPS = [
  [
    'Cadastro',
    [
      ['Dados do negócio', 'data'],
      ['Serviços que você orça', 'services'],
      ['O que o cliente pode fazer', 'tools'],
      ['Capa e galeria', 'photos'],
      ['Onde você atende', 'location'],
    ],
  ],
  [
    'Atendimento',
    [
      ['Horários e folgas', 'hours'],
      ['Equipe', 'staff'],
    ],
  ],
  [
    'Pedidos',
    [
      ['Propostas', 'opportunities'],
      ['Categorias que você recebe', 'categories'],
      ['Pedidos de orçamento', 'requests'],
      ['Pedidos', 'orders'],
    ],
  ],
] as const;

/** Configurações do negócio: a logo e a troca de negócio no alto; cada cadastro abre sua página. */
export function BusinessEditScreen({
  business,
  businesses,
  logo,
  level = null,
  planName = null,
}: {
  readonly business: ManagedBusiness;
  readonly businesses: readonly ManagedBusinessSummary[];
  readonly logo: BusinessLogo;
  /** Nível de quem atende, logo abaixo da identificação, como na Conta do cliente. */
  readonly level?: PointsSummary | null;
  /** Plano pago que vale para este negócio; sem plano, nada aparece. */
  readonly planName?: string | null;
}) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Negócio" bell />
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          <BusinessMark
            name={business.name}
            url={logo.url}
            className="size-28 rounded-md text-3xl"
          />
          <PhotoButton
            purpose="business_logo"
            contextId={business.id}
            savePath={`/businesses/${business.id}/logo`}
            label="Trocar logo ou foto"
            inputLabel="Arquivo da logo ou foto"
          />
        </div>
        {planName ? <PlanBadge name={planName} /> : null}
        <BusinessSwitcher
          businesses={businesses}
          businessId={business.id}
          name={business.name}
          area=""
        />
        <ButtonLink href={`/profiles/${business.slug}`} variant="secondary">
          Ver como o cliente vê
        </ButtonLink>
      </div>
      {level ? <LevelBadge summary={level} href="/points" /> : null}
      {business.moderationStatus !== 'approved' ? (
        <Notice tone="warning" title="Este negócio não aparece na busca">
          O cadastro ainda não está aprovado.
        </Notice>
      ) : null}
      {GROUPS.map(([title, links]) => (
        <LinkGroup
          key={title}
          title={title}
          links={links.map(([label, area]) => [label, `${routes.business}/${business.id}/${area}`])}
        />
      ))}
    </div>
  );
}
