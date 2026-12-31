import type { MyPlan, PlanOffer } from '@bora-marca/contracts';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
vi.mock('../lib/api/client', () => ({ api: { request: vi.fn() } }));

import { api } from '../lib/api/client';
import { PlanScreen } from '../screens/account/PlanScreen';

const offers: PlanOffer[] = [
  {
    code: 'customer_pro',
    name: 'Cliente Pro',
    audience: 'customer',
    amountMinor: 1990,
    currency: 'BRL',
    cycle: 'monthly',
  },
  {
    code: 'professional_plus',
    name: 'Profissional Plus',
    audience: 'professional',
    amountMinor: null,
    currency: 'BRL',
    cycle: 'monthly',
  },
];
const billing = {
  subscriptionId: '00000000-0000-4000-8000-000000000001',
  billed: true,
  cancelRequested: false,
  paymentFailed: false,
};
const empty: MyPlan = { customerPro: null, professional: [], monthlyCreditQuota: 0 };
// eslint-disable-next-line @typescript-eslint/unbound-method
const request = vi.mocked(api.request);

beforeEach(() => {
  request.mockReset();
  refresh.mockReset();
});

describe('tela de planos', () => {
  it('mostra o preço em reais, o que o plano dá e explica que o cartão não passa pela plataforma', async () => {
    render(
      <PlanScreen
        accountType="customer"
        offers={offers}
        plan={empty}
        businesses={[]}
        justPaid={false}
      />,
    );
    expect(screen.getByText(/R\$\s?19,90 por mês/)).toBeTruthy();
    expect(screen.getByText('Plano gratuito')).toBeTruthy();
    expect(screen.queryByText('Profissional Plus')).toBeNull();
    expect(document.body.textContent).toContain('não recebe nem guarda dados do seu cartão');
    const results = await axe.run(document.body, { rules: { region: { enabled: false } } });
    expect(results.violations).toEqual([]);
  });

  it('assinar abre o checkout hospedado', async () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { assign });
    request.mockResolvedValue({ url: 'https://pay.example.test/bill_1' });
    render(
      <PlanScreen
        accountType="customer"
        offers={offers}
        plan={empty}
        businesses={[]}
        justPaid={false}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Assinar' }));
    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('https://pay.example.test/bill_1');
    });
    expect(request.mock.calls[0]?.[0]).toBe('/billing/checkout');
    vi.unstubAllGlobals();
  });

  it('plano profissional sem negócio explica o que falta', () => {
    render(
      <PlanScreen
        accountType="professional"
        offers={[{ ...offers[1], amountMinor: 4990 } as PlanOffer]}
        plan={empty}
        businesses={[]}
        justPaid={false}
      />,
    );
    expect(screen.getByText('Para assinar, você precisa administrar um negócio.')).toBeTruthy();
  });

  it('profissional vê só o próprio plano, com a situação de cada negócio', () => {
    render(
      <PlanScreen
        accountType="professional"
        offers={offers}
        plan={{
          ...empty,
          professional: [
            {
              planCode: 'professional_plus',
              businessName: 'Elétrica Exemplo',
              endsAt: '2030-02-10T12:00:00.000Z',
              ...billing,
              cancelRequested: true,
            },
          ],
        }}
        businesses={[]}
        justPaid={false}
      />,
    );
    expect(screen.queryByText('Cliente Pro')).toBeNull();
    expect(screen.getByText('Preço ainda não definido')).toBeTruthy();
    expect(screen.getByText('Não renova')).toBeTruthy();
    expect(document.body.textContent).toContain('sem garantia de topo');
  });

  it('plano ativo oferece cancelar a renovação e avisa cobrança recusada', async () => {
    request.mockResolvedValue({ id: billing.subscriptionId });
    const plan: MyPlan = {
      ...empty,
      customerPro: { endsAt: '2030-02-10T12:00:00.000Z', ...billing, paymentFailed: true },
    };
    render(
      <PlanScreen
        accountType="customer"
        offers={offers}
        plan={plan}
        businesses={[]}
        justPaid={false}
      />,
    );
    expect(screen.getByText('A última cobrança não foi aprovada')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Assinar' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar renovação' }));
    await waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
    expect(request.mock.calls[0]?.[0]).toBe(
      `/billing/subscriptions/${billing.subscriptionId}/cancel`,
    );
  });

  it('depois do pagamento, sem plano ainda, avisa que está confirmando', () => {
    render(
      <PlanScreen accountType="customer" offers={offers} plan={empty} businesses={[]} justPaid />,
    );
    expect(screen.getByText('Estamos confirmando o pagamento')).toBeTruthy();
  });
});
