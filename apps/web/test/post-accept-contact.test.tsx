import type { ServiceRequest } from '@bora-marca/contracts';
import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { postAcceptContact } from '../screens/requests/contact';
import { PostAcceptLink } from '../screens/requests/PostAcceptLink';

const base = {
  role: 'customer',
  status: 'accepted',
  acceptedQuoteId: 'b0e4c7a2-1111-4a11-8a11-0000000000d1',
  businessName: 'Elétrica Exemplo',
  businessSlug: 'eletrica-exemplo',
  customerName: 'Pessoa Teste',
  customerPhone: null,
} as unknown as ServiceRequest;

describe('contato depois do aceite', () => {
  it('cliente fala com o negócio escolhido; profissional, com o cliente', () => {
    expect(postAcceptContact(base)).toEqual({
      kind: 'business',
      businessSlug: 'eletrica-exemplo',
      businessName: 'Elétrica Exemplo',
    });
    expect(
      postAcceptContact({ ...base, role: 'provider', customerPhone: '+55 (19) 98765-4321' }),
    ).toEqual({
      kind: 'customer',
      url: 'https://wa.me/5519987654321',
      customerName: 'Pessoa Teste',
    });
  });

  it('antes do aceite, cancelado ou sem telefone não há contato', () => {
    expect(postAcceptContact({ ...base, acceptedQuoteId: null, status: 'quoted' })).toBeNull();
    expect(postAcceptContact({ ...base, status: 'cancelled' })).toBeNull();
    expect(postAcceptContact({ ...base, role: 'provider', customerPhone: null })).toBeNull();
  });

  it('o link avisa que é externo e não muda o pedido, sem violações de acessibilidade', async () => {
    const contact = postAcceptContact({
      ...base,
      role: 'provider',
      customerPhone: '+5519987654321',
    });
    render(<PostAcceptLink contact={contact} requestId="req-1" />);
    expect(screen.getByRole('link', { name: 'Falar com Pessoa Teste no WhatsApp' })).toBeTruthy();
    expect(document.body.textContent).toContain('não confirma envio nem muda o pedido');
    const results = await axe.run(document.body, { rules: { region: { enabled: false } } });
    expect(results.violations).toEqual([]);
  });
});
