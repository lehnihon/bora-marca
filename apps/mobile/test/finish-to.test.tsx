import { renderHook } from '@testing-library/react-native';
import { useRouter as useExpoRouter } from 'expo-router';

import { useRouter } from '../lib/router';

describe('depois de um envio', () => {
  it('tira o formulário da pilha e abre o criado sobre a lista', async () => {
    const dismissTo = jest.fn();
    const push = jest.fn();
    (useExpoRouter as jest.Mock).mockReturnValue({ dismissTo, push });
    const { result } = await renderHook(() => useRouter());
    result.current.finishTo('/requests', '/requests/new');
    expect(dismissTo).toHaveBeenCalledWith('/requests');
    expect(push).toHaveBeenCalledWith('/requests/new');
    expect(dismissTo.mock.invocationCallOrder[0]).toBeLessThan(
      push.mock.invocationCallOrder[0] ?? 0,
    );
  });
});
