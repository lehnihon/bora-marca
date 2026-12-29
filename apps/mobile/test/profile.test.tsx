import { fireEvent, render, screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { BusinessProfileScreen } from '../screens/profiles/BusinessProfileScreen';

jest.mock('expo-router', () => ({ useRouter: jest.fn() }));
const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

const push = jest.fn();
const profile = {
  id: '7f1f2b0a-1111-4222-8333-944455556666',
  slug: 'eletrica-exemplo',
  name: 'Elétrica Exemplo',
  description: 'Instalações e reparos.',
  logoUrl: null,
  coverUrl: null,
  coverAlt: null,
  galleryUrls: [],
  galleryAlts: [],
  cityName: 'Socorro',
  neighborhood: 'Centro',
  categories: ['Elétrica'],
  items: [],
  hasWhatsapp: false,
  verified: false,
  hours: [{ weekday: 1, start: '08:00', end: '18:00' }],
  acceptsBooking: false,
  professional: false,
  reviews: { average: null, count: 0 },
  timezone: 'America/Sao_Paulo',
  communityFeatured: false,
};

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ push });
  push.mockReset();
  mockRequest.mockReset();
  respond(profile);
});

/** Favoritos vêm de outra rota e não podem receber o perfil como resposta. */
function respond(body: unknown) {
  mockRequest.mockImplementation((path: string) =>
    Promise.resolve(path === '/me/favorites' ? [] : body),
  );
}

describe('perfil do negócio no app', () => {
  it('mostra horários e só oferece o que o perfil permite', async () => {
    await render(<BusinessProfileScreen slug="eletrica-exemplo" tab="about" />);
    expect(await screen.findByText('Segunda: 08:00 às 18:00')).toBeOnTheScreen();
    expect(screen.getByText('Ainda sem avaliações.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Marcar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ver produtos' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'WhatsApp' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Pedir orçamento' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Favoritar Elétrica Exemplo' })).toBeOnTheScreen();
  });

  it('mostra capa, galeria e fotos do serviço com texto alternativo', async () => {
    respond({
      ...profile,
      coverUrl: 'https://media.test/capa.webp',
      coverAlt: null,
      galleryUrls: ['https://media.test/galeria.webp'],
      galleryAlts: [],
      items: [
        {
          id: '7f1f2b0a-1111-4222-8333-944455550001',
          durationMinutes: 60,
          action: 'book',
          name: 'Troca de tomada',
          description: null,
          priceType: 'on_request',
          priceMinMinor: null,
          priceMaxMinor: null,
          priceNote: null,
          photoUrls: ['https://media.test/servico.webp'],
          photoAlts: [],
        },
      ],
    });
    await render(<BusinessProfileScreen slug="eletrica-exemplo" tab="items" />);
    expect(await screen.findByLabelText('Capa de Elétrica Exemplo')).toBeOnTheScreen();
    expect(screen.getByLabelText('Foto 1 de Troca de tomada')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Sobre' }));
    expect(screen.getByLabelText('Foto 1 de Elétrica Exemplo')).toBeOnTheScreen();
  });

  it('soma os itens escolhidos e leva o carrinho para dia e hora', async () => {
    respond({
      ...profile,
      items: [
        {
          id: '7f1f2b0a-1111-4222-8333-944455550002',
          durationMinutes: 0,
          action: 'order',
          name: 'Bolo de pote',
          description: null,
          priceType: 'fixed',
          priceMinMinor: 1200,
          priceMaxMinor: null,
          priceNote: null,
          photoUrls: [],
          photoAlts: [],
        },
      ],
    });
    await render(<BusinessProfileScreen slug="eletrica-exemplo" tab="items" />);
    const add = await screen.findByRole('button', { name: 'Adicionar Bolo de pote' });
    await fireEvent.press(add);
    await fireEvent.press(add);
    expect(screen.getByText(/R\$\s24,00/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Escolher dia e hora' }));
    expect(push).toHaveBeenCalledWith({
      pathname: '/book/[slug]',
      params: { slug: 'eletrica-exemplo', items: '7f1f2b0a-1111-4222-8333-944455550002:2' },
    });
  });

  it('permite apontar um erro, só como correção', async () => {
    await render(<BusinessProfileScreen slug="eletrica-exemplo" tab="about" />);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Informar um erro nesta página' }),
    );
    expect(screen.queryByText('Remover o perfil')).toBeNull();
    await fireEvent.changeText(
      screen.getByLabelText('Seu e-mail ou telefone'),
      'cliente@exemplo.test',
    );
    await fireEvent.changeText(
      screen.getByLabelText('Detalhes'),
      'O bairro informado está errado.',
    );
    mockRequest.mockResolvedValue({ id: 'x', dueAt: '2030-01-20T12:00:00.000Z' });
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar pedido' }));
    expect(await screen.findByText('Pedido recebido')).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenLastCalledWith(
      '/profiles/eletrica-exemplo/requests',
      expect.anything(),
      {
        method: 'POST',
        body: {
          type: 'correction',
          contact: 'cliente@exemplo.test',
          details: 'O bairro informado está errado.',
        },
      },
    );
  });
});
