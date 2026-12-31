import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { type LocationModule, MapPicker } from '../screens/business/MapPicker';

const AREA = { latitude: -22.59, longitude: -46.53 };
const HERE = { latitude: -22.5901, longitude: -46.5301 };
const STREET = { latitude: -22.595, longitude: -46.531 };

const device = (position: typeof AREA | null): (() => Promise<LocationModule>) => {
  const module = {
    Accuracy: { High: 4 },
    requestForegroundPermissionsAsync: () => Promise.resolve({ granted: position !== null }),
    getCurrentPositionAsync: () => Promise.resolve({ coords: { ...position, accuracy: 12 } }),
  };
  return () => Promise.resolve(module as unknown as LocationModule);
};

async function open(position: typeof AREA | null, findAddress = jest.fn()) {
  const onConfirm = jest.fn();
  findAddress.mockResolvedValue(STREET);
  await render(
    <MapPicker
      start={{ center: AREA, exact: false }}
      loadLocation={device(position)}
      findAddress={findAddress}
      onConfirm={onConfirm}
      onCancel={jest.fn()}
    />,
  );
  const confirm = () => fireEvent.press(screen.getByRole('button', { name: 'Confirmar ponto' }));
  return { onConfirm, findAddress, confirm };
}

describe('mapa do endereço ao abrir', () => {
  it('abre na posição do aparelho e pede para conferir a entrada', async () => {
    const { onConfirm, findAddress, confirm } = await open(HERE);
    expect(await screen.findByText(/na entrada do negócio/)).toBeOnTheScreen();
    await confirm();
    expect(onConfirm).toHaveBeenCalledWith({ ...HERE, source: 'device_gps', accuracyM: 12 });
    expect(findAddress).not.toHaveBeenCalled();
  });

  it('sem permissão vai para a rua digitada, que ainda precisa de ajuste', async () => {
    const { onConfirm, findAddress, confirm } = await open(null);
    await waitFor(() => {
      expect(findAddress).toHaveBeenCalled();
    });
    expect(await screen.findByText(/Ajuste o pin na entrada/)).toBeOnTheScreen();
    await confirm();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('fora da cidade não leva o pin para onde a pessoa está', async () => {
    const { findAddress } = await open({ latitude: -23.55, longitude: -46.63 });
    await waitFor(() => {
      expect(findAddress).toHaveBeenCalled();
    });
    expect(screen.queryByText(/na entrada do negócio/)).toBeNull();
  });
});
