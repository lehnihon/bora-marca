import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PageHeading } from '../components/PageHeading';

describe('PageHeading', () => {
  it('guarda a explicação atrás do ícone', () => {
    render(<PageHeading title="Oportunidades" info="Pedidos abertos na sua categoria." />);
    const button = screen.getByRole('button', { name: 'Sobre esta tela' });
    const text = screen.getByText('Pedidos abertos na sua categoria.');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(text.hidden).toBe(true);
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(text.hidden).toBe(false);
  });
});
