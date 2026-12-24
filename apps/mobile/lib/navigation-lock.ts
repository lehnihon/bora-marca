/** Dois toques no mesmo destino dentro deste intervalo contam como um. */
const WINDOW_MS = 800;
let last = { key: '', at: 0 };

export function firstNavigation(key: string): boolean {
  const now = Date.now();
  if (key === last.key && now - last.at < WINDOW_MS) return false;
  last = { key, at: now };
  return true;
}

export function resetNavigationLock(): void {
  last = { key: '', at: 0 };
}
