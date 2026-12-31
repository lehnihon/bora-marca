'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { cn } from '../lib/cn';
import { businessMode } from '../lib/business-mode';
import { routes } from '../lib/navigation';
import { BrandMarkIcon } from './icons';
import { TabIcon } from './TabIcons';

const TABS = [
  { href: routes.home, label: 'Início', icon: 'home' },
  { href: routes.requests, label: 'Propostas', icon: 'proposals' },
  { href: routes.book, label: 'Marcar', icon: 'agenda' },
  { href: routes.appointments, label: 'Agenda', icon: 'agenda' },
  { href: routes.account, label: 'Conta', icon: 'account' },
] as const;

const PRO_TABS = [
  { area: 'today', label: 'Hoje', icon: 'today' },
  { area: 'promotions', label: 'Promoções', icon: 'promotions' },
  { area: 'agenda', label: 'Agenda', icon: 'agenda' },
  { area: 'items', label: 'Catálogo', icon: 'catalog' },
  { area: '', label: 'Negócio', icon: 'business' },
] as const;

/** Abas do cliente ou, para quem atende, as do negócio aberto (ou do escolhido). */
function useTabs(professional: boolean, defaultBusinessId: string | undefined) {
  const pathname = usePathname();
  const business = businessMode(pathname);
  if (!business && !professional) {
    return TABS.map((tab) => ({
      ...tab,
      current: tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href),
      main: tab.href === routes.book,
    }));
  }
  // Fora das telas do negócio (Alertas, Pontos, conta) o menu continua o mesmo.
  const businessId = business?.businessId ?? defaultBusinessId;
  if (!businessId) {
    return [
      {
        href: routes.business,
        label: 'Meu negócio',
        icon: 'business' as const,
        current: pathname.startsWith(routes.business),
        main: false,
      },
    ];
  }
  const base = `${routes.business}/${businessId}`;
  return PRO_TABS.map(({ area, ...tab }) => ({
    ...tab,
    href: area ? `${base}/${area}` : base,
    current: business?.area === area,
    main: area === 'agenda',
  }));
}

const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus no-underline';

/** Menu do topo, do tablet para cima: todos os itens iguais; a aba atual ganha o fundo suave. */
export function TopNav({
  professional = false,
  businessId,
}: {
  readonly professional?: boolean;
  /** Negócio escolhido, para o menu das páginas fora dele. */
  readonly businessId?: string | undefined;
}) {
  const tabs = useTabs(professional, businessId);
  return (
    <nav aria-label="Principal" className="hidden md:block">
      <ul className="flex items-center gap-1">
        {tabs.map(({ href, label, icon, current, main }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'flex min-h-11 items-center gap-2 rounded-md px-3 font-semibold',
                focus,
                current
                  ? 'bg-subtle text-ink'
                  : 'text-ink-secondary hover:bg-subtle hover:text-ink',
              )}
            >
              {main ? <BrandMarkIcon /> : <TabIcon name={icon} />}
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Barra flutuante do celular, com o botão da marca no centro, metade para fora. */
export function TabBar({
  professional = false,
  businessId,
}: {
  readonly professional?: boolean;
  /** Negócio escolhido, para o menu das páginas fora dele. */
  readonly businessId?: string | undefined;
}) {
  const tabs = useTabs(professional, businessId);
  // Só anima a aba tocada, não a que já estava aberta ao carregar.
  const [tapped, setTapped] = useState<string | null>(null);
  return (
    <nav
      aria-label="Abas"
      className="fixed inset-x-3 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 rounded-[28px] border border-border-subtle bg-raised shadow-lg md:hidden"
    >
      <ul className="grid auto-cols-fr grid-flow-col px-1">
        {tabs.map(({ href, label, icon, current, main }) => (
          <li key={href} className="relative">
            <Link
              href={href}
              aria-current={current ? 'page' : undefined}
              onClick={() => {
                setTapped(href);
              }}
              className={cn(
                'flex h-16 flex-col items-center justify-center gap-0.5 rounded-md text-xs font-semibold',
                focus,
                current ? 'text-brand-primary' : 'text-ink-secondary',
              )}
            >
              {main ? (
                <>
                  <span
                    className={cn(
                      'absolute top-0 left-1/2 flex size-15 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 bg-action-accent text-brand-primary transition duration-base motion-reduce:transition-none',
                      current ? 'scale-110 border-brand-primary' : 'border-raised',
                    )}
                  >
                    <BrandMarkIcon
                      className={cn('size-8', current && tapped === href && 'tab-squash')}
                    />
                  </span>
                  <span className="sr-only">{label}</span>
                </>
              ) : (
                <>
                  <TabIcon name={icon} active={current} animate={current && tapped === href} />
                  {label}
                </>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
