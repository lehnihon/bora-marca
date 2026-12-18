import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { SidebarLink } from '../components/SidebarLink';

describe('contador de pendências no menu', () => {
  it('mostra o número em texto com o nome do módulo e passa no axe', async () => {
    const { container } = render(
      <nav aria-label="Módulos">
        <SidebarLink href="/claims" pending={3}>
          Reivindicações
        </SidebarLink>
      </nav>,
    );
    expect(screen.getByRole('link', { name: /Reivindicações\s*3\s*pendentes/ })).toBeTruthy();
    expect((await axe.run(container)).violations).toEqual([]);
  });

  it('sem pendência não mostra número', () => {
    render(
      <SidebarLink href="/claims" pending={0}>
        Reivindicações
      </SidebarLink>,
    );
    expect(screen.getByRole('link', { name: 'Reivindicações' })).toBeTruthy();
  });
});
