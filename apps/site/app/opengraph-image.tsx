import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { ImageResponse } from 'next/og';

import { color } from '@bora-marca/brand';

export const alt = 'Bora Marca? — Seu bairro tem talento. Bora marcar?';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const dynamic = 'force-static';

/** Open Graph gerado no build a partir do master oficial do lockup, sem foto nem prova social. */
export default async function OpenGraphImage() {
  // Lido do pacote de marca no build (cwd = apps/site); o bundler não deve reescrever o caminho.
  const svg = await readFile(join(process.cwd(), 'node_modules/@bora-marca/brand/assets/logo.svg'));
  const logo = `data:image/svg+xml;base64,${svg.toString('base64')}`;

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 80,
        backgroundColor: color.surface.canvas,
        color: color.text.primary,
      }}
    >
      <img src={logo} width={481} height={133} alt="" />
      <div
        style={{ display: 'flex', fontSize: 72, fontWeight: 700, lineHeight: 1.1, maxWidth: 900 }}
      >
        Seu bairro tem talento. Bora marcar?
      </div>
      <div style={{ display: 'flex', fontSize: 32, color: color.text.secondary }}>
        Serviços e produtos locais em Socorro-SP
      </div>
    </div>,
    size,
  );
}
