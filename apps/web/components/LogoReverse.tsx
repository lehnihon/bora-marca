import lockupAsset from '@bora-marca/brand/assets/logo-monochrome.svg';
import type { StaticImageData } from 'next/image';

const lockup = lockupAsset as StaticImageData;

/** Assinatura sobre azul-marinho: a versão de uma cor, em claro (docs/brand/README.md). */
export function LogoReverse() {
  return (
    <span
      role="img"
      aria-label="Bora Marca? — Agendamento de serviços"
      className="block h-[38px] w-[180px] bg-inverse"
      style={{ mask: `url(${lockup.src}) center / contain no-repeat` }}
    />
  );
}
