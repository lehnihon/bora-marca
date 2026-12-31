import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PhotoButton } from '../components/form/PhotoButton';
import { TabIcon } from '../components/TabIcons';
import { toast } from '../lib/toast';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
const request = vi.fn(() => Promise.resolve({}));
vi.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]) => request(...(args as [])) },
}));
const uploadMedia = vi.fn(() => Promise.resolve('midia-1'));
vi.mock('../lib/api/media', () => ({
  uploadMedia: () => uploadMedia(),
  waitForMedia: () => Promise.resolve(true),
}));

describe('foto pelo "+" da conta', () => {
  it('escolher o arquivo envia, salva e avisa', async () => {
    render(<PhotoButton contextId="perfil-1" />);
    fireEvent.change(screen.getByLabelText('Arquivo da foto de perfil'), {
      target: { files: [new File(['x'], 'eu.jpg', { type: 'image/jpeg' })] },
    });
    await waitFor(() => {
      expect(toast.snapshot().map((item) => item.message)).toEqual(['Foto salva']);
    });
    expect(request).toHaveBeenCalledWith('/me/photo', expect.anything(), {
      method: 'PUT',
      body: { mediaId: 'midia-1' },
    });
    expect(refresh).toHaveBeenCalled();
  });
});

describe('ícone da aba', () => {
  it('só anima quando acabou de ser escolhida', () => {
    const { container, rerender } = render(<TabIcon name="home" active />);
    expect(container.querySelector('.tab-squash')).toBeNull();
    rerender(<TabIcon name="home" active animate />);
    expect(container.querySelector('.tab-squash')).not.toBeNull();
    expect(container.querySelector('.tab-ball')).not.toBeNull();
  });
});
