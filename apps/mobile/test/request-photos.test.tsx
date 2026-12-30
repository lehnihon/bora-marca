import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';

import { toast } from '../lib/toast';
import { RequestPhotos } from '../screens/requests/RequestPhotos';

const mockRequest = jest.fn();
const mockUpload = jest.fn();

jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]) => mockRequest(...args) as unknown },
}));
jest.mock('../lib/api/media', () => ({
  uploadPhoto: (...args: unknown[]) => mockUpload(...args) as unknown,
}));

const ID = 'b0e4c7a2-1111-4a11-8a11-0000000000a1';
const PATH = `/service-requests/${ID}/attachments`;
const MEDIA = 'b0e4c7a2-1111-4a11-8a11-0000000000b1';
const item = {
  mediaId: MEDIA,
  url: 'https://cdn.test/1.webp',
  urlExpiresAt: '2030-01-01T00:00:00Z',
};

async function choosePhoto() {
  (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file:///gallery/a.heic', width: 4000, height: 3000 }],
  });
  await fireEvent.press(await screen.findByRole('button', { name: 'Nova foto: escolher foto' }));
  await screen.findByLabelText('Foto escolhida, ainda não enviada');
}

beforeEach(() => {
  mockRequest.mockReset();
  mockUpload.mockReset();
});

describe('fotos do pedido no app', () => {
  it('envia a cópia reduzida e mostra a foto anexada', async () => {
    mockRequest.mockImplementation((_path: string, _schema: unknown, options?: unknown) =>
      Promise.resolve({ items: options ? [item] : [], canEdit: true }),
    );
    mockUpload.mockResolvedValue(MEDIA);
    await render(<RequestPhotos requestId={ID} />);
    await choosePhoto();
    await fireEvent.press(screen.getByRole('button', { name: 'Anexar foto' }));
    expect(await screen.findByLabelText('Foto 1 do pedido')).toBeOnTheScreen();
    expect(mockUpload).toHaveBeenCalledWith(
      'file:///cache/reduced.jpg',
      {
        purpose: 'request_attachment',
        contextId: ID,
      },
      expect.any(Function),
    );
    expect(mockRequest).toHaveBeenCalledWith(PATH, expect.anything(), {
      method: 'POST',
      body: { mediaId: MEDIA },
    });
  });

  it('foto recusada pelo servidor não é anexada e avisa', async () => {
    mockRequest.mockResolvedValue({ items: [], canEdit: true });
    mockUpload.mockResolvedValue(null);
    await render(<RequestPhotos requestId={ID} />);
    await choosePhoto();
    await fireEvent.press(screen.getByRole('button', { name: 'Anexar foto' }));
    await waitFor(() => {
      expect(toast.snapshot()[0]?.message).toMatch(/Não foi possível usar essa foto/);
    });
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  it('quem só pode ver não anexa nem remove', async () => {
    mockRequest.mockResolvedValue({ items: [item], canEdit: false });
    await render(<RequestPhotos requestId={ID} />);
    expect(await screen.findByLabelText('Foto 1 do pedido')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Remover foto|escolher foto/ })).toBeNull();
  });
});
