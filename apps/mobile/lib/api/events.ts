import type { AppEventRequest } from '@bora-marca/contracts';
import { z } from 'zod';

import { api } from './client';

const recorded = z.object({ recorded: z.literal(true) });

/**
 * Registra que o atalho do WhatsApp foi aberto (ADR 0019). Falha em silêncio: medir não pode atrapalhar quem
 * está abrindo a conversa, e o registro nunca muda a contratação.
 */
export function recordShortcutOpened(
  subjectType: AppEventRequest['subjectType'],
  subjectId: string,
): void {
  try {
    void Promise.resolve(
      api.request('/events', recorded, {
        method: 'POST',
        body: { event: 'whatsapp_shortcut_opened', subjectType, subjectId },
      }),
    ).catch(() => undefined);
  } catch {
    // Medir não pode atrapalhar a abertura do atalho.
  }
}
