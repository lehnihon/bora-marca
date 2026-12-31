import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';

import { PhotoButton } from '../components/form/PhotoButton';
import { toast } from '../lib/toast';

const mockRequest = jest.fn();
const mockUpload = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]) => mockRequest(...args) as unknown },
}));
jest.mock('../lib/api/media', () => ({
  uploadPhoto: (...args: unknown[]) => mockUpload(...args) as unknown,
}));

describe('foto pelo "+" da conta no app', () => {
  it('escolher da galeria envia, salva e avisa', async () => {
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///gallery/a.heic', width: 4000, height: 3000 }],
    });
    mockUpload.mockResolvedValue('midia-1');
    mockRequest.mockResolvedValue({});
    const saved = jest.fn();
    await render(
      <PhotoButton
        target={{ purpose: 'customer_photo', contextId: 'perfil-1' }}
        attach={async (mediaId) => {
          await mockRequest('/me/photo', {}, { method: 'PUT', body: { mediaId } });
          saved();
        }}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Trocar foto' }));
    await waitFor(() => {
      expect(saved).toHaveBeenCalled();
    });
    expect(mockRequest).toHaveBeenCalledWith('/me/photo', expect.anything(), {
      method: 'PUT',
      body: { mediaId: 'midia-1' },
    });
    expect(toast.snapshot().map((item) => item.message)).toEqual(['Foto salva']);
  });
});
