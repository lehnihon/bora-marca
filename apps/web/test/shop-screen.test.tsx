import type { Shop, ShopProduct } from '@bora-marca/contracts';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('../lib/api/client', () => ({ api: { request: vi.fn() } }));

import { ShopScreen } from '../screens/orders/ShopScreen';
import { clearCart, getCart } from '../screens/orders/cart-store';

const product: ShopProduct = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Bolo',
  description: null,
  priceType: 'fixed',
  priceMinMinor: 4000,
  priceMaxMinor: null,
  priceNote: null,
  productKind: 'product',
  fulfillmentMode: 'pickup',
  minimumLeadTimeMinutes: 0,
  optionGroups: [],
};
const shop = (slug: string, name: string): Shop => ({
  businessName: name,
  businessSlug: slug,
  timezone: 'America/Sao_Paulo',
  whatsappUrl: null,
  canOrder: true,
  products: [product],
});

async function add() {
  await userEvent.click(screen.getByRole('button', { name: 'Adicionar ao carrinho' }));
}

beforeEach(() => {
  clearCart();
});

describe('troca de fornecedor no carrinho', () => {
  it('mantém o carrinho ao trocar de página e só troca depois de decidir', async () => {
    const first = render(<ShopScreen shop={shop('doces-a', 'Doces A')} />);
    await add();
    await waitFor(() => {
      expect(getCart()?.lines).toHaveLength(1);
    });
    first.unmount();

    render(<ShopScreen shop={shop('doces-b', 'Doces B')} />);
    expect(screen.getByText('Seu carrinho é de Doces A')).toBeTruthy();
    await add();
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog.textContent).toContain('1 item de Doces A');
    // Sem decisão, nada muda.
    expect(getCart()?.businessSlug).toBe('doces-a');

    await userEvent.click(screen.getByRole('button', { name: 'Manter o carrinho atual' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(getCart()?.businessSlug).toBe('doces-a');
    expect(getCart()?.lines).toHaveLength(1);

    await add();
    await userEvent.click(await screen.findByRole('button', { name: 'Esvaziar e adicionar' }));
    expect(getCart()?.businessSlug).toBe('doces-b');
    expect(getCart()?.lines).toHaveLength(1);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});
