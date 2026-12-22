import { uploadPhoto } from '../lib/api/media';

const mockRequest = jest.fn();

jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]) => mockRequest(...args) as unknown },
}));

const MEDIA = 'b0e4c7a2-1111-4a11-8a11-0000000000b1';
const TARGET = {
  purpose: 'business_logo',
  contextId: 'b0e4c7a2-1111-4a11-8a11-0000000000a1',
} as const;

/** Cada envio consome um status da fila; 0 é queda de conexão. */
let statuses: number[] = [];
let sent = 0;

class FakeRequest {
  status = 0;
  withCredentials = true;
  timeout = 0;
  upload: { onprogress?: (event: object) => void } = {};
  onload?: () => void;
  onerror?: () => void;
  open() {}
  setRequestHeader() {}
  send() {
    sent += 1;
    const next = statuses.shift() ?? 200;
    this.upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 2 });
    if (next === 0) this.onerror?.();
    else {
      this.status = next;
      this.onload?.();
    }
  }
}

beforeEach(() => {
  statuses = [];
  sent = 0;
  global.XMLHttpRequest = FakeRequest as unknown as typeof XMLHttpRequest;
  global.fetch = jest.fn().mockResolvedValue({ blob: () => Promise.resolve({ size: 10 }) });
  mockRequest.mockReset();
  mockRequest.mockImplementation((path: string) =>
    Promise.resolve(
      path === '/media/uploads'
        ? { media: { id: MEDIA }, upload: { url: 'https://storage.test/put', headers: {} } }
        : { status: 'ready' },
    ),
  );
});

describe('envio de foto', () => {
  it('informa o progresso e repete quando a conexão cai ou o storage falha', async () => {
    statuses = [0, 503, 200];
    const progress: number[] = [];
    await expect(
      uploadPhoto('file:///a.jpg', TARGET, (value) => progress.push(value)),
    ).resolves.toBe(MEDIA);
    expect(sent).toBe(3);
    expect(progress).toContain(50);
  }, 10_000);

  it('não repete recusa e não confirma o que não subiu', async () => {
    statuses = [403];
    await expect(uploadPhoto('file:///a.jpg', TARGET)).rejects.toThrow();
    expect(sent).toBe(1);
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });
});
