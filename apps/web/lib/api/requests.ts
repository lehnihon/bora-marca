import 'server-only';

import {
  requestOptionsSchema,
  serviceRequestSchema,
  leadPreferenceOptionSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { guarded } from './business';
import { ApiRequestError } from './errors';
import { serverClient } from './server';

const list = z.array(serviceRequestSchema);

export const loadRequestOptions = (slug: string) =>
  guarded(async () => {
    const api = await serverClient();
    const path = `/profiles/${encodeURIComponent(slug)}/request-options`;
    try {
      return { options: await api.request(path, requestOptionsSchema) };
    } catch (error) {
      // 409: quem administra o negócio não pede orçamento a si mesmo.
      if (error instanceof ApiRequestError && error.code === 'conflict') return { options: null };
      throw error;
    }
  });

export const loadMyRequests = () =>
  guarded(async () => {
    const api = await serverClient();
    return { requests: await api.request('/me/service-requests', list) };
  });

export const loadInbox = (businessId: string) =>
  guarded(async () => {
    const api = await serverClient();
    const path = `/businesses/${encodeURIComponent(businessId)}/service-requests`;
    return { requests: await api.request(path, list) };
  });

export const loadOpportunities = (businessId: string) =>
  guarded(async () => {
    const api = await serverClient();
    const path = `/businesses/${encodeURIComponent(businessId)}/opportunities`;
    return { requests: await api.request(path, list) };
  });

export const loadLeadPreferences = (businessId: string) =>
  guarded(async () => {
    const api = await serverClient();
    const path = `/businesses/${encodeURIComponent(businessId)}/lead-preferences`;
    return { options: await api.request(path, z.array(leadPreferenceOptionSchema)) };
  });

export const loadRequest = (requestId: string) =>
  guarded(async () => {
    const api = await serverClient();
    const path = `/service-requests/${encodeURIComponent(requestId)}`;
    return { request: await api.request(path, serviceRequestSchema) };
  });
