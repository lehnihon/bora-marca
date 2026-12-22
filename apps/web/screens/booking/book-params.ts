import { routes } from '../../lib/navigation';

export interface BookParams {
  readonly mode: 'time' | 'pro';
  readonly category?: string | undefined;
  readonly date?: string | undefined;
  readonly time?: string | undefined;
  readonly name?: string | undefined;
}

export function parseBookParams(input: Record<string, string | string[] | undefined>): BookParams {
  const one = (key: string) => {
    const value = input[key];
    return typeof value === 'string' && value ? value : undefined;
  };
  const date = one('date');
  const time = one('time');
  return {
    mode: one('mode') === 'pro' ? 'pro' : 'time',
    category: one('category'),
    date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
    time: time && /^\d{2}:\d{2}$/.test(time) ? time : undefined,
    name: one('name'),
  };
}

export function bookHref(params: Partial<BookParams>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value && !(key === 'mode' && value === 'time')) query.set(key, value);
  }
  const text = query.toString();
  return text ? `${routes.book}?${text}` : routes.book;
}
