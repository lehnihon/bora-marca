import { NOTIFICATION_EVENT_TYPES, notificationEventEnvelopeSchema } from '@bora-marca/contracts';
import { describe, expect, it } from 'vitest';

import type { DomainEvent } from './events.js';
import { draftsFor } from './templates.js';

const base = { recipientUserId: 'user-1', version: 1 };

/** Evento mínimo de cada família, só para provar que o catálogo e os modelos andam juntos. */
function sample(type: (typeof NOTIFICATION_EVENT_TYPES)[number]): DomainEvent {
  const id = '00000000-0000-4000-8000-000000000001';
  if (type.startsWith('appointment.')) {
    return {
      ...base,
      type: type as Extract<DomainEvent, { appointmentId: string }>['type'],
      appointmentId: id,
      audience: 'customer',
      itemName: 'Visita',
      customerName: 'Maria',
      businessName: 'Negócio',
      cityId: id,
      when: '01/01 às 10:00',
    };
  }
  if (type.startsWith('quote_request.')) {
    return {
      ...base,
      type: type as Extract<DomainEvent, { requestId: string }>['type'],
      requestId: id,
      businessName: 'Negócio',
      categoryName: 'Elétrica',
      cityId: id,
    };
  }
  if (type.startsWith('order.')) {
    return {
      ...base,
      type: type as Extract<DomainEvent, { orderId: string }>['type'],
      orderId: id,
      orderNumber: 'BM-1',
      businessName: 'Negócio',
      cityId: id,
    };
  }
  if (type === 'tracking.arrived' || type === 'tracking.ended') {
    return {
      ...base,
      type,
      sourceType: 'appointment',
      sourceId: id,
      businessName: 'Negócio',
      cityId: id,
    };
  }
  if (type === 'review.received' || type === 'review.moderation_updated') {
    return {
      ...base,
      type,
      reviewId: id,
      outcome: 'hidden',
      route: `/appointments/${id}`,
      businessName: 'Negócio',
      cityId: id,
    };
  }
  if (type === 'subscription.entitlement_changed') {
    return {
      ...base,
      type,
      subscriptionId: id,
      businessId: null,
      change: 'activated',
      cityId: null,
    };
  }
  return {
    ...base,
    type: type as 'claim.approved' | 'claim.rejected',
    claimId: id,
    businessName: 'Negócio',
    cityId: id,
  };
}

describe('catálogo versionado de eventos de aviso', () => {
  it.each(NOTIFICATION_EVENT_TYPES)(
    '%s tem modelo, deduplicação por tipo e envelope válido',
    (type) => {
      const event = sample(type);
      const [draft] = draftsFor(event, { cityName: 'Socorro', localTime: '01/01 às 10:00' });
      expect(draft?.deduplicationKey.startsWith(`${type}:`)).toBe(true);
      expect(draft?.title.length).toBeGreaterThan(0);
      expect(notificationEventEnvelopeSchema.safeParse({ version: 1, event }).success).toBe(true);
      // Nenhum evento carrega contato, endereço ou valor: só identificadores e rótulos mínimos.
      expect(JSON.stringify(event)).not.toMatch(/phone|email|address|amount|cnpj/i);
    },
  );
});
