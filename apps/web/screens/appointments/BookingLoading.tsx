'use client';

import { useSearchParams } from 'next/navigation';

import { Skeleton } from '../../components/Skeleton';
import { Step } from '../../components/Step';
import { BOOK_SCREEN_STEPS, FROM_BOOK_SCREEN, STEP_TITLES } from '../../lib/booking-flow';
import { LoadingScreen } from '../LoadingScreen';

export function BookingLoading() {
  const params = useSearchParams();
  // Vindo de Marcar com o horário, o cabeçalho das etapas já fica no lugar enquanto carrega.
  if (params.get('from') !== FROM_BOOK_SCREEN || !params.get('startsAt')) {
    return <LoadingScreen label="Carregando…" shape="form" />;
  }
  return (
    <div role="status">
      <p className="sr-only">Carregando…</p>
      <Step current={BOOK_SCREEN_STEPS} total={BOOK_SCREEN_STEPS} title={STEP_TITLES.confirm}>
        <Skeleton shape="form" />
      </Step>
    </div>
  );
}
