import { fireEvent, render, screen } from '@testing-library/react-native';

import { CreditBar, CreditStatus } from '../components/CreditStatus';

const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

beforeEach(() => {
  mockRequest.mockReset();
});

describe('barra de créditos', () => {
  it('diz X de 5 em texto e como valor de progresso, com a próxima recarga', async () => {
    await render(
      <CreditBar credits={{ balance: 3, limit: 5, nextRechargeAt: '2030-02-01T00:00:00.000Z' }} />,
    );
    const bar = screen.getByRole('progressbar', { name: '3 de 5 créditos' });
    expect(bar).toBeOnTheScreen();
    expect(bar.props.accessibilityValue).toEqual({
      min: 0,
      max: 5,
      now: 3,
      text: '3 de 5 créditos',
    });
    expect(screen.getByText(/Próxima recarga do plano em 01\/02\/2030/)).toBeOnTheScreen();
  });

  it('sem plano, explica como ganhar; com saldo zero, diz o motivo do bloqueio', async () => {
    await render(<CreditBar credits={{ balance: 0, limit: 5, nextRechargeAt: null }} />);
    expect(screen.getByText(/Sem créditos, não é possível enviar/)).toBeOnTheScreen();
    expect(screen.getByText(/Você ganha créditos ao subir de nível/)).toBeOnTheScreen();
  });

  it('na revisão de um envio, avisa que usa 1 crédito que não volta', async () => {
    await render(<CreditBar spending credits={{ balance: 2, limit: 5, nextRechargeAt: null }} />);
    expect(screen.getByText(/usa 1 crédito, que não volta/)).toBeOnTheScreen();
  });
});

describe('saldo vindo da API', () => {
  it('mostra a barra com o saldo carregado', async () => {
    mockRequest.mockResolvedValue({ balance: 1, limit: 5, nextRechargeAt: null });
    await render(<CreditStatus />);
    expect(await screen.findByRole('progressbar', { name: '1 de 5 créditos' })).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenCalledWith('/me/credits', expect.anything());
  });

  it('falha da API vira aviso com nova tentativa, sem derrubar a tela', async () => {
    mockRequest.mockRejectedValueOnce(new Error('fora do ar'));
    mockRequest.mockResolvedValueOnce({ balance: 4, limit: 5, nextRechargeAt: null });
    await render(<CreditStatus />);
    await fireEvent.press(await screen.findByText(/Não foi possível carregar seus créditos/));
    expect(await screen.findByRole('progressbar', { name: '4 de 5 créditos' })).toBeOnTheScreen();
  });
});
