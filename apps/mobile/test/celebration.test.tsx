import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { Celebration } from '../components/Celebration';
import { celebrate } from '../lib/celebration';

function reducedMotion(reduced: boolean) {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduced);
}

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('comemoração "Marcou!"', () => {
  it('mostra a instrução, anima, sem botão, e fecha num toque', async () => {
    reducedMotion(false);
    await render(<Celebration />);
    expect(screen.queryByTestId('celebration')).toBeNull();
    await act(() => {
      celebrate('appointment');
    });
    expect(screen.getByText(/compartilhe no WhatsApp/)).toBeTruthy();
    expect(
      screen.getByTestId('celebration-confetti', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    await fireEvent.press(screen.getByText(/compartilhe no WhatsApp/));
    expect(screen.queryByTestId('celebration')).toBeNull();
  });

  it('fecha sozinha depois de 5s', async () => {
    reducedMotion(false);
    await render(<Celebration />);
    await act(() => {
      celebrate('order');
    });
    expect(screen.getByText('Seu pedido está na Agenda. Veja os detalhes.')).toBeTruthy();
    await act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(screen.queryByTestId('celebration')).toBeNull();
  });

  it('com movimento reduzido não solta confete e fecha depois de 5s', async () => {
    reducedMotion(true);
    await render(<Celebration />);
    await act(() => {
      celebrate('appointment');
    });
    expect(
      screen.queryByTestId('celebration-confetti', { includeHiddenElements: true }),
    ).toBeNull();
    await act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(screen.queryByTestId('celebration')).toBeNull();
  });
});
