import Image, { type StaticImageData } from 'next/image';

import lockupAsset from '@bora-marca/brand/assets/logo.svg';
import markAsset from '@bora-marca/brand/assets/logo-mark.svg';

// next/image-types declara `*.svg` como `any`; o import estático de SVG gera StaticImageData.
const lockup = lockupAsset as StaticImageData;
const mark = markAsset as StaticImageData;

/**
 * Assinatura oficial. Abaixo de `sm` usa o símbolo (o lockup exige ao menos 160px de largura),
 * sempre com o nome acessível "Bora Marca?" (docs/brand/README.md).
 */
export function Logo({ preload = false }: { readonly preload?: boolean }) {
  return (
    <>
      <Image
        src={mark}
        alt="Bora Marca?"
        width={40}
        height={40}
        preload={preload}
        className="size-10 sm:hidden"
      />
      <Image
        src={lockup}
        alt="Bora Marca? — Agendamento de serviços"
        width={200}
        height={42}
        preload={preload}
        className="logo-lockup hidden h-[42px] w-[200px] sm:block"
      />
    </>
  );
}
