/** Pedidos internos de produtos (DATABASE_SCHEMA §4.7, TASK-010). O carrinho não é persistido. */
import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { directPaymentMethod, directPaymentStatus } from './appointments.js';
import { user } from './auth.generated.js';
import { businesses, productOptions, products } from './businesses.js';
import { cities } from './geography.js';
import { disputeResolutionColumns } from './dispute-resolution.js';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const orderStatus = pgEnum('order_status', [
  'pending_provider',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'ready_for_delivery',
  'out_for_delivery',
  'completed',
  'rejected',
  'cancelled',
  'expired',
]);
export const orderFulfillmentType = pgEnum('order_fulfillment_type', ['pickup', 'delivery']);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderNumber: text('order_number').notNull(),
    cityId: uuid('city_id')
      .notNull()
      .references(() => cities.id, { onDelete: 'restrict' }),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'restrict' }),
    customerUserId: text('customer_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    status: orderStatus('status').notNull().default('pending_provider'),
    fulfillmentType: orderFulfillmentType('fulfillment_type').notNull().default('pickup'),
    fulfillmentAddress: jsonb('fulfillment_address_snapshot'),
    requestedFulfillmentAt: timestamptz('requested_fulfillment_at').notNull(),
    businessTimezone: text('business_timezone').notNull(),
    expiresAt: timestamptz('expires_at').notNull(),
    subtotalMinor: integer('subtotal_minor').notNull(),
    deliveryFeeMinor: integer('delivery_fee_minor').notNull().default(0),
    discountMinor: integer('discount_minor').notNull().default(0),
    totalMinor: integer('total_minor').notNull(),
    currency: text('currency').notNull().default('BRL'),
    paymentMethod: directPaymentMethod('payment_method').notNull(),
    paymentStatus: directPaymentStatus('payment_status').notNull().default('pending'),
    notes: text('notes'),
    businessNameSnapshot: text('business_name_snapshot').notNull(),
    customerNameSnapshot: text('customer_name_snapshot').notNull(),
    customerPhoneSnapshot: text('customer_phone_e164_snapshot'),
    statusReason: text('cancellation_reason'),
    confirmedAt: timestamptz('confirmed_at'),
    completedAt: timestamptz('completed_at'),
    disputeReason: text('dispute_reason'),
    disputeOpenedByUserId: text('dispute_opened_by_user_id').references(() => user.id, {
      onDelete: 'restrict',
    }),
    disputeOpenedAt: timestamptz('dispute_opened_at'),
    ...disputeResolutionColumns(),
    idempotencyKey: text('idempotency_key').notNull(),
    version: integer('version').notNull().default(1),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
    updatedAt: timestamptz('updated_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('orders_number_key').on(t.orderNumber),
    uniqueIndex('orders_idempotency_key').on(t.customerUserId, t.idempotencyKey),
    index('orders_customer_idx').on(t.customerUserId, t.createdAt.desc()),
    index('orders_business_idx').on(t.businessId, t.createdAt.desc()),
    index('orders_expiry_idx')
      .on(t.expiresAt)
      .where(sql`${t.status} = 'pending_provider'`),
    check(
      'orders_total_check',
      sql`${t.subtotalMinor} >= 0 AND ${t.deliveryFeeMinor} >= 0 AND ${t.discountMinor} >= 0 AND ${t.totalMinor} >= 0 AND ${t.totalMinor} = ${t.subtotalMinor} + ${t.deliveryFeeMinor} - ${t.discountMinor}`,
    ),
    check(
      'orders_address_check',
      sql`(${t.fulfillmentType} = 'delivery') = (${t.fulfillmentAddress} IS NOT NULL)`,
    ),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'restrict' }),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'restrict' }),
    productNameSnapshot: text('product_name_snapshot').notNull(),
    unitPriceMinorSnapshot: integer('unit_price_minor_snapshot').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotalMinor: integer('line_total_minor').notNull(),
    preparationMinutesSnapshot: integer('preparation_minutes_snapshot').notNull(),
  },
  (t) => [
    index('order_items_order_idx').on(t.orderId),
    index('order_items_product_idx').on(t.productId),
    check(
      'order_items_amount_check',
      sql`${t.quantity} > 0 AND ${t.unitPriceMinorSnapshot} >= 0 AND ${t.lineTotalMinor} >= 0`,
    ),
  ],
);

export const orderItemOptions = pgTable(
  'order_item_options',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderItemId: uuid('order_item_id')
      .notNull()
      .references(() => orderItems.id, { onDelete: 'restrict' }),
    productOptionId: uuid('product_option_id')
      .notNull()
      .references(() => productOptions.id, { onDelete: 'restrict' }),
    optionNameSnapshot: text('option_name_snapshot').notNull(),
    unitAdditionalPriceMinorSnapshot: integer('unit_additional_price_minor_snapshot').notNull(),
    createdAt: timestamptz('created_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('order_item_options_key').on(t.orderItemId, t.productOptionId)],
);

export const orderStatusHistory = pgTable('order_status_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'restrict' }),
  fromStatus: orderStatus('from_status'),
  toStatus: orderStatus('to_status').notNull(),
  changedByUserId: text('changed_by_user_id').references(() => user.id, { onDelete: 'restrict' }),
  reason: text('reason'),
  createdAt: timestamptz('created_at').notNull().defaultNow(),
});
