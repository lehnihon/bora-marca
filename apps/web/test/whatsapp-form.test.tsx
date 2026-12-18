import type { Shop } from '@bora-marca/contracts';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

import { WhatsappForm } from '../screens/orders/CartForms';

const shop = {
  businessName: 'Loja Alfa',
  businessSlug: 'loja-alfa',
  timezone: 'America/Sao_Paulo',
  whatsappUrl: null,
  canOrder: true,
  products: [],
} satisfies Shop;

const lines = [
  {
    quantity: 1,
    optionIds: [],
    product: {
      id: 'p1',
      name: 'Bolo',
      description: null,
      priceType: 'on_request' as const,
      priceMinMinor: null,
      priceMaxMinor: null,
      priceNote: null,
      productKind: 'product' as const,
      fulfillmentMode: 'pickup' as const,
      minimumLeadTimeMinutes: 0,
      optionGroups: [],
    },
  },
];

describe('mensagem do carrinho', () => {
  it('sem WhatsApp publicado, copia o texto e avisa se a cópia falhar', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValueOnce(undefined);
    writeText.mockRejectedValueOnce(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<WhatsappForm shop={shop} lines={lines} />);
    fireEvent.click(screen.getByRole('button', { name: 'Preparar mensagem' }));
    expect(await screen.findByText(/não publica WhatsApp/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Abrir WhatsApp' })).toBeNull();
    const copy = screen.getByRole('button', { name: 'Copiar pedido' });
    fireEvent.click(copy);
    await waitFor(() => {
      expect(screen.getByText('Pedido copiado.')).toBeTruthy();
    });
    expect(writeText.mock.calls[0]?.[0]).toContain('valor a confirmar');
    fireEvent.click(copy);
    await waitFor(() => {
      expect(screen.getByText(/Não foi possível copiar/)).toBeTruthy();
    });
  });
});
