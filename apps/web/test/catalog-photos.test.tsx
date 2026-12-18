import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/api/client', () => ({ api: { request: vi.fn() } }));
vi.mock('../lib/api/media', () => ({ waitForMedia: vi.fn() }));

import { api } from '../lib/api/client';
import { CatalogPhotos } from '../screens/business/CatalogPhotos';

const ID = '00000000-0000-4000-8000-000000000001';
const URL_ONE = 'https://media.example.test/a.webp';
// eslint-disable-next-line @typescript-eslint/unbound-method
const request = vi.mocked(api.request);

function renderPhotos() {
  return render(<CatalogPhotos businessId="b1" itemId="s1" itemName="Corte" kind="service" />);
}

beforeEach(() => {
  request.mockReset();
});

describe('fotos de serviço e produto', () => {
  it('lista as fotos com texto alternativo e deixa remover uma', async () => {
    request.mockResolvedValueOnce({ items: [{ mediaId: ID, url: URL_ONE }], used: 1, limit: 5 });
    const { container } = renderPhotos();
    expect(await screen.findByAltText('Foto 1 de Corte')).toBeTruthy();
    expect(screen.getByText('1 de 5 fotos em uso.')).toBeTruthy();
    expect((await axe.run(container)).violations).toEqual([]);

    request.mockResolvedValueOnce({ items: [], used: 0, limit: 5 });
    await userEvent.click(screen.getByRole('button', { name: 'Remover foto 1' }));
    await waitFor(() => {
      expect(screen.getByText(/Sem fotos/)).toBeTruthy();
    });
    expect(request).toHaveBeenLastCalledWith(
      `/businesses/b1/services/s1/photos/${ID}`,
      expect.anything(),
      { method: 'DELETE' },
    );
  });

  it('com o limite cheio, não oferece novo envio e explica o motivo', async () => {
    const items = Array.from({ length: 5 }, (_, index) => ({
      mediaId: `00000000-0000-4000-8000-00000000000${String(index + 1)}`,
      url: URL_ONE,
    }));
    request.mockResolvedValueOnce({ items, used: 5, limit: 5 });
    renderPhotos();
    expect(await screen.findByText(/limite de fotos foi atingido/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Adicionar foto' })).toBeNull();
  });
});
