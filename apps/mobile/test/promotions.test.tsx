import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { PromotionScreen } from '../screens/promotions/PromotionScreen';
// O filtro por bairro está desligado no lançamento (lib/features.ts); aqui ele é testado ligado.
jest.mock('../lib/features', () => ({ neighborhoodFilterEnabled: true }));

import { PromotionsSection } from '../screens/promotions/PromotionsSection';

jest.mock('expo-router', () => ({ useRouter: jest.fn() }));
const mockRequest = jest.fn();
const mockRequestPage = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: {
    request: (...args: unknown[]): unknown => mockRequest(...args),
    requestPage: (...args: unknown[]): unknown => mockRequestPage(...args),
  },
}));

let mockSession: object | null = null;
jest.mock('../lib/auth/client', () => ({
  authClient: { useSession: () => ({ data: mockSession }) },
}));

const push = jest.fn();
const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000d1';
const promotion = {
  id: ID,
  title: 'Tomadas em dobro',
  description: 'Na troca de tomadas, a segunda sai pela metade do preço.',
  offerTerms: 'Válida de segunda a quinta.',
  businessName: 'Elétrica Exemplo Central',
  businessSlug: 'eletrica-exemplo-central',
  categoryName: 'Elétrica',
  cityName: 'Socorro',
  logoUrl: null,
  endsAt: '2030-01-20T12:00:00.000Z',
};
const cities = (path: string) =>
  Promise.resolve({
    items: path.includes('/neighborhoods')
      ? [{ id: ID, name: 'Centro', slug: 'centro', precision: 'neighborhood' }]
      : [{ id: ID, name: 'Socorro', slug: 'socorro' }],
    page: { limit: 50, hasMore: false, nextCursor: null },
  });

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ push });
  mockRequest.mockReset();
  mockRequestPage.mockReset();
  push.mockReset();
  mockSession = null;
});

describe('promoções no app', () => {
  it('lista as promoções da cidade sem selo de patrocínio e abre o detalhe', async () => {
    mockRequestPage.mockImplementation(cities);
    mockRequest.mockResolvedValue([promotion]);
    await render(<PromotionsSection />);
    expect(await screen.findByText('Tomadas em dobro')).toBeOnTheScreen();
    expect(screen.getByText('Elétrica · Socorro')).toBeOnTheScreen();
    expect(screen.queryByText(/patrocin/i)).toBeNull();
    expect(mockRequest).toHaveBeenCalledWith('/cities/socorro/promotions', expect.anything());
    await fireEvent.press(screen.getByRole('button', { name: 'Ver promoção' }));
    expect(push).toHaveBeenCalledWith({
      pathname: '/promotions/[promotionId]',
      params: { promotionId: ID },
    });
  });

  it('o filtro por bairro refaz a busca com o bairro escolhido', async () => {
    mockRequestPage.mockImplementation(cities);
    mockRequest.mockResolvedValue([promotion]);
    await render(<PromotionsSection />);
    await fireEvent.press(await screen.findByRole('button', { name: /^Bairro:/ }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Centro' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Filtrar por bairro' }));
    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith(
        '/cities/socorro/promotions?neighborhood=centro',
        expect.anything(),
      );
    });
  });

  it('sem promoções mostra o estado vazio', async () => {
    mockRequestPage.mockImplementation(cities);
    mockRequest.mockResolvedValue([]);
    await render(<PromotionsSection />);
    expect(await screen.findByText('Nenhuma promoção ativa agora')).toBeOnTheScreen();
  });

  it('sem cidade ativa mostra o estado vazio, sem chamar as promoções', async () => {
    mockRequestPage.mockResolvedValue({
      items: [],
      page: { limit: 50, hasMore: false, nextCursor: null },
    });
    await render(<PromotionsSection />);
    expect(await screen.findByText('Nenhuma promoção ativa agora')).toBeOnTheScreen();
    expect(mockRequest).not.toHaveBeenCalled();
  });

  it('falha de rede mostra erro com nova tentativa', async () => {
    mockRequestPage.mockRejectedValueOnce(new Error('offline'));
    await render(<PromotionsSection />);
    expect(await screen.findByRole('button', { name: 'Tentar novamente' })).toBeOnTheScreen();
    mockRequestPage.mockImplementation(cities);
    mockRequest.mockResolvedValue([promotion]);
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Tomadas em dobro')).toBeOnTheScreen();
  });

  it('o detalhe mostra a oferta e leva ao login, sem perfil nem contato', async () => {
    mockRequest.mockResolvedValue(promotion);
    await render(<PromotionScreen promotionId={ID} />);
    expect(await screen.findByText(/segunda sai pela metade/)).toBeOnTheScreen();
    expect(screen.getByText(/Condições: Válida de segunda a quinta/)).toBeOnTheScreen();
    expect(screen.getByText(/combinados direto com ele/)).toBeOnTheScreen();
    expect(screen.queryByText(/WhatsApp|telefone/i)).toBeNull();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Entrar para ver o perfil completo ou denunciar' }),
    );
    expect(push).toHaveBeenCalledWith('/sign-in');
  });

  it('com sessão, abre o perfil e envia a denúncia', async () => {
    mockSession = { user: { id: ID } };
    mockRequest.mockResolvedValue(promotion);
    await render(<PromotionScreen promotionId={ID} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Ver o perfil' }));
    expect(push).toHaveBeenCalledWith({
      pathname: '/profiles/[slug]',
      params: { slug: promotion.businessSlug },
    });
    await fireEvent.changeText(screen.getByLabelText('O que há de errado'), 'Preço diferente');
    mockRequest.mockResolvedValue({ id: ID });
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar denúncia' }));
    expect(await screen.findByText('Denúncia enviada')).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenCalledWith(`/promotions/${ID}/reports`, expect.anything(), {
      method: 'POST',
      body: { reason: 'misleading_offer', details: 'Preço diferente' },
    });
  });
});
