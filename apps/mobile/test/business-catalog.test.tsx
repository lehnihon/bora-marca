import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { LocationScreen } from '../screens/business/LocationScreen';
import { ProductFormScreen } from '../screens/business/ProductFormScreen';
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
  it('cadastra um produto com uma variação', async () => {
    mockRequestPage.mockResolvedValue({
      items: [{ id: ID, name: 'Alimentos', slug: 'alimentos', parentSlug: null }],
    });
    mockRequest.mockResolvedValue({ id: ID });
    await render(<ProductFormScreen businessId={BUSINESS} productId="new" />);
    await fireEvent.changeText(await screen.findByLabelText('Nome do produto'), 'Bolo de milho');
    await fireEvent.press(screen.getByTestId('field-categorySlug'));
    await fireEvent.press(await screen.findByRole('radio', { name: 'Alimentos' }));
    await fireEvent.press(
      screen.getByRole('button', { name: 'Adicionar variação (tamanho, sabor…)' }),
    );
    await fireEvent.changeText(screen.getByLabelText('O que o cliente escolhe'), 'Tamanho');
    await fireEvent.changeText(screen.getByLabelText('Opção 1: nome'), 'Grande');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar produto' }));
    await waitFor(() => {
      expect(back).toHaveBeenCalled();
    });
    expect(mockRequest).toHaveBeenCalledWith(
      `/businesses/${BUSINESS}/products`,
      expect.anything(),
      expect.objectContaining({
        method: 'POST',
        body: expect.objectContaining({
          name: 'Bolo de milho',
          priceType: 'on_request',
          optionGroups: [
            {
              name: 'Tamanho',
              minSelections: 0,
              maxSelections: 1,
              options: [{ name: 'Grande', additionalPriceMinor: 0, isAvailable: true }],
            },
          ],
        }) as unknown,
      }),
    );
  });

  it('cadastra um profissional ligado aos serviços escolhidos', async () => {
    mockRequestPage.mockResolvedValue({ items: [{ id: ID, name: 'Visita técnica' }] });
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
        serviceIds: [ID],
      },
    });
  });

  it('salva o endereço sem posição quando o GPS não foi pedido', async () => {
    const location = {
      postalCode: null,
      addressLine1: null,
      addressLine2: null,
      neighborhoodSlug: null,
      visibility: 'neighborhood_only',
      source: null,
    };
    mockRequestPage.mockResolvedValue({ items: [{ id: ID, name: 'Socorro', slug: 'socorro' }] });
    mockRequest.mockImplementation((path: string) =>
      Promise.resolve(path.endsWith('/management') ? { cityName: 'Socorro' } : location),
    );
    await render(<LocationScreen businessId={BUSINESS} />);
    await fireEvent.changeText(await screen.findByLabelText('Rua e número, opcional'), 'Rua A, 10');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar endereço' }));
    expect(await screen.findByText('Endereço salvo')).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenLastCalledWith(
      `/businesses/${BUSINESS}/location`,
      expect.anything(),
      {
        method: 'PUT',
        body: {
          postalCode: null,
          addressLine1: 'Rua A, 10',
          addressLine2: null,
          neighborhoodSlug: null,
          visibility: 'neighborhood_only',
          gps: null,
        },
      },
    );
  });
});
