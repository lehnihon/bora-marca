import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../components/Button';
import { Toaster } from '../components/Toaster';
import { toast } from '../lib/toast';

describe('toast e clique duplo no app', () => {
  it('mostra o aviso e fecha ao tocar', async () => {
    await render(<Toaster />);
    await act(() => {
      toast.error('Falhou');
    });
    await fireEvent.press(screen.getByRole('button', { name: /Falhou/ }));
    expect(screen.queryByText('Falhou')).toBeNull();
  });

  it('o botão ignora o segundo toque enquanto a ação roda', async () => {
    let finish: () => void = () => {};
    const onPress = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    await render(<Button label="Excluir" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    await act(() => {
      finish();
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));
    expect(onPress).toHaveBeenCalledTimes(2);
  });
});
