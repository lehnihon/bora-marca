import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('../lib/api/client', () => ({ api: { request: vi.fn() } }));
const turn = vi.fn<(granted: boolean) => Promise<boolean>>();
vi.mock('../lib/viewer-origin-action', () => ({
  saveOrigin: vi.fn(),
  takeLocationTurn: (granted: boolean) => turn(granted),
}));

import { LocationAccess } from '../components/LocationAccess';
import { Toaster } from '../components/Toaster';
import { toast } from '../lib/toast';

const ask = vi.fn((_ok: unknown, fail: () => void) => {
  fail();
});

beforeEach(() => {
  turn.mockReset().mockResolvedValue(true);
  toast.clear();
  ask.mockClear();
  vi.stubGlobal('navigator', {
    geolocation: { getCurrentPosition: ask },
    permissions: { query: () => Promise.resolve({ state: 'prompt' }) },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const open = () =>
  render(
    <>
      <LocationAccess city="socorro" />
      <Toaster />
    </>,
  );

describe('localização no acesso', () => {
  it('pede ao entrar e, negada, lembra com um aviso que deixa tentar de novo', async () => {
    open();
    expect(await screen.findByText(/Ative a localização/)).toBeTruthy();
    expect(ask).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Ativar' }));
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it('fora da vez (pediu há pouco ou a pessoa apagou) não pede nem avisa', async () => {
    turn.mockResolvedValue(false);
    open();
    await waitFor(() => {
      expect(turn).toHaveBeenCalledWith(false);
    });
    expect(ask).not.toHaveBeenCalled();
    expect(screen.queryByText(/Ative a localização/)).toBeNull();
  });
});
