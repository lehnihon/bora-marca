import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Celebration } from '../components/Celebration';
import { celebrate } from '../lib/celebration';

afterEach(() => {
  vi.useRealTimers();
});

describe('comemoração "Marcou!"', () => {
  it('mostra o título e a instrução do horário, sem botão, e fecha num toque', () => {
    render(<Celebration />);
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => {
      celebrate('appointment');
    });
    expect(screen.getByRole('dialog', { name: 'Marcou!' })).toBeTruthy();
    expect(screen.getByText(/compartilhe no WhatsApp/)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    fireEvent.click(screen.getByRole('dialog'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('fecha sozinha depois de 5s', () => {
    vi.useFakeTimers();
    render(<Celebration />);
    act(() => {
      celebrate('order');
    });
    expect(screen.getByText('Seu pedido está na Agenda. Veja os detalhes.')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
