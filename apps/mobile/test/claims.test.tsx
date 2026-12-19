import { fireEvent, render, screen } from '@testing-library/react-native';

import { ClaimScreen } from '../screens/claims/ClaimScreen';

const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000c9';
const claim = {
  id: ID,
  businessName: 'Pintor Exemplo',
  status: 'started',
  channels: [{ channel: 'corporate_email', destinationMasked: 'c***@exemplo.test' }],
  pendingCode: null,
  canAppeal: false,
  decisionReason: null,
};

beforeEach(() => {
  mockRequest.mockReset();
});

describe('reivindicação no app', () => {
  it('envia o código ao canal escolhido e confirma', async () => {
    mockRequest.mockImplementation((path: string) => {
      if (path.endsWith('/codes')) {
        return Promise.resolve({
          ...claim,
          status: 'pending_contact_verification',
          pendingCode: {
            channel: 'corporate_email',
            destinationMasked: 'c***@exemplo.test',
            expiresAt: '2030-01-01T00:00:00.000Z',
            attemptsLeft: 5,
          },
        });
      }
      if (path.endsWith('/verify')) return Promise.resolve({ ...claim, status: 'approved' });
      return Promise.resolve(claim);
    });
    await render(<ClaimScreen claimId={ID} />);
    await fireEvent.press(await screen.findByRole('radio', { name: /E-mail do negócio/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar código' }));
    await fireEvent.changeText(await screen.findByLabelText('Código de 6 números'), '123456');
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar código' }));
    expect(await screen.findByText('Agora você responde por este perfil')).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenCalledWith(`/claims/${ID}/verify`, expect.anything(), {
      method: 'POST',
      body: { code: '123456' },
    });
  });
});
