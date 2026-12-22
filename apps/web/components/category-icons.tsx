const PATHS: readonly (readonly [RegExp, string])[] = [
  [
    /cabel|barb|salao/,
    'M6 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM8 8l12 10M8 16L20 6',
  ],
  [/eletric/, 'M13 2L4 14h7l-1 8 9-12h-7z'],
  [/encan|hidrau/, 'M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.500 6-11 6-11z'],
  [/pint/, 'M4 4h13v6H4zM17 6h3v7h-8v3M11 16h2v5h-2z'],
  [/bol|doce|comida|confeit/, 'M4 21h16M5 21v-8h14v8M5 16c3 2 4-2 7 0s4-2 7 0M12 13V8M12 5v.01'],
  [/costur|atelie|roupa/, 'M8 3L3 7l3 4 2-1v11h8V10l2 1 3-4-5-4c-1 3-7 3-8 0z'],
];
const DEFAULT = 'M14 6a4 4 0 00-5 5l-6 6 4 4 6-6a4 4 0 005-5l-3 3-3-1-1-3z';

/** Ícone de linha por tipo de categoria, com um genérico para o resto. Decorativo. */
export function CategoryIcon({ slug }: { readonly slug: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS.find(([match]) => match.test(slug))?.[1] ?? DEFAULT} />
    </svg>
  );
}
