import { Toaster } from '../components/Toaster';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { LocationScreen } from '../screens/business/LocationScreen';
import { ItemFormScreen } from '../screens/business/ItemFormScreen';
import { StaffFormScreen } from '../screens/business/StaffFormScreen';

jest.mock('expo-router', () => ({ useRouter: jest.fn(), useFocusEffect: jest.fn() }));
const mockRequest = jest.fn();
const mockRequestPage = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: {
    request: (...args: unknown[]): unknown => mockRequest(...args),
    requestPage: (...args: unknown[]): unknown => mockRequestPage(...args),
  },
}));

const back = jest.fn();
const BUSINESS = 'b0e4c7a2-1111-4a11-8a11-0000000000a1';
const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000a2';

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ back, push: jest.fn() });
  back.mockReset();
  mockRequest.mockReset();
  mockRequestPage.mockReset();
});

describe('catálogo e equipe no app', () => {
  it('cadastra um item de pedido sem perguntar local nem duração', async () => {
    mockRequestPage.mockResolvedValue({
      items: [{ id: ID, name: 'Alimentos', slug: 'alimentos', parentSlug: null }],
    });
    mockRequest.mockResolvedValue({ id: ID });
    await render(<ItemFormScreen businessId={BUSINESS} itemId="new" />);
    await fireEvent.changeText(await screen.findByLabelText('Nome'), 'Bolo de milho');
    await fireEvent.press(await screen.findByRole('radio', { name: 'Alimentos' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Faz um pedido' }));
    expect(screen.queryByLabelText('Duração em minutos')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar item' }));
    await waitFor(() => {
      expect(back).toHaveBeenCalled();
    });
    expect(mockRequest).toHaveBeenCalledWith(
      `/businesses/${BUSINESS}/items`,
      expect.anything(),
      expect.objectContaining({
        method: 'POST',
        body: expect.objectContaining({
          name: 'Bolo de milho',
          action: 'order',
          fulfillmentMode: null,
          durationMinutes: null,
          priceType: 'on_request',
        }) as unknown,
      }),
    );
  });

  it('cadastra um profissional ligado aos serviços escolhidos', async () => {
    mockRequestPage.mockResolvedValue({
      items: [{ id: ID, name: 'Visita técnica', action: 'book' }],
    });
    mockRequest.mockResolvedValue({ id: ID });
    await render(<StaffFormScreen businessId={BUSINESS} staffId="new" />);
    await fireEvent.changeText(await screen.findByLabelText('Nome'), 'Ana Souza');
    await fireEvent.press(screen.getByTestId(`field-service_${ID}`));
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar profissional' }));
    await waitFor(() => {
      expect(back).toHaveBeenCalled();
    });
    expect(mockRequest).toHaveBeenCalledWith(`/businesses/${BUSINESS}/staff`, expect.anything(), {
      method: 'POST',
      body: {
        displayName: 'Ana Souza',
        bio: null,
        isSelf: false,
        isActive: true,
        itemIds: [ID],
      },
    });
  });

  const location = {
    citySlug: 'socorro',
    postalCode: null,
    addressLine1: null,
    addressLine2: null,
    neighborhoodSlug: null,
    visibility: 'neighborhood_only',
    source: null,
    point: null,
  };
  async function openLocation() {
    mockRequestPage.mockResolvedValue({
      items: [
        {
          id: ID,
          name: 'Socorro',
          slug: 'socorro',
          center: { latitude: -22.59, longitude: -46.53 },
        },
      ],
    });
    mockRequest.mockImplementation((path: string) =>
      Promise.resolve(
        path.endsWith('/management')
          ? { cityName: 'Socorro' }
          : path.endsWith('/reverse')
            ? { addressLine1: 'Rua do Ponto', postalCode: null, neighborhoodSlug: null }
            : location,
      ),
    );
    await render(
      <>
        <LocationScreen businessId={BUSINESS} />
        <Toaster />
      </>,
    );
    await screen.findByRole('button', { name: 'Marcar no mapa' });
  }
  const saves = () =>
    (mockRequest.mock.calls as unknown[][]).filter(
      ([, , options]) => (options as { method?: string } | undefined)?.method === 'PUT',
    );

  it('não salva o endereço sem o ponto no mapa', async () => {
    await openLocation();
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar endereço' }));
    expect(
      (await screen.findAllByText(/Marque no mapa onde fica o seu negócio/)).length,
    ).toBeGreaterThan(0);
    expect(saves()).toHaveLength(0);
  });

  it('marca o ponto arrastando o mapa e salva', async () => {
    await openLocation();
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar no mapa' }));
    // Sem arrastar, o meio do bairro não vale como endereço.
    await fireEvent.press(await screen.findByRole('button', { name: 'Confirmar ponto' }));
    expect(screen.getByText(/antes de confirmar/)).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('location-map'), 'regionDidChange', {
      nativeEvent: { userInteraction: true, center: [-46.5301, -22.5902] },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar ponto' }));
    expect(await screen.findByDisplayValue('Rua do Ponto')).toBeOnTheScreen();
    await fireEvent.press(await screen.findByRole('button', { name: 'Salvar endereço' }));
    expect(await screen.findByText('Endereço salvo')).toBeOnTheScreen();
    expect(saves()[0]?.[2]).toEqual({
      method: 'PUT',
      body: {
        postalCode: null,
        addressLine1: 'Rua do Ponto',
        addressLine2: null,
        neighborhoodSlug: null,
        visibility: 'neighborhood_only',
        pin: { latitude: -22.5902, longitude: -46.5301, source: 'manual_pin', accuracyM: null },
      },
    });
  });
});
