import { Toaster } from '../components/Toaster';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';

import { HoursScreen } from '../screens/business/HoursScreen';
import { ItemFormScreen } from '../screens/business/ItemFormScreen';

jest.mock('expo-router', () => ({ useRouter: jest.fn() }));
const mockRequest = jest.fn();
const mockRequestPage = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: {
    request: (...args: unknown[]): unknown => mockRequest(...args),
    requestPage: (...args: unknown[]): unknown => mockRequestPage(...args),
  },
}));

const back = jest.fn();
const BUSINESS = 'b0e4c7a2-1111-4a11-8a11-0000000000f1';
const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000f2';

beforeEach(() => {
  (useRouter as jest.Mock).mockReturnValue({ back, push: jest.fn() });
  back.mockReset();
  mockRequest.mockReset();
  mockRequestPage.mockReset().mockImplementation((path: string) =>
    Promise.resolve({
      items: path.startsWith('/categories')
        ? [{ id: ID, name: 'Elétrica', slug: 'eletrica', parentSlug: null }]
        : [],
    }),
  );
});

describe('gestão do negócio no app', () => {
  it('cadastra um item sob consulta com o DTO canônico', async () => {
    mockRequest.mockResolvedValue({ id: ID });
    await render(<ItemFormScreen businessId={BUSINESS} itemId="new" />);
    await fireEvent.changeText(await screen.findByLabelText('Nome'), 'Troca de tomada');
    await fireEvent.press(await screen.findByRole('radio', { name: 'Elétrica' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar item' }));
    await waitFor(() => {
      expect(back).toHaveBeenCalled();
    });
    expect(mockRequest).toHaveBeenCalledWith(`/businesses/${BUSINESS}/items`, expect.anything(), {
      method: 'POST',
      body: {
        name: 'Troca de tomada',
        description: null,
        categorySlug: 'eletrica',
        action: 'quote',
        fulfillmentMode: 'at_customer',
        priceType: 'on_request',
        priceMinMinor: null,
        priceMaxMinor: null,
        priceNote: null,
        durationMinutes: null,
        status: 'published',
      },
    });
  });

  it('salva os horários da semana', async () => {
    const hours = { staffId: null, intervals: [{ weekday: 1, start: '08:00', end: '18:00' }] };
    mockRequest.mockImplementation((path: string) =>
      Promise.resolve(path.endsWith('/settings') ? { minNoticeMinutes: 120, missing: [] } : hours),
    );
    await render(
      <>
        <HoursScreen businessId={BUSINESS} />
        <Toaster />
      </>,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Salvar horários' }));
    expect(await screen.findByText('Horários salvos')).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenCalledWith(
      `/businesses/${BUSINESS}/availability/hours`,
      expect.anything(),
      {
        method: 'PUT',
        body: { staffId: null, intervals: [{ weekday: 1, start: '08:00', end: '18:00' }] },
      },
    );
  });
});
