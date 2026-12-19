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
  slug: 'eletrica-exemplo',
  name: 'Elétrica Exemplo',
  description: 'Instalações e reparos.',
  logoUrl: null,
  cityName: 'Socorro',
  neighborhood: 'Centro',
  categories: ['Elétrica'],
  services: [],
  products: [],
  hasWhatsapp: false,
  hours: [{ weekday: 1, start: '08:00', end: '18:00' }],
  acceptsBooking: false,
  professional: false,
  reviews: { average: null, count: 0 },
  communityFeatured: false,
};

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ push });
  push.mockReset();
  mockRequest.mockReset().mockResolvedValue(profile);
});

describe('perfil do negócio no app', () => {
  it('mostra horários e só oferece o que o perfil permite', async () => {
    await render(<BusinessProfileScreen slug="eletrica-exemplo" />);
    expect(await screen.findByText('Segunda: 08:00 às 18:00')).toBeOnTheScreen();
    expect(screen.getByText('Ainda sem avaliações.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Agendar horário' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ver produtos' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Falar no WhatsApp' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Pedir orçamento' }));
    expect(push).toHaveBeenCalledWith({
      pathname: '/quote/[slug]',
      params: { slug: 'eletrica-exemplo' },
    });
  });
});
