import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { postAcceptContact } from '../screens/requests/contact';
import { PostAcceptLink } from '../screens/requests/PostAcceptLink';

const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

const base = {
  role: 'customer',
  status: 'accepted',
  acceptedQuoteId: 'b0e4c7a2-1111-4a11-8a11-0000000000d1',
  businessName: 'Elétrica Exemplo',
  businessSlug: 'eletrica-exemplo',
  customerName: 'Pessoa Teste',
  customerPhone: null,
} as unknown as Parameters<typeof postAcceptContact>[0];

const openURL = jest.spyOn(Linking, 'openURL');

beforeEach(() => {
  mockRequest.mockReset();
  openURL.mockReset().mockResolvedValue(undefined);
});

describe('contato depois do aceite no app', () => {
  it('sem aceite ou cancelado não há contato', () => {
    expect(postAcceptContact({ ...base, acceptedQuoteId: null, status: 'quoted' })).toBeNull();
    expect(postAcceptContact({ ...base, status: 'cancelled' })).toBeNull();
  });

  it('o cliente abre o atalho do negócio escolhido pela API', async () => {
    mockRequest.mockResolvedValue({
      businessName: 'Elétrica Exemplo',
      url: 'https://wa.me/5519900000000?text=oi',
    });
    await render(<PostAcceptLink contact={postAcceptContact(base)} requestId="req-1" />);
    expect(screen.getByText(/não confirma envio nem muda o pedido/)).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Falar com Elétrica Exemplo no WhatsApp' }),
    );
    await screen.findByRole('button', { name: 'Falar com Elétrica Exemplo no WhatsApp' });
    expect(mockRequest).toHaveBeenCalledWith(
      '/profiles/eletrica-exemplo/whatsapp',
      expect.anything(),
    );
    expect(openURL).toHaveBeenCalledWith('https://wa.me/5519900000000?text=oi');
  });

  it('o profissional abre o WhatsApp do cliente direto, sem chamar a API', async () => {
    const contact = postAcceptContact({
      ...base,
      role: 'provider',
      customerPhone: '+5519987654321',
    });
    await render(<PostAcceptLink contact={contact} requestId="req-1" />);
    await fireEvent.press(
      screen.getByRole('button', { name: 'Falar com Pessoa Teste no WhatsApp' }),
    );
    expect(openURL).toHaveBeenCalledWith('https://wa.me/5519987654321');
    // Só o registro do atalho; nada busca o link do perfil.
    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(mockRequest).toHaveBeenCalledWith('/events', expect.anything(), expect.anything());
  });

  it('falha da API mostra o erro e não abre nada', async () => {
    mockRequest.mockRejectedValue(new Error('offline'));
    await render(<PostAcceptLink contact={postAcceptContact(base)} requestId="req-1" />);
    await fireEvent.press(
      screen.getByRole('button', { name: 'Falar com Elétrica Exemplo no WhatsApp' }),
    );
    expect(await screen.findByText(/Algo falhou do nosso lado/)).toBeOnTheScreen();
    expect(openURL).not.toHaveBeenCalled();
  });
});
