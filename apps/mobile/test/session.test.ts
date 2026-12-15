import { router } from 'expo-router';

import { authClient } from '../lib/auth/client';
import { endLocalSession, handleUnauthenticated } from '../lib/auth/session';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('../lib/auth/client', () => ({ authClient: { signOut: jest.fn() } }));

const signOut = authClient.signOut as unknown as jest.Mock;
const replace = router.replace as unknown as jest.Mock;

beforeEach(() => {
  signOut.mockReset();
  replace.mockReset();
});

describe('sessão no aparelho', () => {
  it('logout usa o sign-out do Better Auth Expo (limpa SecureStore e revoga no servidor)', async () => {
    signOut.mockResolvedValue({ data: { success: true }, error: null });
    await endLocalSession();
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('logout sem rede não lança: a sessão local já foi apagada pelo plugin', async () => {
    signOut.mockRejectedValue(new TypeError('Network request failed'));
    await expect(endLocalSession()).resolves.toBeUndefined();
  });

  it('401 limpa a sessão e volta ao login com aviso, uma vez só sob 401 em série', async () => {
    let release: () => void = () => undefined;
    signOut.mockReturnValue(
      new Promise((resolve) => {
        release = () => {
          resolve({ data: null, error: null });
        };
      }),
    );
    const first = handleUnauthenticated();
    const second = handleUnauthenticated();
    release();
    await Promise.all([first, second]);
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith({ pathname: '/sign-in', params: { expired: '1' } });
  });
});
