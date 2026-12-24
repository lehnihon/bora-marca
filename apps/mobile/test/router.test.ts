import { firstNavigation, resetNavigationLock } from '../lib/navigation-lock';

describe('toque duplo na navegação', () => {
  it('ignora o mesmo destino em seguida e libera depois do intervalo', () => {
    jest.useFakeTimers();
    resetNavigationLock();
    expect(firstNavigation('push "/a"')).toBe(true);
    expect(firstNavigation('push "/a"')).toBe(false);
    expect(firstNavigation('push "/b"')).toBe(true);
    jest.advanceTimersByTime(801);
    expect(firstNavigation('push "/b"')).toBe(true);
    jest.useRealTimers();
  });
});
