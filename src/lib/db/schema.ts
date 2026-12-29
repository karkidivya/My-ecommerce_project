import {
  pgTable,
  text,
  integer,
  timestamp,
  boolean,
  jsonb,
  uuid,
  pgEnum,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ─── Enums ──────────────────────────────────────────────────────────────────

// pending → confirmed → delivered → (returned)
// pending/confirmed → cancelled
export const orderStatusEnum = pgEnum('order_status', [
  'pending',
  'confirmed',
  'delivered',
  'returned',
  'cancelled',
]);

// No online gateway yet: everything is collected at the door.
export const paymentMethodEnum = pgEnum('payment_method', ['cod', 'esewa_qr', 'khalti_qr']);

// Where the order was placed.
export const orderChannelEnum = pgEnum('order_channel', [
  'website',
  'whatsapp',
  'viber',
  'phone',
  'walk_in',
  'messenger',
  'instagram_dm',
]);

// Where the customer found us (marketing attribution).
export const orderSourceEnum = pgEnum('order_source', [
  'facebook',
  'tiktok',
  'instagram',
  'friend',
  'google',
  'returning',
  'other',
]);

// active = can order · coming_soon = shown as "coming soon" · hidden = not shown
export const zoneStatusEnum = pgEnum('zone_status', ['active', 'coming_soon', 'hidden']);

// ─── Settings (single row, id = 1) ──────────────────────────────────────────

export const settings = pgTable('settings', {
  id: integer('id').primaryKey().default(1),
  data: jsonb('data').$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── Catalog ────────────────────────────────────────────────────────────────

export const categories = pgTable(
  'categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    nameNe: text('name_ne'),
    slug: text('slug').notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => ({
    slugIdx: uniqueIndex('categories_slug_idx').on(t.slug),
  })
);

export type SizeChart = { headers: string[]; rows: string[][] };

export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    nameNe: text('name_ne'),
    slug: text('slug').notNull(),
    description: text('description'),
    fabric: text('fabric'),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    // Money is stored in paisa (NPR × 100) to avoid float issues.
    price: integer('price').notNull(),
    compareAtPrice: integer('compare_at_price'),
    images: jsonb('images').$type<string[]>().notNull().default([]),
    // Measurements in cm. First column of each row is the size label.
    sizeChart: jsonb('size_chart').$type<SizeChart | null>(),
    isActive: boolean('is_active').default(true).notNull(),
    // Pin to New Arrivals even after the automatic window has passed.
    pinNew: boolean('pin_new').default(false).notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    slugIdx: uniqueIndex('products_slug_idx').on(t.slug),
    categoryIdx: index('products_category_idx').on(t.categoryId),
    activeIdx: index('products_active_idx').on(t.isActive),
    createdIdx: index('products_created_idx').on(t.createdAt),
  })
);

export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    size: text('size').notNull().default(''), // '' = one size
    color: text('color').notNull().default(''), // '' = single colour
    colorHex: text('color_hex'),
    stock: integer('stock').default(0).notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
  },
  (t) => ({
    productIdx: index('variants_product_idx').on(t.productId),
    uniqueCombo: uniqueIndex('variants_combo_idx').on(t.productId, t.size, t.color),
  })
);

// ─── Delivery zones ─────────────────────────────────────────────────────────

export const deliveryZones = pgTable('delivery_zones', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  nameNe: text('name_ne'),
  fee: integer('fee').default(0).notNull(), // paisa
  eta: text('eta').default('Same day').notNull(),
  status: zoneStatusEnum('status').default('active').notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ─── Orders ─────────────────────────────────────────────────────────────────

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderNumber: text('order_number').notNull(),
    customerName: text('customer_name').notNull(),
    phone: text('phone').notNull(),
    zoneId: uuid('zone_id').references(() => deliveryZones.id, { onDelete: 'set null' }),
    zoneName: text('zone_name').notNull(), // snapshot
    address: text('address').notNull(),
    notes: text('notes'),
    paymentMethod: paymentMethodEnum('payment_method').default('cod').notNull(),
    isPaid: boolean('is_paid').default(false).notNull(),
    tryAtHome: boolean('try_at_home').default(false).notNull(),
    channel: orderChannelEnum('channel').default('website').notNull(),
    source: orderSourceEnum('source'),
    status: orderStatusEnum('status').default('pending').notNull(),
    subtotal: integer('subtotal').notNull(),
    deliveryFee: integer('delivery_fee').default(0).notNull(),
    total: integer('total').notNull(),
    adminNote: text('admin_note'),
    confirmedAt: timestamp('confirmed_at'),
    deliveredAt: timestamp('delivered_at'),
    returnedAt: timestamp('returned_at'),
    cancelledAt: timestamp('cancelled_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    numberIdx: uniqueIndex('orders_number_idx').on(t.orderNumber),
    statusIdx: index('orders_status_idx').on(t.status),
    createdIdx: index('orders_created_idx').on(t.createdAt),
  })
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
    variantId: uuid('variant_id').references(() => productVariants.id, {
      onDelete: 'set null',
    }),
    // Snapshots, so old orders still read correctly after edits.
    productName: text('product_name').notNull(),
    size: text('size').notNull().default(''),
    color: text('color').notNull().default(''),
    image: text('image'),
    unitPrice: integer('unit_price').notNull(),
    quantity: integer('quantity').notNull(),
    // How many of this line came back (try-at-home / exchange / return).
    returnedQty: integer('returned_qty').default(0).notNull(),
  },
  (t) => ({
    orderIdx: index('items_order_idx').on(t.orderId),
    productIdx: index('items_product_idx').on(t.productId),
  })
);

// ─── Lightweight events (chat-button taps) ─────────────────────────────────

export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    type: text('type').notNull(), // 'whatsapp_click' | 'viber_click' | 'popup_view' | 'popup_click' | 'login_fail'
    productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
    source: text('source'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => ({
    typeIdx: index('events_type_idx').on(t.type, t.createdAt),
  })
);

// ─── Relations ──────────────────────────────────────────────────────────────

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  variants: many(productVariants),
}));

export const variantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, { fields: [productVariants.productId], references: [products.id] }),
}));

export const ordersRelations = relations(orders, ({ many, one }) => ({
  items: many(orderItems),
  zone: one(deliveryZones, { fields: [orders.zoneId], references: [deliveryZones.id] }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
}));

export type Product = typeof products.$inferSelect;
export type Variant = typeof productVariants.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Zone = typeof deliveryZones.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderStatus = Order['status'];
export type PaymentMethod = Order['paymentMethod'];
export type OrderChannel = Order['channel'];
export type OrderSource = NonNullable<Order['source']>;
