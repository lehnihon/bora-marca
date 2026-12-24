import { Toaster } from '../components/Toaster';
import type { AdminRoleAssignment } from '@bora-marca/contracts';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiRequestError } from '../lib/api/errors';

const request = vi.fn();
const requestPage = vi.fn();
vi.mock('../lib/api/client', () => ({ api: { request, requestPage } }));

const { AccessScreen } = await import('../screens/access/AccessScreen');

const active: AdminRoleAssignment = {
  id: '6f1c2c1e-1d1b-4a77-9b4e-2f1f6c1d2a10',
  userId: 'user_moderator_1',
  role: 'moderator',
  grantedByUserId: 'user_admin_1',
  grantedAt: '2026-12-15T13:00:00.000Z',
  revokedAt: null,
};

function renderScreen(hasMore = false) {
  return render(
    <>
      <AccessScreen
        initial={{
          items: [active],
          page: { limit: 50, nextCursor: hasMore ? 'c2' : null, hasMore },
        }}
        timeZone="America/Sao_Paulo"
      />
      ,
      <Toaster />
    </>,
  );
}

async function expectNoAxeViolations(container: HTMLElement) {
  const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  expect(result.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

describe('tela de acessos administrativos', () => {
  beforeEach(() => {
    request.mockReset();
    requestPage.mockReset();
  });

  it('mostra a tabela com cabeçalhos, data no fuso do perfil e passa no axe', async () => {
    const { container } = renderScreen();
    const table = screen.getByRole('table');
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual(['Usuário', 'Papel', 'Situação', 'Concedido em', 'Concedido por', 'Ações']);
    expect(within(table).getByText('15/12/2026, 10:00')).toBeTruthy();
    expect(within(table).getByText('Ativo')).toBeTruthy();
    await expectNoAxeViolations(container);
  });

  it('concessão sem motivo é barrada no cliente; com motivo vai à API e entra na lista', async () => {
    renderScreen();
    await userEvent.click(screen.getByRole('button', { name: 'Conceder papel' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(request).not.toHaveBeenCalled();

    request.mockResolvedValueOnce({
      ...active,
      id: '7f1c2c1e-1d1b-4a77-9b4e-2f1f6c1d2a10',
      userId: 'user_new',
      role: 'admin',
    });
    await userEvent.type(screen.getByLabelText('ID do usuário'), 'user_new');
    await userEvent.click(screen.getByRole('combobox', { name: 'Papel' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Administração' }));
    await userEvent.type(screen.getByLabelText('Motivo'), 'Plantão de suporte');
    await userEvent.click(screen.getByRole('button', { name: 'Conceder papel' }));
    await waitFor(() => {
      expect(request).toHaveBeenCalledTimes(1);
    });
    expect(request.mock.calls[0]?.[0]).toBe('/admin/role-assignments');
    expect(request.mock.calls[0]?.[2]).toMatchObject({
      method: 'POST',
      body: { userId: 'user_new', role: 'admin', reason: 'Plantão de suporte' },
    });
    expect(await screen.findByText('user_new')).toBeTruthy();
    expect(screen.getByText('Papel de Administração concedido')).toBeTruthy();
  });

  it('revogação exige motivo e confirmação; 409 mostra a consequência específica', async () => {
    renderScreen();
    await userEvent.click(
      screen.getByRole('button', { name: /Revogar Moderação de user_moderator_1/ }),
    );
    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText(/perde o acesso deste papel/)).toBeTruthy();

    request.mockRejectedValueOnce(
      new ApiRequestError({ code: 'conflict', status: 409, message: 'x' }),
    );
    await userEvent.type(within(dialog).getByLabelText('Motivo da revogação'), 'Saiu da equipe');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Revogar papel' }));
    expect(await within(dialog).findByText(/último acesso de administração ativo/)).toBeTruthy();
    expect(within(dialog).getByLabelText<HTMLTextAreaElement>('Motivo da revogação').value).toBe(
      'Saiu da equipe',
    );

    request.mockResolvedValueOnce({ ...active, revokedAt: '2026-12-15T14:00:00.000Z' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Revogar papel' }));
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull();
    });
    expect(request.mock.calls[1]?.[0]).toBe(`/admin/role-assignments/${active.id}/revoke`);
    expect(screen.getByText(/Revogado em/)).toBeTruthy();
    expect(screen.getByText('Papel de Moderação revogado')).toBeTruthy();
  });

  it('carrega mais pelo cursor', async () => {
    requestPage.mockResolvedValueOnce({
      items: [{ ...active, id: '8f1c2c1e-1d1b-4a77-9b4e-2f1f6c1d2a10', userId: 'user_older' }],
      page: { limit: 50, nextCursor: null, hasMore: false },
    });
    renderScreen(true);
    await userEvent.click(screen.getByRole('button', { name: 'Carregar mais' }));
    expect(await screen.findByText('user_older')).toBeTruthy();
    expect(requestPage.mock.calls[0]?.[0]).toBe('/admin/role-assignments?limit=50&cursor=c2');
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).toBeNull();
  });
});
