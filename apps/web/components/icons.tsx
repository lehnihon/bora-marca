import { levelIconPaths } from '@bora-marca/brand';
import type { ReactNode } from 'react';

/** Ícones de linha do app, decorativos: o texto ao lado é o nome acessível. */
function Icon({ children, filled }: { readonly children: ReactNode; readonly filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-6 shrink-0"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const HomeIcon = () => (
  <Icon>
    <path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z" />
  </Icon>
);
export const ChatIcon = () => (
  <Icon>
    <path d="M4 5h16v11H9l-5 4z" />
  </Icon>
);
export const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);
/** Os pontos da marca com o check: o desenho do botão central. */
export const BrandMarkIcon = ({ className = 'size-6' }: { readonly className?: string }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className={`shrink-0 ${className}`}>
    <g fill="currentColor">
      {[
        [6, 6],
        [16, 6],
        [26, 6],
        [6, 16],
        [16, 16],
        [6, 26],
        [16, 26],
        [26, 26],
      ].map(([x, y]) => (
        <circle key={`${String(x)}-${String(y)}`} cx={x} cy={y} r="3.4" />
      ))}
    </g>
    <circle cx="26" cy="16" r="6" className="fill-raised" />
    <path
      d="M23 16l2.2 2.2 4-4.4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
export const BellIcon = () => (
  <Icon>
    <path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />
  </Icon>
);

export const InfoIcon = () => (
  <Icon>
    <path d="M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01" />
  </Icon>
);
export const CalendarIcon = () => (
  <Icon>
    <path d="M4 6h16v15H4zM4 10h16M8 3v5M16 3v5" />
  </Icon>
);
export const UserIcon = () => (
  <Icon>
    <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6" />
  </Icon>
);
export const ChevronIcon = () => (
  <Icon>
    <path d="M9 5l7 7-7 7" />
  </Icon>
);
export const HeartIcon = ({ filled }: { readonly filled: boolean }) => (
  <Icon filled={filled}>
    <path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z" />
  </Icon>
);
export const SunIcon = () => (
  <Icon>
    <path d="M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" />
  </Icon>
);
export const TagIcon = () => (
  <Icon>
    <path d="M4 4h7l9 9-7 7-9-9zM8.5 8.5h.01" />
  </Icon>
);
export const StoreIcon = () => (
  <Icon>
    <path d="M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6" />
  </Icon>
);
export const FilterIcon = () => (
  <Icon>
    <path d="M4 6h16M7 12h10M10 18h4" />
  </Icon>
);
export const WhatsappIcon = () => (
  <Icon>
    <path d="M4 20l1.5-4.5A8 8 0 118.5 18.5zM9 9c0 4 2 6 6 6l1-2-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z" />
  </Icon>
);
/** Um desenho por nível (1 a 5), o mesmo do app. */
export const LevelIcon = ({ order }: { readonly order: number }) => (
  <Icon>
    <path d={levelIconPaths[order - 1] ?? levelIconPaths[0]} />
  </Icon>
);
export const MapPinIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-11 shrink-0 fill-current">
    <path d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.5a2.5 2.5 0 010 5z" />
  </svg>
);
