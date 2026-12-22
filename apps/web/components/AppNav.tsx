'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '../lib/cn';
import { businessMode } from '../lib/business-mode';
import { routes } from '../lib/navigation';
import {
  CalendarIcon,
  ChatIcon,
  HomeIcon,
  PlusIcon,
  StoreIcon,
  SunIcon,
  TagIcon,
  UserIcon,
} from './icons';

const TABS = [
  { href: routes.home, label: 'Início', Icon: HomeIcon },
  { href: routes.requests, label: 'Propostas', Icon: ChatIcon },
  { href: routes.book, label: 'Marcar', Icon: PlusIcon },
  { href: routes.appointments, label: 'Agenda', Icon: CalendarIcon },
  { href: routes.account, label: 'Conta', Icon: UserIcon },
] as const;

const PRO_TABS = [
  { area: 'today', label: 'Hoje', Icon: SunIcon },
  { area: 'opportunities', label: 'Propostas', Icon: ChatIcon },
  { area: 'agenda', label: 'Agenda', Icon: CalendarIcon },
  { area: 'services', label: 'Catálogo', Icon: TagIcon },
  { area: '', label: 'Negócio', Icon: StoreIcon },
] as const;

/** Abas do cliente ou, dentro de um negócio, as do modo profissional. */
function useTabs() {
  const pathname = usePathname();
  const business = businessMode(pathname);
  if (!business) {
    return TABS.map((tab) => ({
      ...tab,
      current: tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href),
      main: tab.href === routes.book,
    }));
  }
  const base = `${routes.business}/${business.businessId}`;
  return PRO_TABS.map(({ area, ...tab }) => ({
    ...tab,
    href: area ? `${base}/${area}` : base,
    current: business.area === area,
    main: area === 'agenda',
  }));
}

const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus no-underline';

/** Menu do topo, do tablet para cima; "Negócios" fica só aqui (no celular está em Conta). */
export function TopNav() {
  const tabs = useTabs();
  const inBusiness = businessMode(usePathname()) !== null;
  // "Negócios" é a porta para o modo profissional; dentro dele a volta fica na faixa do negócio.
  const items = inBusiness
    ? tabs
    : [
        ...tabs,
        { href: routes.business, label: 'Negócios', Icon: null, current: false, main: false },
      ];
  return (
    <nav aria-label="Principal" className="hidden md:block">
      <ul className="flex items-center gap-1">
        {items.map(({ href, label, Icon, current, main }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'flex min-h-11 items-center gap-2 rounded-md px-3 font-semibold',
                focus,
                main
                  ? 'bg-action-accent text-ink hover:brightness-95'
                  : current
                    ? 'bg-subtle text-ink'
                    : 'text-ink-secondary hover:bg-subtle hover:text-ink',
              )}
            >
              {Icon ? <Icon /> : null}
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Abas embaixo, só no celular, com "Marcar" em destaque no centro. */
export function TabBar() {
  const tabs = useTabs();
  return (
    <nav
      aria-label="Abas"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-raised pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {tabs.map(({ href, label, Icon, current, main }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold',
                focus,
                current ? 'text-brand-primary' : 'text-ink-secondary',
              )}
            >
              <span
                className={cn(
                  main
                    ? '-mt-7 flex size-14 items-center justify-center rounded-full border-4 border-canvas bg-action-accent text-ink'
                    : cn(
                        'flex h-7 w-12 items-center justify-center rounded-md',
                        current && 'bg-subtle',
                      ),
                )}
              >
                <Icon />
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
