import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { LocationAccess } from '../components/LocationAccess';
import { Toaster } from '../components/Toaster';
import type { LocationModule } from '../hooks/useNearestNeighborhood';
import { toast } from '../lib/toast';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../lib/api/client', () => ({ api: { request: jest.fn() } }));
const mockTurn = jest.fn<Promise<boolean>, [boolean]>();
jest.mock('../lib/viewer-origin', () => ({
  saveOrigin: jest.fn(),
  takeLocationTurn: (granted: boolean) => mockTurn(granted),
}));

const request = jest.fn(() => Promise.resolve({ granted: false }));
const native = (canAskAgain: boolean) => () =>
  Promise.resolve({
    getForegroundPermissionsAsync: () =>
      Promise.resolve({ granted: false, canAskAgain, status: 'undetermined' }),
    requestForegroundPermissionsAsync: request,
  } as unknown as LocationModule);

const open = (canAskAgain: boolean) =>
  render(
    <>
      <LocationAccess city="socorro" onFound={jest.fn()} loadLocation={native(canAskAgain)} />
      <Toaster />
    </>,
  );

beforeEach(() => {
  toast.clear();
  request.mockClear();
  mockTurn.mockReset().mockResolvedValue(true);
});

describe('localização no acesso', () => {
  it('pede ao entrar e, negada, lembra com um aviso', async () => {
    const settings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await open(true);
    expect(await screen.findByText(/Ative a localização/)).toBeOnTheScreen();
    expect(request).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Ativar' }));
    expect(settings).toHaveBeenCalled();
  });

  it('sem poder perguntar, só avisa; fora da vez, nem isso', async () => {
    const first = await open(false);
    expect(await screen.findByText(/Ative a localização/)).toBeOnTheScreen();
    expect(request).not.toHaveBeenCalled();
    await first.unmount();
    toast.clear();
    mockTurn.mockResolvedValue(false);
    await open(true);
    await waitFor(() => {
      expect(mockTurn).toHaveBeenCalledTimes(2);
    });
    expect(screen.queryByText(/Ative a localização/)).toBeNull();
    expect(request).not.toHaveBeenCalled();
  });
});
