import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PageHeading } from '../components/PageHeading';

describe('PageHeading', () => {
  it('mostra a explicação num modal e fecha', async () => {
    render(<PageHeading title="Oportunidades" info="Pedidos abertos na sua categoria." />);
    expect(screen.queryByText('Pedidos abertos na sua categoria.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Sobre esta tela' }));
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(screen.getByText('Pedidos abertos na sua categoria.')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Entendi' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });
});
