import 'server-only';

import { orderSchema, shopSchema } from '@bora-marca/contracts';
import { z } from 'zod';

import { guarded } from './business';
import { serverClient } from './server';

const list = z.array(orderSchema);

export const loadShop = (slug: string) =>
  guarded(async () => {
    const api = await serverClient();
    return { shop: await api.request(`/profiles/${encodeURIComponent(slug)}/shop`, shopSchema) };
  });

export const loadMyOrders = () =>
  guarded(async () => {
    const api = await serverClient();
    return { orders: await api.request('/me/orders', list) };
  });

export const loadOrderInbox = (businessId: string) =>
  guarded(async () => {
    const api = await serverClient();
    const path = `/businesses/${encodeURIComponent(businessId)}/orders`;
    return { orders: await api.request(path, list) };
  });

export const loadOrder = (orderId: string) =>
  guarded(async () => {
    const api = await serverClient();
    const path = `/orders/${encodeURIComponent(orderId)}`;
    return { order: await api.request(path, orderSchema) };
  });
