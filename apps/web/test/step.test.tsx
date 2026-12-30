import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Step } from '../components/Step';

const step = (current: number, arriving = false) => (
  <Step current={current} total={4} title="Etapa" arriving={arriving}>
    <p>conteúdo</p>
  </Step>
);
const body = () => screen.getByText('conteúdo').parentElement?.className ?? '';

describe('animação das etapas', () => {
  it('não se move ao abrir e entra do lado para onde se foi', () => {
    const view = render(step(2));
    expect(body()).not.toContain('step-enter');
    view.rerender(step(3));
    expect(body()).toContain('step-enter-forward');
    view.rerender(step(2));
    expect(body()).toContain('step-enter-back');
  });

  it('anima a chegada de outra tela', () => {
    render(step(4, true));
    expect(body()).toContain('step-enter-forward');
  });
});
