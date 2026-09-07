import {
  mysqlTable,
  serial,
  varchar,
  text,
  timestamp,
  decimal,
  int,
  tinyint,
  mysqlEnum,
  json,
  bigint,
  index,
  unique,
  longtext,
  date,
  mysqlView,
  time,
  datetime,
  primaryKey,
} from 'drizzle-orm/mysql-core';
import { relations, sql } from 'drizzle-orm';

// --- USERS & AUTH ---

export const users = mysqlTable(
  'users',
  {
    id: serial('id').primaryKey(),
    email: varchar('email', { length: 255 }).notNull(),
    emailHash: varchar('email_hash', { length: 64 }),
    emailEncrypted: text('email_encrypted'),
    password: varchar('password', { length: 255 }),
    firstName: varchar('first_name', { length: 100 }),
    lastName: varchar('last_name', { length: 100 }),
    fullName: varchar('full_name', { length: 255 }),
    phone: varchar('phone', { length: 255 }),
    phoneEncrypted: text('phone_encrypted'),
    dateOfBirth: date('date_of_birth'),
    dateOfBirthEncrypted: text('date_of_birth_encrypted'),
    isEncrypted: tinyint('is_encrypted').default(0),
    gender: mysqlEnum('gender', ['male', 'female', 'other']),
    isActive: tinyint('is_active').default(1),
    isVerified: tinyint('is_verified').default(0),
    meta: json('meta'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    isBanned: tinyint('is_banned').default(0),
    membershipTier: mysqlEnum('membership_tier', ['bronze', 'silver', 'gold', 'platinum']).default(
      'bronze'
    ),
    deletedAt: timestamp('deleted_at'),
    googleId: varchar('google_id', { length: 255 }).unique(),
    facebookId: varchar('facebook_id', { length: 255 }).unique(),
    avatarUrl: varchar('avatar_url', { length: 1000 }),
    failedLoginAttempts: int('failed_login_attempts').default(0),
    lockoutUntil: timestamp('lockout_until'),
    tokenVersion: int('token_version').default(1),
    twoFactorEnabled: tinyint('two_factor_enabled').default(0),
    emailNotifications: tinyint('email_notifications').default(1),
    smsNotifications: tinyint('sms_notifications').default(0),
    pushNotifications: tinyint('push_notifications').default(1),
    promoNotifications: tinyint('promo_notifications').default(0),
    orderNotifications: tinyint('order_notifications').default(1),
    dataPersistence: tinyint('data_persistence').default(1),
    publicProfile: tinyint('public_profile').default(1),
    smsOrderNotifications: tinyint('sms_order_notifications').default(0),
    lifetimePoints: int('lifetime_points').notNull().default(0),
    availablePoints: int('available_points').notNull().default(0),
    tierUpdatedAt: timestamp('tier_updated_at'),
    pointsExpiryDate: date('points_expiry_date'),
  },
  (table) => ({
    emailIdx: index('idx_email').on(table.email),
    emailHashIdx: index('idx_email_hash').on(table.emailHash), // Index cho email hash (lookups nhanh khi tìm kiếm)
    isBannedIdx: index('idx_is_banned').on(table.isBanned),
    deletedAtIdx: index('idx_deleted_at').on(table.deletedAt),
    isEncryptedIdx: index('idx_is_encrypted').on(table.isEncrypted),
    emailVerifiedIdx: index('idx_email_verified').on(table.email, table.isVerified),
    activeCreatedIdx: index('idx_active_created').on(table.isActive, table.createdAt),
    tierIdx: index('idx_users_tier').on(table.membershipTier),
    lifetimeIdx: index('idx_users_lifetime').on(table.lifetimePoints),
    tierPointsIdx: index('idx_tier_points').on(table.membershipTier, table.lifetimePoints),
  })
);

export const userAddresses = mysqlTable(
  'user_addresses',
  {
    id: serial('id').primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id),
    label: varchar('label', { length: 100 }),
    recipientName: varchar('recipient_name', { length: 255 }),
    recipientNameEncrypted: text('recipient_name_encrypted'),
    phone: varchar('phone', { length: 255 }),
    phoneEncrypted: text('phone_encrypted'),
    addressLine: varchar('address_line', { length: 255 }),
    addressEncrypted: text('address_encrypted'),
    ward: varchar('ward', { length: 100 }),
    district: varchar('district', { length: 100 }),
    city: varchar('city', { length: 100 }),
    state: varchar('state', { length: 100 }),
    postalCode: varchar('postal_code', { length: 20 }),
    country: varchar('country', { length: 100 }).default('Vietnam'),
    isDefault: tinyint('is_default').default(0),
    createdAt: timestamp('created_at').defaultNow(),
    isEncrypted: tinyint('is_encrypted').default(0),
  },
  (table) => ({
    userIdIdx: index('user_id').on(table.userId),
    isEncryptedIdx: index('idx_is_encrypted').on(table.isEncrypted),
    userAddrDefaultIdx: index('idx_user_addr_default').on(table.userId, table.isDefault),
  })
);

export const userConsents = mysqlTable(
  'user_consents',
  {
    id: serial('id').primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id),
    purpose: mysqlEnum('purpose', [
      'marketing',
      'analytics',
      'personalization',
      'third_party',
    ]).notNull(),
    isGranted: tinyint('is_granted').default(0),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    version: int('version').default(1),
    grantedAt: timestamp('granted_at'),
    revokedAt: timestamp('revoked_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    userPurposeIdx: index('idx_user_purpose').on(table.userId, table.purpose),
    createdAtIdx: index('idx_created_at').on(table.createdAt),
  })
);

// --- CATEGORIES & BRANDS ---

export const categories = mysqlTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    parentId: bigint('parent_id', { mode: 'number', unsigned: true }),
    name: varchar('name', { length: 200 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    description: text('description'),
    imageUrl: varchar('image_url', { length: 1000 }),
    position: int('position').default(0),
    isActive: tinyint('is_active').default(1),
    metaTitle: varchar('meta_title', { length: 255 }),
    metaDescription: text('meta_description'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    deletedAtIdx: index('idx_deleted_at').on(table.deletedAt),
  })
);

export const pointTransactions = mysqlTable(
  'point_transactions',
  {
    id: serial('id').primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id),
    orderId: bigint('order_id', { mode: 'number', unsigned: true }),
    points: int('points').notNull(),
    type: mysqlEnum('type', ['earn', 'redeem', 'expire', 'refund', 'adjust', 'bonus']).notNull(),
    description: varchar('description', { length: 255 }),
    createdAt: timestamp('created_at').defaultNow(),
    balanceAfter: int('balance_after').notNull().default(0),
    source: varchar('source', { length: 50 }),
    sourceId: varchar('source_id', { length: 100 }),
    expiresAt: timestamp('expires_at'),
  },
  (table) => ({
    user_idx: index('idx_pt_user').on(table.userId),
    type_idx: index('idx_pt_type').on(table.type),
    expires_idx: index('idx_pt_expires').on(table.expiresAt),
    user_time_idx: index('idx_pt_user_time').on(table.userId, table.createdAt),
  })
);

export const collections = mysqlTable(
  'collections',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull(),
    description: text('description'),
    imageUrl: varchar('image_url', { length: 1000 }),
    isActive: tinyint('is_active').default(1),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    slugIdx: unique('slug').on(table.slug),
    deletedAtIdx: index('idx_deleted_at').on(table.deletedAt),
  })
);

export const sports = mysqlTable(
  'sports',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 200 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull(),
    description: text('description'),
    imageUrl: varchar('image_url', { length: 1000 }),
    isActive: tinyint('is_active').default(1),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    slugIdx: unique('slug').on(table.slug),
  })
);

export const categoryAttributes = mysqlTable('category_attributes', {
  id: serial('id').primaryKey(),
  categoryId: bigint('category_id', { mode: 'number', unsigned: true })
    .notNull()
    .references(() => categories.id),
  name: varchar('name', { length: 100 }).notNull(),
  type: mysqlEnum('type', ['text', 'number', 'select', 'boolean']).default('text'),
  isFilterable: tinyint('is_filterable').default(0),
  isRequired: tinyint('is_required').default(0),
  options: json('options'),
});

export const brands = mysqlTable('brands', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 200 }).notNull().unique(),
  slug: varchar('slug', { length: 255 }).unique(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow(),
  deletedAt: timestamp('deleted_at'),
});

// --- PRODUCTS & INVENTORY ---

export const attributes = mysqlTable('attributes', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  type: mysqlEnum('type', ['text', 'number', 'select', 'color', 'boolean']).default('text'),
  isFilterable: tinyint('is_filterable').default(1),
  createdAt: timestamp('created_at').defaultNow(),
});

export const attributeValues = mysqlTable(
  'attribute_values',
  {
    id: serial('id').primaryKey(),
    attributeId: bigint('attribute_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => attributes.id),
    value: varchar('value', { length: 255 }).notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    attrIdx: index('attribute_id').on(table.attributeId),
  })
);

export const products = mysqlTable(
  'products',
  {
    id: serial('id').primaryKey(),
    sku: varchar('sku', { length: 100 }).unique(),
    name: varchar('name', { length: 500 }).notNull(),
    slug: varchar('slug', { length: 512 }).notNull().unique(),
    shortDescription: text('short_description'),
    description: longtext('description'),
    brandId: bigint('brand_id', { mode: 'number', unsigned: true }).references(() => brands.id),
    categoryId: bigint('category_id', { mode: 'number', unsigned: true }).references(
      () => categories.id
    ),
    collectionId: bigint('collection_id', { mode: 'number', unsigned: true }).references(
      () => collections.id
    ),
    priceCache: decimal('price_cache', { precision: 12, scale: 2 }).notNull().default('0.00'),
    msrpPrice: decimal('msrp_price', { precision: 12, scale: 2 }),
    costPrice: decimal('cost_price', { precision: 12, scale: 2 }).default('0.00'),
    isActive: tinyint('is_active').default(1),
    isFeatured: tinyint('is_featured').default(0),
    isNewArrival: tinyint('is_new_arrival').default(0),
    viewCount: int('view_count').default(0),
    saleCount: int('sale_count').default(0),
    reviewCount: int('review_count').default(0),
    averageRating: decimal('average_rating', { precision: 3, scale: 2 }).default('0.00'),
    metaTitle: varchar('meta_title', { length: 255 }),
    metaDescription: text('meta_description'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    sportId: bigint('sport_id', { mode: 'number', unsigned: true }),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    brandIdx: index('brand_id').on(table.brandId),
    categoryIdx: index('category_id').on(table.categoryId),
    collectionIdx: index('collection_id').on(table.collectionId),
    skuIdx: index('idx_sku').on(table.sku),
    slugIdx: index('idx_slug').on(table.slug),
    sportIdx: index('fk_product_sport').on(table.sportId),
    deletedAtIdx: index('idx_deleted_at').on(table.deletedAt),
    categoryActiveIdx: index('idx_category_active_created').on(
      table.categoryId,
      table.isActive,
      table.createdAt
    ),
    featuredActiveIdx: index('idx_featured_active').on(table.isFeatured, table.isActive),
    brandActiveIdx: index('idx_brand_active').on(table.brandId, table.isActive),
    newArrivalIdx: index('idx_new_arrival_created').on(table.isNewArrival, table.createdAt),
  })
);

export const productVariants = mysqlTable(
  'product_variants',
  {
    id: serial('id').primaryKey(),
    productId: bigint('product_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => products.id),
    sku: varchar('sku', { length: 200 }).unique(),
    size: varchar('size', { length: 20 }),
    colorId: bigint('color_id', { mode: 'number', unsigned: true }),
    barcode: varchar('barcode', { length: 100 }),
    attributes: json('attributes'),
    price: decimal('price', { precision: 12, scale: 2 }).notNull().default('0.00'),
    weight: decimal('weight', { precision: 10, scale: 3 }).default('0.000'),
    height: decimal('height', { precision: 10, scale: 3 }).default('0.000'),
    width: decimal('width', { precision: 10, scale: 3 }).default('0.000'),
    depth: decimal('depth', { precision: 10, scale: 3 }).default('0.000'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    productIdx: index('idx_product_id').on(table.productId),
    sizeIdx: index('idx_size').on(table.size),
    productSizeIdx: index('idx_product_size').on(table.productId, table.size),
    priceIdx: index('idx_price').on(table.price),
    colorIdx: index('idx_product_color').on(table.productId, table.colorId),
  })
);

export const productColors = mysqlTable(
  'product_colors',
  {
    id: serial('id').primaryKey(),
    productId: bigint('product_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => products.id),
    colorName: varchar('color_name', { length: 100 }).notNull(),
    colorCode: varchar('color_code', { length: 7 }),
    imageUrl: varchar('image_url', { length: 1000 }),
    position: int('position').default(0),
  },
  (table) => ({
    productIdx: index('idx_product_id').on(table.productId),
    colorNameIdx: index('idx_color_name').on(table.colorName),
  })
);

export const productAttributeValues = mysqlTable(
  'product_attribute_values',
  {
    id: serial('id').primaryKey(),
    productId: bigint('product_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => products.id),
    attributeId: bigint('attribute_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => attributes.id),
    valueText: text('value_text'),
    valueId: bigint('value_id', { mode: 'number', unsigned: true }),
  },
  (table) => ({
    optionIdx: index('option_id').on(table.valueId),
    productIdx: index('idx_product').on(table.productId),
    attributeIdx: index('idx_attribute').on(table.attributeId),
  })
);

export const productGenderCategories = mysqlTable(
  'product_gender_categories',
  {
    id: serial('id').primaryKey(),
    productId: bigint('product_id', { mode: 'number', unsigned: true }).notNull(),
    gender: mysqlEnum('gender', ['male', 'female', 'unisex', 'kids', 'boys', 'girls']).notNull(),
  },
  (table) => ({
    genderIdx: index('idx_gender').on(table.gender),
    productIdx: index('idx_product_id').on(table.productId),
  })
);

export const productEmbeddings = mysqlTable('product_embeddings', {
  id: serial('id').primaryKey(),
  productId: bigint('product_id', { mode: 'number', unsigned: true })
    .notNull()
    .references(() => products.id),
  embedding: json('embedding').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const productImages = mysqlTable(
  'product_images',
  {
    id: serial('id').primaryKey(),
    productId: bigint('product_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => products.id),
    colorId: bigint('color_id', { mode: 'number', unsigned: true }),
    url: varchar('url', { length: 1000 }).notNull(),
    altText: varchar('alt_text', { length: 255 }),
    position: int('position').default(0),
    isMain: tinyint('is_main').default(0),
    mediaType: varchar('media_type', { length: 50 }).default('image'),
  },
  (table) => ({
    productIdx: index('idx_product_id').on(table.productId),
    productMainIdx: index('idx_product_main').on(table.productId, table.isMain),
  })
);

export const stockReservations = mysqlTable(
  'stock_reservations',
  {
    id: serial('id').primaryKey(),
    sessionId: varchar('session_id', { length: 255 }).notNull().unique(),
    userId: bigint('user_id', { mode: 'number', unsigned: true }).references(() => users.id, {
      onDelete: 'set null',
    }),
    orderId: bigint('order_id', { mode: 'number', unsigned: true }).references(() => orders.id, {
      onDelete: 'set null',
    }),
    expiresAt: timestamp('expires_at').notNull(),
    deletedAt: datetime('deleted_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    expiresAtIdx: index('idx_expires_at').on(table.expiresAt),
    userFkIdx: index('fk_reservations_user').on(table.userId),
    orderIdx: index('idx_stock_reservations_order_id').on(table.orderId),
    deletedAtIdx: index('idx_stock_reservations_deleted_at').on(table.deletedAt),
  })
);

export const stockReservationItems = mysqlTable('stock_reservation_items', {
  id: serial('id').primaryKey(),
  reservationId: bigint('reservation_id', { mode: 'number', unsigned: true })
    .notNull()
    .references(() => stockReservations.id, { onDelete: 'cascade' }),
  productVariantId: bigint('product_variant_id', { mode: 'number', unsigned: true })
    .notNull()
    .references(() => productVariants.id, { onDelete: 'cascade' }),
  quantity: int('quantity').notNull().default(1),
});

export const inventory = mysqlTable(
  'inventory',
  {
    id: serial('id').primaryKey(),
    productVariantId: bigint('product_variant_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => productVariants.id),
    warehouseId: bigint('warehouse_id', { mode: 'number', unsigned: true }).references(
      () => warehouses.id
    ),
    quantity: int('quantity').notNull().default(0),
    reserved: int('reserved').notNull().default(0),
    lowStockThreshold: int('low_stock_threshold').default(10),
    allowBackorder: tinyint('allow_backorder').default(0),
    expectedRestockDate: timestamp('expected_restock_date'),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    variantIdx: index('idx_inventory_variant').on(table.productVariantId),
    variantWarehouseIdx: index('idx_inv_variant_warehouse').on(
      table.productVariantId,
      table.warehouseId
    ),
  })
);

export const warehouses = mysqlTable('warehouses', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull().unique(),
  address: text('address'),
  isActive: tinyint('is_active').default(1),
  createdAt: timestamp('created_at').defaultNow(),
  deletedAt: timestamp('deleted_at'),
});

export const inventoryTransfers = mysqlTable('inventory_transfers', {
  id: serial('id').primaryKey(),
  fromWarehouseId: bigint('from_warehouse_id', { mode: 'number', unsigned: true }).notNull(),
  toWarehouseId: bigint('to_warehouse_id', { mode: 'number', unsigned: true }).notNull(),
  productVariantId: bigint('product_variant_id', { mode: 'number', unsigned: true }).notNull(),
  quantity: int('quantity').notNull(),
  status: mysqlEnum('status', [
    'pending',
    'approved',
    'in_transit',
    'completed',
    'cancelled',
  ]).default('pending'),
  requestedBy: bigint('requested_by', { mode: 'number', unsigned: true }),
  approvedBy: bigint('approved_by', { mode: 'number', unsigned: true }),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
  completedAt: timestamp('completed_at'),
});

export const inventoryLogs = mysqlTable('inventory_logs', {
  id: serial('id').primaryKey(),
  inventoryId: bigint('inventory_id', { mode: 'number', unsigned: true }).notNull(),
  adminId: bigint('admin_id', { mode: 'number', unsigned: true }), // Track who made the change
  quantityChange: int('quantity_change').notNull(),
  reason: varchar('reason', { length: 255 }).notNull(), // restock, order_reserved, order_cancelled, order_fulfilled, transfer, adjustment, return
  referenceId: varchar('reference_id', { length: 100 }), // order_id or transfer_id
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// --- ORDERS ---

export const ipBlocklist = mysqlTable(
  'ip_blocklist',
  {
    id: serial('id').primaryKey(),
    ipAddress: varchar('ip_address', { length: 45 }).notNull(),
    reason: varchar('reason', { length: 255 }),
    isPermanent: tinyint('is_permanent').default(0),
    blockedUntil: timestamp('blocked_until'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    ipUnq: unique('ip_address').on(table.ipAddress),
    blockedAtIdx: index('idx_blocked_until').on(table.blockedUntil),
  })
);

export const orders = mysqlTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderNumber: varchar('order_number', { length: 100 }).notNull(),
    userId: bigint('user_id', { mode: 'number', unsigned: true }).references(() => users.id),
    subtotal: decimal('subtotal', { precision: 12, scale: 2 }).notNull().default('0.00'),
    shippingFee: decimal('shipping_fee', { precision: 12, scale: 2 }).default('0.00'),
    discount: decimal('discount', { precision: 12, scale: 2 }).default('0.00'),
    promotionCode: varchar('promotion_code', { length: 50 }),
    promotionType: mysqlEnum('promotion_type', ['voucher', 'coupon', 'none']).default('none'),
    couponId: bigint('coupon_id', { mode: 'number', unsigned: true }),
    voucherId: bigint('voucher_id', { mode: 'number', unsigned: true }),
    voucherDiscount: decimal('voucher_discount', { precision: 12, scale: 2 }).default('0.00'),
    giftcardDiscount: decimal('giftcard_discount', { precision: 12, scale: 2 }).default('0.00'),
    giftcardId: bigint('giftcard_id', { mode: 'number', unsigned: true }),
    membershipDiscount: decimal('membership_discount', { precision: 12, scale: 2 }).default('0.00'),
    tax: decimal('tax', { precision: 12, scale: 2 }).default('0.00'),
    total: decimal('total', { precision: 12, scale: 2 }).notNull().default('0.00'),
    currency: varchar('currency', { length: 10 }).default('VND'),
    shippingAddressSnapshot: json('shipping_address_snapshot'),
    status: mysqlEnum('status', [
      'pending',
      'pending_payment_confirmation',
      'payment_received',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
      'refunded',
    ]).default('pending'),
    placedAt: timestamp('placed_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    paymentMethod: varchar('payment_method', { length: 50 }).default('cod'),
    paymentStatus: mysqlEnum('payment_status', ['pending', 'paid', 'failed', 'refunded']).default(
      'pending'
    ),
    trackingNumber: varchar('tracking_number', { length: 100 }),
    carrier: varchar('carrier', { length: 100 }),
    shippedAt: timestamp('shipped_at'),
    deliveredAt: timestamp('delivered_at'),
    paymentConfirmedAt: timestamp('payment_confirmed_at'),
    cancelledAt: timestamp('cancelled_at'),
    notes: text('notes'),
    hasGiftWrapping: tinyint('has_gift_wrapping').default(0),
    giftWrapCost: decimal('gift_wrap_cost', { precision: 12, scale: 2 }).default('0.00'),
    surveySent: tinyint('survey_sent').default(0),
    isEncrypted: tinyint('is_encrypted').default(0),
    phone: varchar('phone', { length: 20 }).default('***'),
    email: varchar('email', { length: 255 }).default('***'),
    emailHash: varchar('email_hash', { length: 64 }),
    deletedAt: datetime('deleted_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    orderNumberUnq: unique('order_number').on(table.orderNumber),
    userIdIdx: index('user_id').on(table.userId),
    statusIdx: index('status').on(table.status),
    statusPlacedAtIdx: index('idx_orders_status_placed').on(table.status, table.placedAt),
    emailHashIdx: index('idx_email_hash').on(table.emailHash),
    placedAtIdx: index('idx_placed_at').on(table.placedAt),
    deletedAtIdx: index('idx_orders_deleted_at').on(table.deletedAt),
  })
);

export const orderItems = mysqlTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: bigint('order_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => orders.id, { onDelete: 'restrict' }),
    productId: bigint('product_id', { mode: 'number', unsigned: true }).references(
      () => products.id
    ),
    productVariantId: bigint('product_variant_id', { mode: 'number', unsigned: true }).references(
      () => productVariants.id
    ),
    inventoryId: bigint('inventory_id', { mode: 'number', unsigned: true }).references(
      () => inventory.id
    ),
    productName: varchar('product_name', { length: 500 }).notNull(),
    sku: varchar('sku', { length: 200 }),
    size: varchar('size', { length: 50 }),
    color: varchar('color', { length: 100 }),
    quantity: int('quantity').notNull().default(1),
    unitPrice: decimal('unit_price', { precision: 12, scale: 2 }).notNull(),
    costPrice: decimal('cost_price', { precision: 12, scale: 2 }).default('0.00'),
    totalPrice: decimal('total_price', { precision: 12, scale: 2 }).notNull(),
    flashSaleItemId: bigint('flash_sale_item_id', { mode: 'number', unsigned: true }),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    orderIdx: index('order_id').on(table.orderId),
    productIdx: index('product_id').on(table.productId),
    variantIdx: index('product_variant_id').on(table.productVariantId),
    inventoryIdx: index('inventory_id').on(table.inventoryId),
    sizeColorIdx: index('idx_size_color').on(table.size, table.color),
  })
);

export const giftCards = mysqlTable(
  'gift_cards',
  {
    id: serial('id').primaryKey(),
    cardNumberHash: varchar('card_number_hash', { length: 64 }).notNull(),
    cardNumberLast4: varchar('card_number_last4', { length: 4 }).notNull(),
    cardNumberEncrypted: text('card_number_encrypted'),
    pin: varchar('pin', { length: 255 }).notNull(),
    initialBalance: decimal('initial_balance', { precision: 12, scale: 2 })
      .notNull()
      .default('0.00'),
    currentBalance: decimal('current_balance', { precision: 12, scale: 2 })
      .notNull()
      .default('0.00'),
    currency: varchar('currency', { length: 10 }).default('VND'),
    status: mysqlEnum('status', ['active', 'inactive', 'expired', 'used', 'locked']).default(
      'active'
    ),
    failedAttempts: int('failed_attempts').default(0),
    purchasedBy: bigint('purchased_by', { mode: 'number', unsigned: true }),
    purchasedAt: timestamp('purchased_at'),
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    cardNumberHashUnq: unique('idx_card_hash').on(table.cardNumberHash),
    purchasedIdx: index('idx_gift_purchased').on(table.purchasedBy),
    statusIdx: index('idx_gift_status').on(table.status),
    deletedAtIdx: index('idx_gift_deleted_at').on(table.deletedAt),
  })
);

export const giftCardTransactions = mysqlTable(
  'gift_card_transactions',
  {
    id: serial('id').primaryKey(),
    giftCardId: bigint('gift_card_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => giftCards.id),
    orderId: bigint('order_id', { mode: 'number', unsigned: true }).references(() => orders.id),
    transactionType: mysqlEnum('transaction_type', [
      'purchase',
      'redeem',
      'refund',
      'adjustment',
    ]).notNull(),
    amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
    balanceBefore: decimal('balance_before', { precision: 12, scale: 2 }).notNull(),
    balanceAfter: decimal('balance_after', { precision: 12, scale: 2 }).notNull(),
    description: varchar('description', { length: 500 }),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    giftCardIdx: index('gift_card_id').on(table.giftCardId),
    orderIdx: index('order_id').on(table.orderId),
  })
);

export const giftCardLockouts = mysqlTable(
  'gift_card_lockouts',
  {
    id: serial('id').primaryKey(),
    ipAddress: varchar('ip_address', { length: 45 }).notNull(),
    // [L-04 FIX] KHONG luu so the plaintext - chi luu hash de tracking (optional)
    // cardNumber da bi xoa - dung cardNumberHash neu can track cu the
    cardNumberHash: varchar('card_number_hash', { length: 64 }), // SHA-256 hash cua so the (optional)
    attemptCount: int('attempt_count').default(1),
    lastAttempt: timestamp('last_attempt').defaultNow().onUpdateNow(),
    lockoutUntil: timestamp('lockout_until'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    ipIdx: index('idx_ip_address').on(table.ipAddress),
  })
);
// --- VIEWS ---

export const carts = mysqlTable('carts', {
  id: serial('id').primaryKey(),
  userId: bigint('user_id', { mode: 'number', unsigned: true }).references(() => users.id),
  sessionId: varchar('session_id', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  expiresAt: timestamp('expires_at'),
  abandonedEmailSent: tinyint('abandoned_email_sent').default(0),
});

export const cartItems = mysqlTable('cart_items', {
  id: serial('id').primaryKey(),
  cartId: bigint('cart_id', { mode: 'number', unsigned: true })
    .notNull()
    .references(() => carts.id, { onDelete: 'cascade' }),
  productId: bigint('product_id', { mode: 'number', unsigned: true })
    .notNull()
    .references(() => products.id),
  productVariantId: bigint('product_variant_id', { mode: 'number', unsigned: true })
    .notNull()
    .references(() => productVariants.id),
  size: varchar('size', { length: 10 }).notNull(),
  color: varchar('color', { length: 100 }),
  quantity: int('quantity').notNull().default(1),
  price: decimal('price', { precision: 12, scale: 2 }).notNull(),
  addedAt: timestamp('added_at').defaultNow(),
});

export const wishlists = mysqlTable('wishlists', {
  id: serial('id').primaryKey(),
  userId: bigint('user_id', { mode: 'number', unsigned: true })
    .notNull()
    .references(() => users.id),
  name: varchar('name', { length: 255 }).default('My Wishlist'),
  isDefault: tinyint('is_default').default(1),
  createdAt: timestamp('created_at').defaultNow(),
});

export const wishlistItems = mysqlTable('wishlist_items', {
  id: serial('id').primaryKey(),
  wishlistId: bigint('wishlist_id', { mode: 'number', unsigned: true })
    .notNull()
    .references(() => wishlists.id, { onDelete: 'cascade' }),
  productId: bigint('product_id', { mode: 'number', unsigned: true })
    .notNull()
    .references(() => products.id),
  addedAt: timestamp('added_at').defaultNow(),
});

// --- MARKETING & PROMOTIONS ---

export const banners = mysqlTable(
  'banners',
  {
    id: serial('id').primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    imageUrl: varchar('image_url', { length: 1000 }).notNull(),
    mobileImageUrl: varchar('mobile_image_url', { length: 1000 }),
    linkUrl: varchar('link_url', { length: 1000 }),
    linkText: varchar('link_text', { length: 100 }),
    position: varchar('position', { length: 50 }).default('homepage'),
    displayOrder: int('display_order').default(0),
    startDate: timestamp('start_date'),
    endDate: timestamp('end_date'),
    isActive: tinyint('is_active').default(1),
    clickCount: int('click_count').default(0),
    impressionCount: int('impression_count').default(0),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    positionIdx: index('idx_banner_position').on(table.position),
    orderIdx: index('idx_banner_order').on(table.displayOrder),
    activeIdx: index('idx_banner_active').on(table.isActive),
  })
);

export const coupons = mysqlTable(
  'coupons',
  {
    id: serial('id').primaryKey(),
    code: varchar('code', { length: 100 }).notNull().unique(),
    description: varchar('description', { length: 255 }),
    discountType: mysqlEnum('discount_type', ['fixed', 'percent']).default('fixed'),
    discountValue: decimal('discount_value', { precision: 12, scale: 2 }).notNull(),
    applicableTier: mysqlEnum('applicable_tier', ['bronze', 'silver', 'gold', 'platinum']).default(
      'bronze'
    ),
    minOrderAmount: decimal('min_order_amount', { precision: 12, scale: 2 }),
    applicableCategories: json('applicable_categories'),
    maxDiscountAmount: decimal('max_discount_amount', { precision: 12, scale: 2 }),
    startsAt: timestamp('starts_at'),
    endsAt: timestamp('ends_at'),
    usageLimit: int('usage_limit'),
    usageLimitPerUser: int('usage_limit_per_user'),
    createdAt: timestamp('created_at').defaultNow(),
    deletedAt: timestamp('deleted_at'),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    unq: unique('code').on(table.code),
    deletedAtIdx: index('idx_deleted_at').on(table.deletedAt),
  })
);

export const couponUsage = mysqlTable(
  'coupon_usage',
  {
    id: serial('id').primaryKey(),
    couponId: bigint('coupon_id', { mode: 'number', unsigned: true }).references(() => coupons.id),
    userId: bigint('user_id', { mode: 'number', unsigned: true }).references(() => users.id),
    orderId: bigint('order_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => orders.id),
    usedAt: timestamp('used_at').defaultNow(),
  },
  (table) => ({
    couponIdx: index('coupon_id').on(table.couponId),
    userIdIdx: index('user_id').on(table.userId),
    orderIdx: index('order_id').on(table.orderId),
  })
);

export const vouchers = mysqlTable(
  'vouchers',
  {
    id: serial('id').primaryKey(),
    code: varchar('code', { length: 100 }).notNull().unique(),
    value: decimal('value', { precision: 12, scale: 2 }).notNull(),
    applicableTier: mysqlEnum('applicable_tier', ['bronze', 'silver', 'gold', 'platinum']).default(
      'bronze'
    ),
    minOrderValue: decimal('min_order_value', { precision: 12, scale: 2 }).default('0.00'),
    applicableCategories: json('applicable_categories'),
    discountType: mysqlEnum('discount_type', ['fixed', 'percent']).default('fixed'),
    description: varchar('description', { length: 255 }),
    issuedByUserId: bigint('issued_by_user_id', { mode: 'number', unsigned: true }).references(
      () => users.id
    ),
    recipientUserId: bigint('recipient_user_id', { mode: 'number', unsigned: true }).references(
      () => users.id
    ),
    redeemedByUserId: bigint('redeemed_by_user_id', { mode: 'number', unsigned: true }).references(
      () => users.id
    ),
    status: mysqlEnum('status', ['active', 'inactive', 'redeemed', 'expired']).default('active'),
    validFrom: timestamp('valid_from').defaultNow(),
    validUntil: timestamp('valid_until'),
    redeemedAt: timestamp('redeemed_at'),
    usageLimit: int('usage_limit').default(1),
    usageLimitPerUser: int('usage_limit_per_user').default(1),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    unq: unique('code').on(table.code),
    recipientIdx: index('recipient_user_id').on(table.recipientUserId),
    redeemerIdx: index('redeemed_by_user_id').on(table.redeemedByUserId),
    statusIdx: index('status').on(table.status),
    deletedAtIdx: index('idx_deleted_at').on(table.deletedAt),
    statusValidIdx: index('idx_status_valid').on(table.status, table.validUntil),
  })
);

export const flashSales = mysqlTable(
  'flash_sales',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    startTime: timestamp('start_time').notNull(),
    endTime: timestamp('end_time').notNull(),
    isActive: tinyint('is_active').default(1),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    activeIdx: index('idx_flash_active').on(table.isActive),
    deletedAtIdx: index('idx_flash_deleted').on(table.deletedAt),
  })
);

export const flashSaleItems = mysqlTable(
  'flash_sale_items',
  {
    id: serial('id').primaryKey(),
    flashSaleId: bigint('flash_sale_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => flashSales.id),
    productId: bigint('product_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => products.id),
    discountPercentage: decimal('discount_percentage', { precision: 5, scale: 2 }).notNull(),
    flashPrice: decimal('flash_price', { precision: 12, scale: 2 }).notNull(),
    quantityLimit: int('quantity_limit'),
    quantitySold: int('quantity_sold').default(0),
    perUserLimit: int('per_user_limit').default(1),
    createdAt: timestamp('created_at').defaultNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    flashSaleIdx: index('idx_flash_sale_id').on(table.flashSaleId),
    productIdx: index('idx_flash_product').on(table.productId),
    deletedAtIdx: index('idx_flash_items_deleted').on(table.deletedAt),
  })
);

// --- CMS & CONTENT ---

export const faqCategories = mysqlTable('faq_categories', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 200 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  description: text('description'),
  icon: varchar('icon', { length: 100 }),
  position: int('position').default(0),
  sectionLinks: json('section_links'), // For the cards in Help Center page
  isActive: tinyint('is_active').default(1),
  createdAt: timestamp('created_at').defaultNow(),
});

export const faqs = mysqlTable(
  'faqs',
  {
    id: serial('id').primaryKey(),
    categoryId: bigint('category_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => faqCategories.id),
    question: varchar('question', { length: 500 }).notNull(),
    answer: text('answer').notNull(),
    position: int('position').default(0),
    isActive: tinyint('is_active').default(1),
    helpfulCount: int('helpful_count').default(0),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    categoryIdx: index('idx_faq_category').on(table.categoryId),
    isActiveIdx: index('idx_faq_active').on(table.isActive),
  })
);

export const pages = mysqlTable('pages', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  content: longtext('content'),
  isActive: tinyint('is_active').default(1),
  metaTitle: varchar('meta_title', { length: 255 }),
  metaDescription: text('meta_description'),
  createdAt: timestamp('created_at').defaultNow(),
  deletedAt: timestamp('deleted_at'),
});

export const news = mysqlTable(
  'news',
  {
    id: serial('id').primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    excerpt: text('excerpt'),
    content: longtext('content').notNull(),
    imageUrl: varchar('image_url', { length: 500 }),
    category: varchar('category', { length: 100 }),
    authorId: bigint('author_id', { mode: 'number', unsigned: true }).default(1),
    publishedAt: timestamp('published_at'),
    isPublished: tinyint('is_published').default(0),
    views: int('views').default(0),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    slugIdx: unique('slug').on(table.slug),
    publishedIdx: index('idx_news_published').on(table.isPublished, table.publishedAt),
    categoryIdx: index('idx_news_category').on(table.category),
  })
);

export const newsComments = mysqlTable(
  'news_comments',
  {
    id: serial('id').primaryKey(),
    newsId: bigint('news_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => news.id),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id),
    parentId: bigint('parent_id', { mode: 'number', unsigned: true }).references(
      (): any => newsComments.id
    ),
    comment: text('comment').notNull(),
    status: mysqlEnum('status', ['pending', 'approved', 'rejected']).default('approved'),
    likesCount: int('likes_count').default(0),
    isEdited: tinyint('is_edited').default(0),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    newsIdx: index('idx_news_id').on(table.newsId),
    userIdIdx: index('idx_user_id').on(table.userId),
    parentIdx: index('idx_parent_id').on(table.parentId),
    statusIdx: index('idx_status').on(table.status),
  })
);

export const newsCommentLikes = mysqlTable(
  'news_comment_likes',
  {
    id: serial('id').primaryKey(),
    commentId: bigint('comment_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => newsComments.id),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    unq: unique('uk_comment_user').on(table.commentId, table.userId),
  })
);

// --- ADMIN & RBAC ---

export const roles = mysqlTable('roles', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 50 }).notNull().unique(), // super_admin, manager, staff, support
  description: varchar('description', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const permissions = mysqlTable('permissions', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 150 }).notNull().unique(), // e.g., 'read:orders', 'write:products'
  description: varchar('description', { length: 255 }),
});

export const rolePermissions = mysqlTable(
  'role_permissions',
  {
    roleId: bigint('role_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => roles.id),
    permissionId: bigint('permission_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => permissions.id),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.roleId, table.permissionId] }),
  })
);

export const adminUsers = mysqlTable(
  'admin_users',
  {
    id: serial('id').primaryKey(),
    username: varchar('username', { length: 100 }).notNull().unique(),
    email: varchar('email', { length: 255 }).notNull(),
    emailHash: varchar('email_hash', { length: 64 }).unique(),
    emailEncrypted: text('email_encrypted'),
    isEncrypted: tinyint('is_encrypted').default(0),
    password: varchar('password', { length: 255 }),
    fullName: varchar('full_name', { length: 255 }),
    bio: text('bio'),
    avatarUrl: varchar('avatar_url', { length: 1000 }),
    socialLinks: json('social_links'),
    isActive: tinyint('is_active').default(1),
    lastLogin: timestamp('last_login'),
    roleId: bigint('role_id', { mode: 'number', unsigned: true }).references(() => roles.id),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
    failedLoginAttempts: int('failed_login_attempts').default(0),
    lockoutUntil: timestamp('lockout_until'),
    twoFactorSecret: text('two_factor_secret'),
    twoFactorEnabled: tinyint('two_factor_enabled').default(0),
    twoFactorType: varchar('two_factor_type', { length: 20 }).default('email'), // 'email' or 'totp'
    twoFactorBackupCodes: json('two_factor_backup_codes'),
    // [H-08 FIX] Token version để invalidate tất cả token khi đổi mật khẩu
    tokenVersion: int('token_version').default(1),
  },
  (table) => ({
    emailHashIdx: index('idx_admin_email_hash').on(table.emailHash),
    roleIdx: index('idx_admin_role').on(table.roleId),
  })
);

export const newsletterSubscriptions = mysqlTable(
  'newsletter_subscriptions',
  {
    id: serial('id').primaryKey(),
    email: varchar('email', { length: 255 }).notNull().default('***'),
    emailHash: varchar('email_hash', { length: 64 }).unique(),
    emailEncrypted: text('email_encrypted'),
    isEncrypted: tinyint('is_encrypted').default(0),
    name: varchar('name', { length: 255 }),
    status: mysqlEnum('status', ['active', 'unsubscribed', 'bounced']).default('active'),
    userId: bigint('user_id', { mode: 'number', unsigned: true }),
    subscribedAt: timestamp('subscribed_at').defaultNow(),
    unsubscribedAt: timestamp('unsubscribed_at'),
  },
  (table) => ({
    emailHashIdx: index('idx_newsletter_email_hash').on(table.emailHash),
    emailIdx: index('idx_newsletter_email').on(table.email),
    userIdx: index('idx_newsletter_user').on(table.userId),
  })
);

export const adminActivityLogs = mysqlTable(
  'admin_activity_logs',
  {
    id: serial('id').primaryKey(),
    adminUserId: bigint('admin_user_id', { mode: 'number', unsigned: true }),
    action: varchar('action', { length: 100 }).notNull(),
    entityType: varchar('entity_type', { length: 100 }),
    entityId: varchar('entity_id', { length: 100 }),
    oldValues: json('old_values'),
    newValues: json('new_values'),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    createdAtIdx: index('idx_aal_created_at').on(table.createdAt),
    adminUserIdx: index('idx_aal_admin_user').on(table.adminUserId),
    entityTypeIdx: index('idx_aal_entity_type').on(table.entityType),
    actionIdx: index('idx_aal_action').on(table.action),
  })
);

export const securityLogs = mysqlTable(
  'security_logs',
  {
    id: serial('id').primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true }).references(() => users.id, {
      onDelete: 'set null',
    }),
    adminId: bigint('admin_id', { mode: 'number', unsigned: true }).references(
      () => adminUsers.id,
      { onDelete: 'set null' }
    ),
    eventType: varchar('event_type', { length: 100 }).notNull(),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    details: json('details'),
    status: varchar('status', { length: 50 }),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    createdAtIdx: index('idx_sec_created_at').on(table.createdAt),
    eventTypeIdx: index('idx_sec_event_type').on(table.eventType),
    userIdx: index('idx_user').on(table.userId),
    adminIdx: index('idx_sec_admin_id').on(table.adminId),
  })
);

// --- SUPPORT CHAT ---

export const supportChats = mysqlTable('support_chats', {
  id: serial('id').primaryKey(),
  userId: bigint('user_id', { mode: 'number', unsigned: true }),
  guestEmail: varchar('guest_email', { length: 255 }),
  guestEmailHash: varchar('guest_email_hash', { length: 255 }),
  guestName: varchar('guest_name', { length: 255 }),
  status: mysqlEnum('status', ['waiting', 'active', 'resolved', 'closed']).default('waiting'),
  accessToken: varchar('access_token', { length: 255 }),
  assignedAdminId: bigint('assigned_admin_id', { mode: 'number', unsigned: true }),
  firstResponseAt: timestamp('first_response_at'),
  lastMessageAt: timestamp('last_message_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const supportMessages = mysqlTable(
  'support_messages',
  {
    id: serial('id').primaryKey(),
    chatId: bigint('chat_id', { mode: 'number', unsigned: true }).notNull(),
    senderType: mysqlEnum('sender_type', ['customer', 'admin']).notNull(),
    senderId: bigint('sender_id', { mode: 'number', unsigned: true }),
    message: text('message'),
    imageUrl: varchar('image_url', { length: 500 }),
    isRead: tinyint('is_read').default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    chatIdx: index('chat_id').on(table.chatId),
  })
);

export const notifications = mysqlTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true }).notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    message: text('message').notNull(),
    type: varchar('type', { length: 50 }).default('info'), // info, success, warning, error, order, promo
    isRead: tinyint('is_read').default(0),
    linkUrl: varchar('link_url', { length: 500 }),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('user_id').on(table.userId),
    isReadIdx: index('idx_notif_read').on(table.isRead),
  })
);

export const userNotificationPreferences = mysqlTable(
  'user_notification_preferences',
  {
    id: serial('id').primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true }).notNull(),
    emailNotifications: tinyint('email_notifications').default(1),
    smsNotifications: tinyint('sms_notifications').default(0),
    pushNotifications: tinyint('push_notifications').default(1),
    promoNotifications: tinyint('promo_notifications').default(1),
    orderNotifications: tinyint('order_notifications').default(1),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => ({
    userIdIdx: index('idx_user_notif_pref').on(table.userId),
  })
);

// --- REVIEWS & FEEDBACK ---

export const productReviews = mysqlTable(
  'product_reviews',
  {
    id: serial('id').primaryKey(),
    productId: bigint('product_id', { mode: 'number', unsigned: true }).notNull(),
    userId: bigint('user_id', { mode: 'number', unsigned: true }),
    rating: tinyint('rating').notNull(),
    title: varchar('title', { length: 255 }),
    comment: text('comment'),
    authorName: varchar('author_name', { length: 255 }),
    status: mysqlEnum('status', ['pending', 'approved', 'rejected']).default('pending'),
    isFeatured: tinyint('is_featured').default(0),
    isVerifiedPurchase: tinyint('is_verified_purchase').default(0),
    helpfulCount: int('helpful_count').default(0),
    adminReply: text('admin_reply'),
    createdAt: timestamp('created_at').defaultNow(),
    orderId: bigint('order_id', { mode: 'number', unsigned: true }),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    productIdx: index('product_id').on(table.productId),
    userIdIdx: index('user_id').on(table.userId),
    statusIdx: index('idx_review_status').on(table.status),
    // [INTEGRITY FIX] Chống duplicate review bằng DB constraint (bổ sung cho app-level check)
    uniqueUserProduct: unique('uk_review_user_product').on(table.productId, table.userId),
    approvedCreatedIdx: index('idx_product_approved_created').on(
      table.productId,
      table.status,
      table.createdAt
    ),
    deletedAtIdx: index('idx_reviews_deleted').on(table.deletedAt),
  })
);

export const reviewMedia = mysqlTable(
  'review_media',
  {
    id: serial('id').primaryKey(),
    reviewId: bigint('review_id', { mode: 'number', unsigned: true }).notNull(),
    mediaUrl: varchar('media_url', { length: 500 }).notNull(),
    mediaType: varchar('media_type', { length: 50 }).notNull(),
    mimeType: varchar('mime_type', { length: 100 }),
    thumbnailUrl: varchar('thumbnail_url', { length: 500 }),
    position: int('position').default(0),
    fileSize: int('file_size').default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    reviewIdx: index('review_id').on(table.reviewId),
  })
);

// --- STORES ---

export const stores = mysqlTable(
  'stores',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    storeCode: varchar('store_code', { length: 50 }).unique(),
    address: text('address').notNull(),
    city: varchar('city', { length: 100 }).notNull(),
    state: varchar('state', { length: 100 }),
    country: varchar('country', { length: 100 }).default('Vietnam'),
    postalCode: varchar('postal_code', { length: 20 }),
    phone: varchar('phone', { length: 50 }),
    email: varchar('email', { length: 255 }),
    latitude: decimal('latitude', { precision: 10, scale: 8 }),
    longitude: decimal('longitude', { precision: 11, scale: 8 }),
    description: text('description'),
    features: json('features'),
    imageUrl: varchar('image_url', { length: 1000 }),
    isActive: tinyint('is_active').default(1),
    openingDate: date('opening_date'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    cityIdx: index('idx_store_city').on(table.city),
  })
);

export const storeHours = mysqlTable(
  'store_hours',
  {
    id: serial('id').primaryKey(),
    storeId: bigint('store_id', { mode: 'number', unsigned: true }).notNull(),
    dayOfWeek: tinyint('day_of_week').notNull(), // 0-6
    openTime: time('open_time'),
    closeTime: time('close_time'),
    isClosed: tinyint('is_closed').default(0),
  },
  (table) => ({
    storeIdx: index('idx_store_hours_store').on(table.storeId),
  })
);

// --- ADVANCED METADATA ---

export const seoMetadata = mysqlTable(
  'seo_metadata',
  {
    id: serial('id').primaryKey(),
    entityType: mysqlEnum('entity_type', ['product', 'category', 'collection', 'page']).notNull(),
    entityId: bigint('entity_id', { mode: 'number', unsigned: true }).notNull(),
    title: varchar('title', { length: 255 }),
    description: text('description'),
    keywords: varchar('keywords', { length: 500 }),
    ogImageUrl: varchar('og_image_url', { length: 1000 }),
    canonicalUrl: varchar('canonical_url', { length: 500 }),
    structuredData: json('structured_data'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    unq: unique().on(table.entityType, table.entityId),
  })
);

// --- ANALYTICS & METRICS ---

export const dailyMetrics = mysqlTable('daily_metrics', {
  date: date('date').primaryKey(),
  revenue: decimal('revenue', { precision: 15, scale: 2 }).default('0.00'),
  ordersCount: int('orders_count').default(0),
  customersCount: int('customers_count').default(0),
  cancelledCount: int('cancelled_count').default(0),
  totalCost: decimal('total_cost', { precision: 15, scale: 2 }).default('0.00'),
  netProfit: decimal('net_profit', { precision: 15, scale: 2 }).default('0.00'),
  pageviewsCount: int('pageviews_count').default(0),
  visitorsCount: int('visitors_count').default(0),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const searchAnalytics = mysqlTable(
  'search_analytics',
  {
    id: serial('id').primaryKey(),
    query: varchar('query', { length: 255 }).notNull(),
    categoryFilter: varchar('category_filter', { length: 100 }),
    resultsCount: int('results_count').default(0),
    processingTimeMs: int('processing_time_ms').default(0),
    userId: bigint('user_id', { mode: 'number', unsigned: true }),
    ipAddress: varchar('ip_address', { length: 45 }),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    queryIdx: index('idx_query').on(table.query),
    createdAtIdx: index('idx_created_at').on(table.createdAt),
  })
);

export const refundRequests = mysqlTable(
  'refund_requests',
  {
    id: serial('id').primaryKey(),
    orderId: bigint('order_id', { mode: 'number', unsigned: true }).notNull(),
    userId: bigint('user_id', { mode: 'number', unsigned: true }).notNull(),
    amount: decimal('amount', { precision: 12, scale: 2 }).notNull().default('0.00'),
    reason: text('reason').notNull(),
    images: text('images'), // Store image URLs as JSON or newline-separated
    status: mysqlEnum('status', ['pending', 'approved', 'rejected', 'completed']).default(
      'pending'
    ),
    adminResponse: text('admin_response'),
    adminNotes: text('admin_notes'), // Keep existing if it was there, but DB showed admin_response
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    orderIdx: index('order_id').on(table.orderId),
    userIdx: index('user_id').on(table.userId),
  })
);

export const refunds = mysqlTable(
  'refunds',
  {
    id: serial('id').primaryKey(),
    orderId: bigint('order_id', { mode: 'number', unsigned: true }).notNull(),
    requestId: bigint('request_id', { mode: 'number', unsigned: true }).references(
      () => refundRequests.id
    ),
    amount: decimal('refund_amount', { precision: 12, scale: 2 }).notNull(),
    reason: text('reason'),
    status: varchar('status', { length: 50 }).default('completed'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    orderIdx: index('order_id').on(table.orderId),
    requestIdx: index('request_id').on(table.requestId),
    createdAtIdx: index('idx_refunds_created_at').on(table.createdAt),
  })
);

export const transactions = mysqlTable(
  'transactions',
  {
    id: serial('id').primaryKey(),
    orderId: bigint('order_id', { mode: 'number', unsigned: true }).notNull(),
    userId: bigint('user_id', { mode: 'number', unsigned: true }),
    paymentProvider: mysqlEnum('payment_provider', [
      'vnpay',
      'momo',
      'zalopay',
      'bank_transfer',
      'cod',
    ]).notNull(),
    transactionCode: varchar('transaction_code', { length: 100 }),
    amount: decimal('amount', { precision: 15, scale: 2 }).notNull(),
    status: mysqlEnum('status', ['pending', 'success', 'failed', 'refunded'])
      .default('pending')
      .notNull(),
    responseData: json('response_data'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    orderIdx: index('idx_tx_order').on(table.orderId),
    userIdx: index('idx_tx_user').on(table.userId),
    providerIdx: index('idx_tx_provider').on(table.paymentProvider),
  })
);

export const shipments = mysqlTable(
  'shipments',
  {
    id: serial('id').primaryKey(),
    orderId: bigint('order_id', { mode: 'number', unsigned: true }).notNull(),
    warehouseId: bigint('warehouse_id', { mode: 'number', unsigned: true }),
    trackingNumber: varchar('tracking_number', { length: 100 }),
    carrier: varchar('carrier', { length: 100 }),
    status: varchar('status', { length: 50 }).default('preparing'),
    estimatedDelivery: timestamp('estimated_delivery'),
    shippedAt: timestamp('shipped_at'),
    deliveredAt: timestamp('delivered_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    orderIdx: index('order_id').on(table.orderId),
  })
);

export const shipmentItems = mysqlTable(
  'shipment_items',
  {
    id: serial('id').primaryKey(),
    shipmentId: bigint('shipment_id', { mode: 'number', unsigned: true }).notNull(),
    orderItemId: bigint('order_item_id', { mode: 'number', unsigned: true }).notNull(),
    quantity: int('quantity').notNull(),
  },
  (table) => ({
    shipmentIdx: index('shipment_id').on(table.shipmentId),
  })
);

export const systemLogs = mysqlTable(
  'system_logs',
  {
    id: serial('id').primaryKey(),
    level: mysqlEnum('level', ['info', 'warning', 'error', 'critical']).notNull(),
    module: varchar('module', { length: 100 }),
    message: text('message').notNull(),
    details: json('details'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    levelIdx: index('idx_log_level').on(table.level),
    createdAtIdx: index('idx_log_created').on(table.createdAt),
  })
);

export const systemConfig = mysqlTable('system_config', {
  id: bigint('id', { mode: 'number', unsigned: true }).primaryKey().autoincrement(),
  key: varchar('key', { length: 255 }).notNull().unique(),
  value: text('value'),
  description: varchar('description', { length: 255 }),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const cookieConsents = mysqlTable('cookie_consents', {
  id: serial('id').primaryKey(),
  sessionId: varchar('session_id', { length: 255 }).notNull().unique(),
  consents: json('consents').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const dataRequests = mysqlTable(
  'data_requests',
  {
    id: serial('id').primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id),
    requestType: mysqlEnum('request_type', ['export', 'delete', 'modify']).notNull(),
    status: mysqlEnum('status', ['pending', 'processing', 'completed', 'rejected']).default(
      'pending'
    ),
    reason: text('reason'),
    adminNotes: text('admin_notes'),
    completedAt: timestamp('completed_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    userIdx: index('idx_user').on(table.userId),
    statusIdx: index('idx_status').on(table.status),
    createdAtIdx: index('idx_created_at').on(table.createdAt),
  })
);

export const contactMessages = mysqlTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  subject: varchar('subject', { length: 500 }).notNull(),
  message: text('message').notNull(),
  status: mysqlEnum('status', [
    'new',
    'read',
    'replied',
    'in_progress',
    'resolved',
    'closed',
  ]).default('new'),
  userId: bigint('user_id', { mode: 'number', unsigned: true }),
  adminNotes: text('admin_notes'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});
// settings table removed for consolidation into site_settings

export const passwordResets = mysqlTable(
  'password_resets',
  {
    id: serial('id').primaryKey(),
    email: varchar('email', { length: 255 }).notNull(),
    token: varchar('token', { length: 255 }).notNull().unique(),
    expiresAt: datetime('expires_at').notNull(),
    used: tinyint('used').default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    tokenIdx: index('idx_token').on(table.token),
    emailIdx: index('idx_email').on(table.email),
    expiresIdx: index('idx_expires_at').on(table.expiresAt),
  })
);

export const sepayTransactions = mysqlTable(
  'sepay_transactions',
  {
    id: serial('id').primaryKey(),
    sepayId: bigint('sepay_id', { mode: 'number' }).unique(),
    gateway: varchar('gateway', { length: 100 }),
    transactionDate: timestamp('transaction_date'),
    accountNumber: varchar('account_number', { length: 100 }),
    transferType: mysqlEnum('transfer_type', ['in', 'out']),
    transferAmount: decimal('transfer_amount', { precision: 20, scale: 2 }),
    accumulated: decimal('accumulated', { precision: 20, scale: 2 }),
    content: text('content'),
    code: varchar('code', { length: 100 }), // The extracted code for matching
    referenceCode: varchar('reference_code', { length: 255 }),
    description: text('description'), // Original raw description
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    sepayIdIdx: index('idx_sepay_id').on(table.sepayId),
    codeIdx: index('idx_sepay_code').on(table.code),
  })
);

export const customerNotes = mysqlTable(
  'customer_notes',
  {
    id: serial('id').primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    adminId: bigint('admin_id', { mode: 'number', unsigned: true }).references(
      () => adminUsers.id,
      { onDelete: 'set null' }
    ),
    note: text('note').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    userIdIdx: index('idx_note_user').on(table.userId),
    adminIdIdx: index('idx_cn_admin').on(table.adminId),
  })
);

export const media = mysqlTable(
  'media',
  {
    id: serial('id').primaryKey(),
    fileName: varchar('file_name', { length: 255 }).notNull(),
    filePath: varchar('file_path', { length: 500 }).notNull().unique(), // URL or relative path
    fileSize: int('file_size'), // in bytes
    mimeType: varchar('mime_type', { length: 100 }),
    width: int('width'),
    height: int('height'),
    altText: varchar('alt_text', { length: 255 }),
    folder: varchar('folder', { length: 100 }).default('general'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    pathIdx: index('idx_media_path').on(table.filePath),
    createdIdx: index('idx_media_created').on(table.createdAt),
  })
);

export const bulkDiscounts = mysqlTable(
  'bulk_discounts',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    discountPercentage: int('discount_percentage').notNull(),
    categoryId: bigint('category_id', { mode: 'number', unsigned: true }), // Null means all categories
    startTime: timestamp('start_time').notNull(),
    endTime: timestamp('end_time').notNull(),
    isActive: tinyint('is_active').default(1),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    activeIdx: index('idx_bulk_active').on(table.isActive),
    timeIdx: index('idx_bulk_time').on(table.startTime, table.endTime),
  })
);

export const siteSettings = mysqlTable('site_settings', {
  id: serial('id').primaryKey(),
  key: varchar('key', { length: 100 }).unique().notNull(),
  value: json('value'), // Stores value as JSON string or object
  valueType: varchar('value_type', { length: 50 }).default('string'),
  description: varchar('description', { length: 255 }),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const settings = siteSettings;

export const menuItems = mysqlTable('menu_items', {
  id: serial('id').primaryKey(),
  parentId: bigint('parent_id', { mode: 'number', unsigned: true }),
  location: varchar('location', { length: 100 }), // header, footer_col1, footer_col2, footer_col3, footer_bottom
  title: varchar('title', { length: 255 }).notNull(),
  titleEn: varchar('title_en', { length: 255 }),
  href: varchar('href', { length: 500 }),
  icon: varchar('icon', { length: 100 }),
  order: int('display_order').default(0),
  isActive: tinyint('is_active').default(1),
  createdAt: timestamp('created_at').defaultNow(),
});

/**
 * Bảng quản lý nội dung động cho các trang Landing (Home, Men, Women, Kids).
 * Mỗi dòng là một "khối nội dung" (Section) mà Admin có thể tạo/sửa/xóa từ Dashboard.
 */
export const pageSections = mysqlTable(
  'page_sections',
  {
    id: serial('id').primaryKey(),
    pageSlug: varchar('page_slug', { length: 50 }).notNull(), // 'home', 'men', 'women', 'kids'
    sectionType: varchar('section_type', { length: 50 }).notNull(), // 'hero_slide', 'featured_collection', 'category_card', 'athlete_card', 'banner_cta'
    title: varchar('title', { length: 255 }).notNull(),
    subtitle: varchar('subtitle', { length: 500 }),
    imageUrl: varchar('image_url', { length: 1000 }),
    mobileImageUrl: varchar('mobile_image_url', { length: 1000 }),
    linkUrl: varchar('link_url', { length: 1000 }),
    linkText: varchar('link_text', { length: 100 }),
    badgeText: varchar('badge_text', { length: 50 }), // "From 1.500.000 ₫", "NEW", etc.
    icon: varchar('icon', { length: 100 }), // Lucide icon name for category cards
    extraData: json('extra_data'), // Flexible JSON for additional props
    displayOrder: int('display_order').default(0),
    isActive: tinyint('is_active').default(1),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    pageSlugIdx: index('idx_ps_page_slug').on(table.pageSlug),
    pageTypeIdx: index('idx_ps_page_type').on(table.pageSlug, table.sectionType),
    orderIdx: index('idx_ps_order').on(table.displayOrder),
  })
);

export const newsletterCampaigns = mysqlTable('newsletter_campaigns', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  subject: varchar('subject', { length: 255 }).notNull(),
  message: text('message').notNull(),
  recipientCount: int('recipient_count').default(0),
  sentAt: timestamp('sent_at').defaultNow(),
  adminId: bigint('admin_id', { mode: 'number', unsigned: true }),
});

export const emailTemplates = mysqlTable('email_templates', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(), // Tên hiển thị: "Xác nhận đơn hàng"
  slug: varchar('slug', { length: 100 }).notNull().unique(), // Key: "order_confirmation"
  subject: varchar('subject', { length: 255 }).notNull(),
  htmlBody: longtext('html_body').notNull(),
  variables: text('variables'), // Ghi chú các biến khả dụng: "customer_name, order_id"
  description: varchar('description', { length: 500 }),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

export const externalApiKeys = mysqlTable(
  'external_api_keys',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    prefix: varchar('prefix', { length: 16 }).notNull(),
    hashedKey: varchar('hashed_key', { length: 64 }).notNull(),
    scopes: json('scopes').notNull(),
    status: mysqlEnum('status', ['active', 'revoked']).default('active').notNull(),
    expiresAt: timestamp('expires_at'),
    lastUsedAt: timestamp('last_used_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    hashedKeyUnq: unique('idx_hashed_key').on(table.hashedKey),
  })
);

export const adminAuditLogs = mysqlTable(
  'admin_audit_logs',
  {
    id: serial('id').primaryKey(),
    adminId: bigint('admin_id', { mode: 'number', unsigned: true }),
    adminEmail: varchar('admin_email', { length: 255 }),
    action: varchar('action', { length: 100 }).notNull(),
    targetType: varchar('target_type', { length: 50 }),
    targetId: varchar('target_id', { length: 100 }),
    details: json('details'),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    adminIdx: index('idx_aal_admin').on(table.adminId),
    actionIdx: index('idx_aal_action').on(table.action),
    targetIdx: index('idx_aal_target').on(table.targetType, table.targetId),
    createdAtIdx: index('idx_aal_created').on(table.createdAt),
  })
);

export const backInStockSubscriptions = mysqlTable(
  'back_in_stock_subscriptions',
  {
    id: serial('id').primaryKey(),
    productId: bigint('product_id', { mode: 'number', unsigned: true }).notNull(),
    productVariantId: bigint('product_variant_id', { mode: 'number', unsigned: true }),
    size: varchar('size', { length: 20 }),
    email: varchar('email', { length: 255 }).notNull(),
    userId: bigint('user_id', { mode: 'number', unsigned: true }),
    status: mysqlEnum('status', ['pending', 'notified', 'cancelled']).default('pending').notNull(),
    notifiedAt: timestamp('notified_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    prodVariantIdx: index('idx_biss_prod_variant').on(table.productId, table.productVariantId),
    emailIdx: index('idx_biss_email').on(table.email),
    statusIdx: index('idx_biss_status').on(table.status),
  })
);

export const jobPositions = mysqlTable(
  'job_positions',
  {
    id: serial('id').primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    department: varchar('department', { length: 100 }).notNull(),
    location: varchar('location', { length: 255 }).notNull(),
    type: mysqlEnum('type', ['Full-time', 'Part-time', 'Remote', 'Hybrid'])
      .default('Full-time')
      .notNull(),
    status: mysqlEnum('status', ['active', 'closed']).default('active').notNull(),
    description: text('description'),
    requirements: text('requirements'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    deptIdx: index('idx_jp_dept').on(table.department),
    statusIdx: index('idx_jp_status').on(table.status),
  })
);

export const jobApplications = mysqlTable(
  'job_applications',
  {
    id: serial('id').primaryKey(),
    jobId: bigint('job_id', { mode: 'number', unsigned: true }),
    fullName: varchar('full_name', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 50 }),
    resumeUrl: text('resume_url'),
    coverLetter: text('cover_letter'),
    status: mysqlEnum('status', ['pending', 'reviewed', 'interviewed', 'accepted', 'rejected'])
      .default('pending')
      .notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    jobIdx: index('idx_ja_job').on(table.jobId),
    emailIdx: index('idx_ja_email').on(table.email),
  })
);

// ─── FOOTWEAR & ERP EXTENSIONS ───────────────────────────────────────────

export const sizeCharts = mysqlTable(
  'size_charts',
  {
    id: serial('id').primaryKey(),
    brand: varchar('brand', { length: 100 }).notNull(),
    category: varchar('category', { length: 100 }).default('shoes').notNull(),
    gender: mysqlEnum('gender', ['men', 'women', 'unisex', 'kids']).default('unisex').notNull(),
    chartData: json('chart_data').notNull(), // Matrix [{ eu: '40', us: '7', uk: '6.5', cm: '25' }, ...]
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    brandIdx: index('idx_sc_brand').on(table.brand),
    brandCategoryGenderIdx: index('idx_brand_category_gender').on(
      table.brand,
      table.category,
      table.gender
    ),
  })
);

export const suppliers = mysqlTable(
  'suppliers',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    code: varchar('code', { length: 50 }).notNull().unique(),
    contactName: varchar('contact_name', { length: 255 }),
    email: varchar('email', { length: 255 }),
    phone: varchar('phone', { length: 50 }),
    address: text('address'),
    status: mysqlEnum('status', ['active', 'inactive']).default('active').notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    codeIdx: index('idx_sup_code').on(table.code),
    statusIdx: index('idx_sup_status').on(table.status),
  })
);

export const purchaseOrders = mysqlTable(
  'purchase_orders',
  {
    id: serial('id').primaryKey(),
    poNumber: varchar('po_number', { length: 100 }).notNull().unique(),
    supplierId: bigint('supplier_id', { mode: 'number', unsigned: true }).notNull(),
    status: mysqlEnum('status', ['draft', 'sent', 'shipping', 'received', 'cancelled'])
      .default('draft')
      .notNull(),
    totalAmount: decimal('total_amount', { precision: 15, scale: 2 }).default('0.00').notNull(),
    expectedDelivery: timestamp('expected_delivery'),
    receivedAt: timestamp('received_at'),
    notes: text('notes'),
    createdByAdminId: bigint('created_by_admin_id', { mode: 'number', unsigned: true }),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    supplierIdx: index('idx_po_supplier').on(table.supplierId),
    statusIdx: index('idx_po_status').on(table.status),
  })
);

export const purchaseOrderItems = mysqlTable(
  'purchase_order_items',
  {
    id: serial('id').primaryKey(),
    purchaseOrderId: bigint('purchase_order_id', { mode: 'number', unsigned: true }).notNull(),
    productVariantId: bigint('product_variant_id', { mode: 'number', unsigned: true }).notNull(),
    quantity: int('quantity').notNull(),
    unitCost: decimal('unit_cost', { precision: 12, scale: 2 }).notNull(),
    receivedQuantity: int('received_quantity').default(0).notNull(),
  },
  (table) => ({
    poIdx: index('idx_poi_po').on(table.purchaseOrderId),
    variantIdx: index('idx_poi_variant').on(table.productVariantId),
  })
);

export const shippingCarriers = mysqlTable('shipping_carriers', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  code: varchar('code', { length: 50 }).notNull().unique(),
  baseFee: decimal('base_fee', { precision: 12, scale: 2 }).default('30000.00').notNull(),
  freeShippingThreshold: decimal('free_shipping_threshold', { precision: 12, scale: 2 }).default(
    '1000000.00'
  ),
  estimatedDays: varchar('estimated_days', { length: 50 }).default('2-4 ngày'),
  isActive: tinyint('is_active').default(1).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});

// ─────────────────────────────────────────────────────────────────────────────
// FEATURE: RETURNS & EXCHANGES (RMA)
// ─────────────────────────────────────────────────────────────────────────────

export const returnExchangeRequests = mysqlTable(
  'return_exchange_requests',
  {
    id: serial('id').primaryKey(),
    requestCode: varchar('request_code', { length: 50 }).notNull().unique(), // e.g. RMA-100234
    orderId: bigint('order_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => orders.id),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id),
    type: mysqlEnum('type', [
      'return_refund',
      'exchange_size',
      'exchange_color',
      'warranty',
    ]).notNull(),
    status: mysqlEnum('status', [
      'pending',
      'approved',
      'received_original',
      'processing',
      'shipped_replacement',
      'completed',
      'rejected',
    ]).default('pending'),
    reason: text('reason').notNull(),
    images: text('images'), // JSON array of image URLs
    adminResponse: text('admin_response'),
    adminNotes: text('admin_notes'),
    processedByAdminId: bigint('processed_by_admin_id', { mode: 'number', unsigned: true }),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    orderIdx: index('idx_rma_order').on(table.orderId),
    userIdx: index('idx_rma_user').on(table.userId),
    statusIdx: index('idx_rma_status').on(table.status),
    codeIdx: index('idx_rma_code').on(table.requestCode),
  })
);

export const returnExchangeItems = mysqlTable(
  'return_exchange_items',
  {
    id: serial('id').primaryKey(),
    requestId: bigint('request_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => returnExchangeRequests.id),
    originalVariantId: bigint('original_variant_id', { mode: 'number', unsigned: true }).notNull(),
    quantity: int('quantity').notNull().default(1),
    replacementVariantId: bigint('replacement_variant_id', { mode: 'number', unsigned: true }),
    itemCondition: mysqlEnum('item_condition', ['good', 'damaged', 'dirty', 'used']).default(
      'good'
    ),
  },
  (table) => ({
    requestIdx: index('idx_rei_request').on(table.requestId),
  })
);

// ─────────────────────────────────────────────────────────────────────────────
// FEATURE: PRODUCT COMBOS & BUNDLES
// ─────────────────────────────────────────────────────────────────────────────

export const combos = mysqlTable(
  'combos',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    nameEn: varchar('name_en', { length: 255 }),
    description: text('description'),
    descriptionEn: text('description_en'),
    slug: varchar('slug', { length: 255 }).unique(),
    discountType: mysqlEnum('discount_type', [
      'fixed_price',
      'percentage',
      'fixed_discount',
    ]).notNull(),
    discountValue: decimal('discount_value', { precision: 12, scale: 2 }).notNull(),
    minQuantity: int('min_quantity').default(1),
    isActive: tinyint('is_active').default(1),
    startDate: timestamp('start_date'),
    endDate: timestamp('end_date'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    activeIdx: index('idx_combo_active').on(table.isActive),
    dateIdx: index('idx_combo_dates').on(table.startDate, table.endDate),
  })
);

export const comboItems = mysqlTable(
  'combo_items',
  {
    id: serial('id').primaryKey(),
    comboId: bigint('combo_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => combos.id, { onDelete: 'cascade' }),
    productId: bigint('product_id', { mode: 'number', unsigned: true }).notNull(),
    isRequired: tinyint('is_required').default(1), // 1 = required, 0 = optional upsell
    specialPrice: decimal('special_price', { precision: 12, scale: 2 }), // Price of this item inside the combo
    quantity: int('quantity').default(1),
    sortOrder: int('sort_order').default(0),
  },
  (table) => ({
    comboIdx: index('idx_ci_combo').on(table.comboId),
    productIdx: index('idx_ci_product').on(table.productId),
  })
);

// ─────────────────────────────────────────────────────────────────────────────
// FEATURE: AI CHATBOT KNOWLEDGE BASE & CONVERSATION MONITOR
// ─────────────────────────────────────────────────────────────────────────────

export const aiKnowledgeDocs = mysqlTable(
  'ai_knowledge_docs',
  {
    id: serial('id').primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    titleEn: varchar('title_en', { length: 255 }),
    content: longtext('content').notNull(),
    contentType: mysqlEnum('content_type', [
      'policy',
      'faq',
      'product_guide',
      'size_guide',
      'promotion',
      'custom',
    ]).default('custom'),
    isActive: tinyint('is_active').default(1),
    uploadedByAdminId: bigint('uploaded_by_admin_id', { mode: 'number', unsigned: true }),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    activeIdx: index('idx_akd_active').on(table.isActive),
    typeIdx: index('idx_akd_type').on(table.contentType),
  })
);

export const chatSessions = mysqlTable(
  'chat_sessions',
  {
    id: serial('id').primaryKey(),
    sessionId: varchar('session_id', { length: 100 }).notNull().unique(),
    userId: bigint('user_id', { mode: 'number', unsigned: true }).references(() => users.id),
    guestName: varchar('guest_name', { length: 100 }),
    status: mysqlEnum('status', ['active', 'closed', 'taken_over']).default('active'),
    takenOverByAdminId: bigint('taken_over_by_admin_id', { mode: 'number', unsigned: true }),
    takenOverAt: timestamp('taken_over_at'),
    satisfactionScore: int('satisfaction_score'), // 1-5 rating
    totalMessages: int('total_messages').default(0),
    lastMessageAt: timestamp('last_message_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    sessionIdx: index('idx_cs_session').on(table.sessionId),
    userIdx: index('idx_cs_user').on(table.userId),
    statusIdx: index('idx_cs_status').on(table.status),
    lastMsgIdx: index('idx_cs_last_msg').on(table.lastMessageAt),
  })
);

export const chatMessages = mysqlTable(
  'chat_messages',
  {
    id: serial('id').primaryKey(),
    sessionId: bigint('session_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => chatSessions.id, { onDelete: 'cascade' }),
    role: mysqlEnum('role', ['user', 'assistant', 'admin']).notNull(),
    content: text('content').notNull(),
    isRead: tinyint('is_read').default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    sessionIdx: index('idx_cm_session').on(table.sessionId),
    roleIdx: index('idx_cm_role').on(table.role),
  })
);

// ─── EXTENSIONS: SESSIONS, RESTOCK, INSTALLMENTS & TAGS ──────────────────────

export const userSessions = mysqlTable(
  'user_sessions',
  {
    id: serial('id').primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sessionToken: varchar('session_token', { length: 255 }).notNull().unique(),
    deviceName: varchar('device_name', { length: 255 }),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    isTrusted: tinyint('is_trusted').default(0),
    lastActiveAt: timestamp('last_active_at').defaultNow().onUpdateNow(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    userIdx: index('idx_user_sessions_user_id').on(table.userId),
    expiresIdx: index('idx_user_sessions_expires_at').on(table.expiresAt),
  })
);

export const restockNotifications = mysqlTable(
  'restock_notifications',
  {
    id: serial('id').primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true }).references(() => users.id, {
      onDelete: 'set null',
    }),
    productId: bigint('product_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    variantId: bigint('variant_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    email: varchar('email', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 50 }),
    status: mysqlEnum('status', ['pending', 'notified', 'cancelled', 'expired']).default('pending'),
    notifiedAt: timestamp('notified_at'),
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    variantStatusIdx: index('idx_restock_variant_status').on(table.variantId, table.status),
    emailIdx: index('idx_restock_email').on(table.email),
  })
);

export const installmentPlans = mysqlTable(
  'installment_plans',
  {
    id: serial('id').primaryKey(),
    orderId: bigint('order_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => orders.id, { onDelete: 'restrict' }),
    transactionId: bigint('transaction_id', { mode: 'number', unsigned: true }).references(
      () => transactions.id,
      { onDelete: 'set null' }
    ),
    provider: mysqlEnum('provider', [
      'fundiin',
      'kredivo',
      'momo_paylater',
      'vnpay_installment',
    ]).notNull(),
    partnerPlanId: varchar('partner_plan_id', { length: 100 }),
    totalAmount: decimal('total_amount', { precision: 15, scale: 2 }).notNull(),
    downPayment: decimal('down_payment', { precision: 15, scale: 2 }).notNull().default('0.00'),
    financedAmount: decimal('financed_amount', { precision: 15, scale: 2 }).notNull(),
    interestRate: decimal('interest_rate', { precision: 5, scale: 2 }).notNull().default('0.00'),
    installmentMonths: int('installment_months').notNull(),
    monthlyAmount: decimal('monthly_amount', { precision: 15, scale: 2 }).notNull(),
    status: mysqlEnum('status', [
      'pending',
      'approved',
      'rejected',
      'settled',
      'defaulted',
    ]).default('pending'),
    reconciledAt: timestamp('reconciled_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
  },
  (table) => ({
    orderIdx: index('idx_installment_order').on(table.orderId),
    providerStatusIdx: index('idx_installment_provider_status').on(table.provider, table.status),
  })
);

export const productTags = mysqlTable('product_tags', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  description: varchar('description', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const productTagRelations = mysqlTable(
  'product_tag_relations',
  {
    id: serial('id').primaryKey(),
    productId: bigint('product_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    tagId: bigint('tag_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => productTags.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => ({
    productTagUnq: unique('uk_product_tag').on(table.productId, table.tagId),
    tagProductIdx: index('idx_tag_product').on(table.tagId),
  })
);

export const adminExportJobs = mysqlTable(
  'admin_export_jobs',
  {
    id: serial('id').primaryKey(),
    type: varchar('type', { length: 50 }).notNull(),
    status: mysqlEnum('status', ['pending', 'processing', 'done', 'failed'])
      .default('pending')
      .notNull(),
    fileName: varchar('file_name', { length: 255 }),
    totalRows: int('total_rows').default(0),
    errorMessage: text('error_message'),
    filtersJson: json('filters_json'),
    adminUserId: bigint('admin_user_id', { mode: 'number', unsigned: true }).references(
      () => adminUsers.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    completedAt: timestamp('completed_at'),
  },
  (table) => ({
    adminUserIdx: index('idx_admin_export_jobs_user').on(table.adminUserId),
    statusIdx: index('idx_admin_export_jobs_status').on(table.status),
  })
);

export const loyaltyTiers = mysqlTable(
  'loyalty_tiers',
  {
    id: serial('id').primaryKey(),
    code: varchar('code', { length: 50 }).notNull().unique(),
    name: varchar('name', { length: 100 }).notNull(),
    minLifetimePoints: int('min_lifetime_points', { unsigned: true }).default(0).notNull(),
    discountPercent: decimal('discount_percent', { precision: 5, scale: 2 })
      .default('0.00')
      .notNull(),
    pointsMultiplier: decimal('points_multiplier', { precision: 4, scale: 2 })
      .default('1.00')
      .notNull(),
    freeShippingThreshold: decimal('free_shipping_threshold', { precision: 12, scale: 2 }),
    benefitsJson: json('benefits_json'),
    position: int('position').default(0).notNull(),
    isActive: tinyint('is_active').default(1).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    codeUnq: unique('uq_loyalty_tiers_code').on(table.code),
  })
);

export const productRelated = mysqlTable(
  'product_related',
  {
    id: serial('id').primaryKey(),
    productId: bigint('product_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    relatedProductId: bigint('related_product_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    relationType: mysqlEnum('relation_type', ['related', 'cross_sell', 'up_sell', 'accessory'])
      .default('related')
      .notNull(),
    position: int('position').default(0).notNull(),
    isManual: tinyint('is_manual').default(1).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    unqRelation: unique('uq_product_related').on(
      table.productId,
      table.relatedProductId,
      table.relationType
    ),
    listingIdx: index('idx_product_related_listing').on(
      table.productId,
      table.relationType,
      table.position
    ),
    reverseIdx: index('idx_product_related_reverse').on(table.relatedProductId),
  })
);

export const referralCodes = mysqlTable(
  'referral_codes',
  {
    id: serial('id').primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    code: varchar('code', { length: 50 }).notNull().unique(),
    rewardType: mysqlEnum('reward_type', ['points', 'voucher', 'fixed_amount'])
      .default('points')
      .notNull(),
    referrerRewardValue: decimal('referrer_reward_value', { precision: 12, scale: 2 })
      .default('0.00')
      .notNull(),
    referredRewardValue: decimal('referred_reward_value', { precision: 12, scale: 2 })
      .default('0.00')
      .notNull(),
    maxUses: int('max_uses', { unsigned: true }),
    useCount: int('use_count', { unsigned: true }).default(0).notNull(),
    isActive: tinyint('is_active').default(1).notNull(),
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    codeUnq: unique('uq_referral_codes_code').on(table.code),
    userIdx: index('idx_referral_codes_user').on(table.userId),
  })
);

export const referrals = mysqlTable(
  'referrals',
  {
    id: serial('id').primaryKey(),
    referralCodeId: bigint('referral_code_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => referralCodes.id, { onDelete: 'restrict' }),
    referrerUserId: bigint('referrer_user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    referredUserId: bigint('referred_user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    status: mysqlEnum('status', ['pending', 'qualified', 'rewarded', 'cancelled'])
      .default('pending')
      .notNull(),
    qualifyingOrderId: bigint('qualifying_order_id', { mode: 'number', unsigned: true }).references(
      () => orders.id,
      { onDelete: 'set null' }
    ),
    referrerRewardedAt: timestamp('referrer_rewarded_at'),
    referredRewardedAt: timestamp('referred_rewarded_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    referredUserUnq: unique('uq_referrals_referred_user').on(table.referredUserId),
    codeIdx: index('idx_referrals_code').on(table.referralCodeId),
    referrerIdx: index('idx_referrals_referrer').on(table.referrerUserId),
    orderIdx: index('idx_referrals_order').on(table.qualifyingOrderId),
  })
);

export const pushNotificationTokens = mysqlTable(
  'push_notification_tokens',
  {
    id: serial('id').primaryKey(),
    userId: bigint('user_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    deviceToken: varchar('device_token', { length: 500 }).notNull().unique(),
    platform: mysqlEnum('platform', ['ios', 'android', 'web']).notNull(),
    deviceName: varchar('device_name', { length: 255 }),
    isActive: tinyint('is_active').default(1).notNull(),
    lastUsedAt: timestamp('last_used_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    tokenUnq: unique('uq_push_tokens_token').on(table.deviceToken),
    userActiveIdx: index('idx_push_tokens_user').on(table.userId, table.isActive),
  })
);
