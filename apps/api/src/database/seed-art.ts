/** Ilustrações originais e simples para os negócios fictícios do seed: desenhadas aqui, sem foto real. */
const frame = (background: string, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 400 300"><rect width="400" height="300" fill="${background}"/><ellipse cx="200" cy="246" rx="150" ry="16" fill="#000" opacity="0.08"/>${body}</svg>`;

const sprinkles = (x: number, y: number) =>
  [
    [-18, -12],
    [4, -22],
    [20, -6],
    [-6, 6],
    [16, 16],
    [-22, 14],
  ]
    .map(
      ([dx = 0, dy = 0]) =>
        `<circle cx="${String(x + dx)}" cy="${String(y + dy)}" r="3" fill="#f6e3c5"/>`,
    )
    .join('');

const truffle = (x: number) =>
  `<path d="M${String(x - 46)} 232h92l-12 16h-68z" fill="#c4453f"/><circle cx="${String(x)}" cy="194" r="44" fill="#5a3526"/>${sprinkles(x, 188)}`;

const loaf = (x: number, y: number, width: number) =>
  `<rect x="${String(x)}" y="${String(y)}" width="${String(width)}" height="78" rx="38" fill="#c8843c"/>` +
  [0.24, 0.48, 0.72]
    .map(
      (at) =>
        `<path d="M${String(x + width * at)} ${String(y + 12)}l18 34" stroke="#f1cf96" stroke-width="10" stroke-linecap="round"/>`,
    )
    .join('');

const lunchbox = (rice: string, main: string) =>
  `<rect x="70" y="90" width="260" height="150" rx="22" fill="#2f3a45"/><rect x="84" y="104" width="112" height="122" rx="12" fill="${rice}"/><rect x="206" y="104" width="110" height="58" rx="12" fill="${main}"/><rect x="206" y="170" width="110" height="56" rx="12" fill="#5d8f4e"/>`;

export const ART = {
  doceria: frame('#f4d9d0', truffle(110) + truffle(200) + truffle(290)),
  brigadeiro: frame('#f4d9d0', truffle(150) + truffle(252)),
  cake: frame(
    '#f7e7c9',
    '<rect x="90" y="132" width="220" height="108" rx="14" fill="#e9b872"/><rect x="90" y="168" width="220" height="24" fill="#8a4b32"/><rect x="90" y="118" width="220" height="34" rx="14" fill="#fff6ea"/><circle cx="200" cy="104" r="18" fill="#c4453f"/>',
  ),
  marmitaria: frame('#dfe8cf', lunchbox('#f6f1e2', '#b4653a')),
  lunch: frame('#f2dcb3', lunchbox('#f6f1e2', '#8a4b32')),
  veggie: frame('#e3ecd9', lunchbox('#f6f1e2', '#e0a12f')),
  padaria: frame('#f1dfc4', loaf(74, 156, 252) + loaf(112, 92, 176)),
  bread: frame('#f1dfc4', loaf(74, 130, 252)),
  cheeseBread: frame(
    '#e9e2d3',
    [120, 200, 280]
      .map(
        (x) =>
          `<circle cx="${String(x)}" cy="200" r="42" fill="#e6b657"/><circle cx="${String(x - 12)}" cy="188" r="10" fill="#f6dd9c"/>`,
      )
      .join(''),
  ),
  tools: frame(
    '#d8e2ee',
    '<rect x="96" y="120" width="208" height="120" rx="18" fill="#1f4e79"/><rect x="160" y="96" width="80" height="34" rx="10" fill="none" stroke="#1f4e79" stroke-width="12"/><path d="M212 142l-34 48h26l-14 38 42-54h-28z" fill="#f2a63a"/>',
  ),
  pipes: frame(
    '#d5eae8',
    '<path d="M76 116h150a26 26 0 0 1 26 26v98" fill="none" stroke="#2b7a78" stroke-width="44" stroke-linejoin="round"/><rect x="226" y="180" width="52" height="24" fill="#1d5654"/><path d="M322 120c18 26 26 40 26 52a26 26 0 0 1-52 0c0-12 8-26 26-52z" fill="#3f8fd1"/>',
  ),
} as const;

export type ArtName = keyof typeof ART;
