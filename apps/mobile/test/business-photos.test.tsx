import { fireEvent, render, screen } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';

import { BusinessPhotosScreen } from '../screens/business/BusinessPhotosScreen';

const mockRequest = jest.fn();
const mockUpload = jest.fn();

jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]) => mockRequest(...args) as unknown },
}));
jest.mock('../lib/api/media', () => ({
  uploadPhoto: (...args: unknown[]) => mockUpload(...args) as unknown,
}));

const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000a1';
const MEDIA = 'b0e4c7a2-1111-4a11-8a11-0000000000b1';
const BASE = `/businesses/${ID}`;
const URL = 'https://cdn.test/1.webp';

interface Options {
  readonly method?: string;
}

/** API mínima: logo e galeria em memória. */
function serve({ limit = 3, items = [] as { mediaId: string; role: string; url: string }[] } = {}) {
  let logo: string | null = null;
  let gallery = items;
  mockRequest.mockImplementation((path: string, _schema: unknown, options?: Options) => {
    if (path === `${BASE}/logo`) {
      if (options?.method) logo = options.method === 'PUT' ? URL : null;
      return Promise.resolve({ url: logo });
    }
    if (options?.method === 'DELETE') gallery = [];
    return Promise.resolve({ items: gallery, used: gallery.length + (logo ? 1 : 0), limit });
  });
}

async function choose(label: string) {
  (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///gallery/a.jpg', width: 800, height: 600 }],
  });
  await fireEvent.press(await screen.findByRole('button', { name: `${label}: escolher foto` }));
  await screen.findByLabelText('Foto escolhida, ainda não enviada');
}

beforeEach(() => {
  mockRequest.mockReset();
  mockUpload.mockReset();
});

describe('logo e fotos do negócio no app', () => {
  it('salva a logo, atualiza a cota e permite remover', async () => {
    serve();
    mockUpload.mockResolvedValue(MEDIA);
    await render(<BusinessPhotosScreen businessId={ID} />);
    await choose('Nova logo ou foto');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar imagem' }));
    expect(await screen.findByLabelText('Imagem atual')).toBeOnTheScreen();
    expect(screen.getByText(/1 de 3 imagens/)).toBeOnTheScreen();
    expect(mockUpload).toHaveBeenCalledWith(
      'file:///cache/reduced.jpg',
      {
        purpose: 'business_logo',
        contextId: ID,
      },
      expect.any(Function),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Remover imagem' }));
    expect(await screen.findByText(/0 de 3 imagens/)).toBeOnTheScreen();
    expect(screen.queryByLabelText('Imagem atual')).toBeNull();
  });

  it('com a cota cheia só a capa pode ser trocada; remover libera a galeria', async () => {
    serve({ limit: 1, items: [{ mediaId: MEDIA, role: 'gallery', url: URL }] });
    await render(<BusinessPhotosScreen businessId={ID} />);
    expect(await screen.findByText(/A cota do plano está cheia/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Nova foto da galeria/ })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Remover foto 1' }));
    expect(
      await screen.findByRole('button', { name: 'Nova foto da galeria: escolher foto' }),
    ).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenCalledWith(`${BASE}/gallery/${MEDIA}`, expect.anything(), {
      method: 'DELETE',
    });
  });
});
