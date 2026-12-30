import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ReviewList } from '../screens/reviews/ReviewList';
import { ReviewSection } from '../screens/reviews/ReviewSection';
import { toast } from '../lib/toast';

const mockRequest = jest.fn();
const mockRequestPage = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: {
    request: (...args: unknown[]): unknown => mockRequest(...args),
    requestPage: (...args: unknown[]): unknown => mockRequestPage(...args),
  },
}));

const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000d1';
const own = (rating: number) => ({
  eligible: false,
  review: {
    id: ID,
    rating,
    status: 'published',
    editable: true,
    editableUntil: '2030-01-01T00:00:00.000Z',
    moderation: null,
  },
});

beforeEach(() => {
  mockRequest.mockReset();
});

describe('avaliar uma contratação no app', () => {
  it('exige a nota, publica e permite editar', async () => {
    mockRequest.mockImplementation((path: string) =>
      Promise.resolve(path.startsWith('/me/reviews/') ? { eligible: true, review: null } : own(5)),
    );
    await render(<ReviewSection sourceType="appointment" sourceId={ID} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Publicar avaliação' }));
    await waitFor(() => {
      expect(toast.snapshot()[0]?.tone).toBe('error');
    });
    expect(mockRequest).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('radio', { name: '5 · Ótimo' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Publicar avaliação' }));
    expect(await screen.findByRole('image', { name: '5 de 5 estrelas' })).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenCalledWith('/reviews', expect.anything(), {
      method: 'POST',
      body: { sourceType: 'appointment', sourceId: ID, rating: 5 },
    });
    expect(screen.getByRole('button', { name: 'Editar avaliação' })).toBeOnTheScreen();
  });

  it('mostra o motivo da ocultação e envia o recurso uma vez', async () => {
    const hidden = (appeal: 'available' | 'pending') => ({
      eligible: false,
      review: {
        ...own(2).review,
        status: 'hidden',
        editable: false,
        moderation: { reason: 'Linguagem imprópria.', appeal, decisionReason: null },
      },
    });
    mockRequest.mockImplementation((path: string) =>
      Promise.resolve(hidden(path.endsWith('/appeal') ? 'pending' : 'available')),
    );
    await render(<ReviewSection sourceType="order" sourceId={ID} />);
    expect(await screen.findByText('Motivo da ocultação: Linguagem imprópria.')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId('field-reason'), 'O atendimento foi comigo.');
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar recurso' }));
    expect(
      await screen.findByText('Recurso enviado. A moderação ainda vai decidir.'),
    ).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenCalledWith(`/reviews/${ID}/appeal`, expect.anything(), {
      method: 'POST',
      body: { reason: 'O atendimento foi comigo.' },
    });
    expect(screen.queryByRole('button', { name: 'Enviar recurso' })).toBeNull();
  });

  it('não aparece quando não há o que avaliar', async () => {
    mockRequest.mockResolvedValue({ eligible: false, review: null });
    await render(<ReviewSection sourceType="order" sourceId={ID} />);
    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalled();
    });
    expect(screen.queryByText('Sua avaliação')).toBeNull();
  });
});

describe('avaliações de um negócio no app', () => {
  const review = (id: string, authorName: string) => ({
    id,
    rating: 4,
    authorName,
    createdAt: '2026-12-01T12:00:00.000Z',
  });

  it('mostra poucas, traz mais a pedido e envia a denúncia', async () => {
    const second = 'b0e4c7a2-1111-4a11-8a11-0000000000d2';
    mockRequestPage.mockImplementation((path: string) =>
      Promise.resolve(
        path.includes('cursor=')
          ? { items: [review(second, 'C. D.')], page: { limit: 5, nextCursor: null } }
          : { items: [review(ID, 'A. B.')], page: { limit: 3, nextCursor: 'abc' } },
      ),
    );
    mockRequest.mockResolvedValue({ id: ID });
    await render(<ReviewList slug="eletrica-exemplo" />);
    expect(await screen.findByRole('image', { name: '4 de 5 estrelas' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver mais avaliações' }));
    expect(await screen.findByText('C. D.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Ver mais avaliações' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Denunciar avaliação de A. B.' }));
    await fireEvent.press(screen.getByTestId('field-reason'));
    await fireEvent.press(await screen.findByRole('radio', { name: 'Linguagem ofensiva' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar denúncia' }));
    expect(await screen.findByText('Denúncia enviada para moderação.')).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenCalledWith(`/reviews/${ID}/reports`, expect.anything(), {
      method: 'POST',
      body: { reason: 'offensive', details: null },
    });
  });
});
