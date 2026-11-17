# TOAN Store — Admin API Reference

> **Status**: Reference documentation; endpoint behavior and permissions must be verified against current Route Handlers.
> **Base URL**: `https://your-domain.com`  
> **Auth**: HTTP-Only Cookie (`toan_admin_session`) — set automatically after `/api/auth/login-admin`  
> **Permission model**: RBAC — each endpoint may require a specific permission string (e.g. `write:products`).

> This document can lag behind the code. It is not an authorization test or a guarantee that every listed route is enabled in the deployed environment.

---

## Table of Contents

1. [Authentication & Session](#1-authentication--session)
2. [Dashboard & Analytics](#2-dashboard--analytics)
3. [Products](#3-products)
4. [Categories](#4-categories)
5. [Inventory & Warehouses](#5-inventory--warehouses)
6. [Size Charts ⭐](#6-size-charts)
7. [Suppliers ⭐](#7-suppliers)
8. [Purchase Orders ⭐](#8-purchase-orders)
9. [Orders](#9-orders)
10. [Shipments ⭐](#10-shipments)
11. [Shipping Carriers ⭐](#11-shipping-carriers)
12. [Refunds](#12-refunds)
13. [Users & Customers](#13-users--customers)
14. [Loyalty & Membership ⭐](#14-loyalty--membership)
15. [Staff Management](#15-staff-management)
16. [Roles & Permissions](#16-roles--permissions)
17. [Flash Sales](#17-flash-sales)
18. [Vouchers](#18-vouchers)
19. [Promo Codes / Coupons](#19-promo-codes--coupons)
20. [Gift Cards](#20-gift-cards)
21. [Marketing - Bulk Discounts](#21-marketing--bulk-discounts)
22. [Banners](#22-banners)
    23: [News & Content](#23-news--content)
23. [FAQs](#24-faqs)
24. [Menus](#25-menus)
25. [CMS Pages & Page Sections](#26-cms-pages--page-sections)
26. [SEO Metadata](#27-seo-metadata)
27. [Media Library](#28-media-library)
28. [Careers & Job Applications](#29-careers--job-applications)
29. [Customer Support (Chat)](#30-customer-support-chat)
30. [Contact Messages](#31-contact-messages)
31. [Stores](#32-stores)
32. [Reviews](#33-reviews)
33. [Settings](#34-settings)
34. [Audit Logs](#35-audit-logs)
35. [Reports](#36-reports)
36. [Automation](#37-automation)
37. [AI Endpoints](#38-ai-endpoints)
38. [Telegram Bot Management ⭐](#39-telegram-bot-management)
39. [Product Combos & Bundles ⭐](#40-product-combos--bundles)
40. [Returns & Exchanges (RMA) ⭐](#41-returns--exchanges-rma)
41. [Recycle Bin & Trash Studio ⭐](#42-recycle-bin--trash-studio)
42. [Database Backup & Retention ⭐](#43-database-backup--retention)
43. [AI Knowledge Base Studio ⭐](#44-ai-knowledge-base-studio)
44. [Data Models](#data-models)

---

## Conventions

### Standard Response Envelope

```json
{
  "success": true,
  "data": {},
  "message": "Optional human-readable message",
  "pagination": { "page": 1, "limit": 20, "total": 150, "totalPages": 8 }
}
```

Error response:

```json
{ "success": false, "message": "Description of the error" }
```

### HTTP Status Codes

| Code  | Meaning                             |
| ----- | ----------------------------------- |
| `200` | OK                                  |
| `201` | Created                             |
| `400` | Bad Request                         |
| `401` | Unauthorized — no valid session     |
| `403` | Forbidden — insufficient permission |
| `404` | Not Found                           |
| `429` | Rate Limited                        |
| `500` | Server Error                        |

### Pagination

Append `?page=1&limit=20` to list endpoints.

---

## 1. Authentication & Session

### POST `/api/auth/login-admin`

Login as admin. Sets `toan_admin_session` cookie.

**Body:**

```json
{ "email": "admin@toanstore.com", "password": "your-password" }
```

**Response `200`:**

```json
{ "success": true, "data": { "requiresTwoFactor": false } }
```

If 2FA enabled: `requiresTwoFactor: true` → call `/api/auth/2fa/verify`.

---

### GET `/api/admin/auth/me`

Returns the currently authenticated admin profile + permissions list.

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "id": 1,
    "username": "admin",
    "email": "admin@toanstore.com",
    "fullName": "Toan Admin",
    "roleId": 1,
    "roleName": "Super Admin",
    "permissions": ["read:products", "write:products", "..."]
  }
}
```

---

### POST `/api/admin/auth/2fa/setup`

Enable or disable Two-Factor Authentication.

**Body (enable):** `{ "action": "enable" }`  
**Response:** Returns TOTP secret + QR code URI.

**Body (disable):** `{ "action": "disable", "token": "123456" }`

---

### POST `/api/auth/logout?type=admin`

Invalidates session and clears cookies.

---

## 2. Dashboard & Analytics

### GET `/api/admin/dashboard`

KPI summary: revenue, orders, products, users, recent orders, low stock alerts.

---

### GET `/api/admin/analytics`

Revenue trend and order count by period.  
**Query:** `?period=7d|30d|90d`

---

### GET `/api/admin/analytics/live`

Real-time visitor count and active carts (Redis counters).

---

### GET `/api/admin/analytics/profit`

Profit margin report: cost vs revenue breakdown.

---

### GET `/api/admin/analytics/inventory`

Inventory turnover and dead-stock analysis.

---

## 3. Products

### GET `/api/admin/products`

**Query:** `?page=1&limit=20&search=nike&category=1&status=active`

---

### POST `/api/admin/products`

**Body:**

```json
{
  "name": "Nike Air Max 270",
  "slug": "nike-air-max-270",
  "price": 3500000,
  "msrpPrice": 4200000,
  "categoryId": 1,
  "brandId": 2,
  "gender": "men",
  "status": "active",
  "variants": [{ "sku": "AM270-41", "size": "41", "color": "Black", "stock": 10 }]
}
```

**Required:** `name`, `price`, `categoryId`

---

### GET `/api/admin/products/[id]`

Product detail with variants, images, and attributes.

---

### PUT `/api/admin/products/[id]`

Full product update.

---

### DELETE `/api/admin/products?id={id}`

Soft-delete (moves to Trash).

---

### POST `/api/admin/products/bulk`

**Body:** `{ "action": "delete"|"activate"|"deactivate", "ids": [1,2,3] }`

---

## 4. Categories

### GET `/api/admin/categories`

### POST `/api/admin/categories`

```json
{
  "name": "Running Shoes",
  "nameEn": "Running Shoes",
  "slug": "running-shoes",
  "parentId": null,
  "imageUrl": "https://...",
  "isActive": true
}
```

### PUT `/api/admin/categories/[id]`

### DELETE `/api/admin/categories/[id]`

### POST `/api/admin/categories/reorder`

```json
{ "orderedIds": [3, 1, 4, 2] }
```

### POST `/api/admin/categories/import`

`multipart/form-data`, field: `file` (CSV)

### POST `/api/admin/categories/bulk`

```json
{ "action": "delete"|"restore", "ids": [1,2,3] }
```

---

## 5. Inventory & Warehouses

### GET `/api/admin/inventory`

**Query:** `?warehouseId=1&search=nike&lowStock=true`

### POST `/api/admin/inventory`

**Adjust mode:**

```json
{
  "mode": "adjust",
  "productVariantId": 42,
  "warehouseId": 1,
  "adjustment": 10,
  "reason": "restock",
  "notes": "Manual restock"
}
```

**Update mode:**

```json
{ "mode": "update", "id": 15, "quantity": 50 }
```

### GET `/api/admin/inventory/alerts` — Items below threshold

### GET `/api/admin/inventory/logs` — Inventory change history

### POST `/api/admin/inventory/bulk` — `{ "ids": [1,2,3] }` (delete)

### GET `/api/admin/warehouses`

### POST `/api/admin/warehouses`

```json
{ "name": "Kho Hà Nội", "address": "...", "phone": "...", "isDefault": false }
```

### PUT `/api/admin/warehouses/[id]`

### POST `/api/admin/inventory/transfers`

```json
{ "fromWarehouseId": 1, "toWarehouseId": 2, "productVariantId": 42, "quantity": 5 }
```

---

## 6. Size Charts

**Base path:** `/api/admin/size-charts`

### GET `/api/admin/size-charts`

Returns all size charts ordered newest first.

**Response `200`:**

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "brand": "Nike",
      "category": "shoes",
      "gender": "men",
      "chartData": {
        "headers": ["EU", "US", "UK", "CM"],
        "rows": [
          ["40", "7", "6", "25.0"],
          ["41", "8", "7", "25.5"]
        ]
      },
      "createdAt": "2026-01-15T08:00:00Z"
    }
  ]
}
```

---

### POST `/api/admin/size-charts`

**Create** (omit `id`) or **update** (include `id`).

```json
{
  "brand": "Adidas",
  "category": "shoes",
  "gender": "women",
  "chartData": {
    "headers": ["EU", "US", "UK", "CM"],
    "rows": [["36", "5.5", "3.5", "22.5"]]
  }
}
```

| Field       | Required | Type   | Notes                                                       |
| ----------- | -------- | ------ | ----------------------------------------------------------- |
| `brand`     | ✅       | string | e.g. "Nike", "Adidas"                                       |
| `chartData` | ✅       | object | `{ headers: string[], rows: string[][] }`                   |
| `category`  | ❌       | string | Default: `"shoes"`                                          |
| `gender`    | ❌       | enum   | `men` \| `women` \| `unisex` \| `kids`. Default: `"unisex"` |

---

### DELETE `/api/admin/size-charts?id={id}`

---

## 7. Suppliers

**Base path:** `/api/admin/suppliers`

### GET `/api/admin/suppliers`

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Nike Vietnam Co. Ltd",
      "code": "NIKE-VN",
      "contactName": "Nguyen Van A",
      "email": "supplier@nike.com",
      "phone": "0901234567",
      "address": "12 Nguyen Trai, HCM",
      "status": "active",
      "notes": "Primary Nike distributor"
    }
  ]
}
```

---

### POST `/api/admin/suppliers`

**Create** (omit `id`) or **update** (include `id`).

```json
{
  "name": "Adidas Vietnam",
  "code": "ADI-VN",
  "contactName": "Tran Van B",
  "email": "contact@adidas.vn",
  "phone": "0987654321",
  "address": "45 Le Loi, Da Nang",
  "status": "active",
  "notes": "Secondary Adidas partner"
}
```

| Field    | Required | Type   | Notes                                     |
| -------- | -------- | ------ | ----------------------------------------- |
| `name`   | ✅       | string | Supplier full name                        |
| `code`   | ✅       | string | Unique supplier code                      |
| `status` | ❌       | enum   | `active` \| `inactive`. Default: `active` |

---

### DELETE `/api/admin/suppliers?id={id}`

> ⚠️ Will fail if active Purchase Orders reference this supplier.

---

## 8. Purchase Orders

**Base path:** `/api/admin/purchase-orders`

Manage supplier procurement. **When status changes to `received`, inventory is automatically restocked** at warehouse ID 1 and `inventory_logs` entries are created.

**Status flow:** `draft` → `sent` → `shipping` → `received` | `cancelled`

### GET `/api/admin/purchase-orders`

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "poNumber": "PO_LXK3M_AB2C",
      "supplierId": 2,
      "supplierName": "Nike Vietnam Co. Ltd",
      "status": "draft",
      "totalAmount": "15000000.00",
      "expectedDelivery": "2026-08-01T00:00:00Z",
      "receivedAt": null,
      "notes": "Q3 restocking"
    }
  ]
}
```

---

### POST `/api/admin/purchase-orders`

**Create** (omit `id`):

```json
{
  "supplierId": 2,
  "items": [
    { "productVariantId": 42, "quantity": 50, "unitCost": 1200000 },
    { "productVariantId": 43, "quantity": 30, "unitCost": 1350000 }
  ],
  "expectedDelivery": "2026-08-01T00:00:00Z",
  "notes": "Q3 restocking order"
}
```

**Update status** (include `id`):

```json
{ "id": 1, "status": "received", "notes": "All items complete" }
```

> 🔄 **Auto stock-in:** `status: "received"` triggers automatic inventory increment + inventory_logs for all line items.

---

### DELETE `/api/admin/purchase-orders?id={id}`

Deletes PO and all its line items.

---

## 9. Orders

### GET `/api/admin/orders`

**Query:** `?page=1&limit=20&status=pending`

**Order statuses:** `pending` | `pending_payment_confirmation` | `payment_received` | `confirmed` | `processing` | `shipped` | `delivered` | `cancelled` | `refunded` | `returned`

---

### GET `/api/admin/orders/[id]`

Full order detail: items, address, payment, tracking.

---

### PATCH `/api/admin/orders/[id]`

```json
{ "status": "confirmed", "trackingNumber": "GHN123456789", "carrier": "GHN" }
```

---

### POST `/api/admin/orders/bulk`

```json
{ "action": "status", "value": "cancelled", "ids": [101, 102, 103] }
```

---

### GET `/api/admin/orders/export`

Download orders as CSV file.

---

## 10. Shipments

**Base path:** `/api/admin/shipments`

### POST `/api/admin/shipments`

Create a shipment for an order.

```json
{
  "orderId": 150,
  "warehouseId": 1,
  "trackingCode": "GHN123456789VN",
  "carrier": "GHN",
  "items": [
    { "orderItemId": 301, "quantity": 1 },
    { "orderItemId": 302, "quantity": 2 }
  ]
}
```

**Required:** `orderId`, `items[]`

**Response `201`:**

```json
{ "success": true, "data": { "shipmentId": 45 } }
```

---

## 11. Shipping Carriers

**Base path:** `/api/admin/shipping/carriers`

> 💡 On first call, 4 default carriers are seeded: GHN, GHTK, Viettel Post, GrabExpress.

### GET `/api/admin/shipping/carriers`

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Giao Hàng Nhanh (GHN)",
      "code": "GHN",
      "baseFee": "30000.00",
      "freeShippingThreshold": "1000000.00",
      "estimatedDays": "2-3 ngày",
      "isActive": 1
    }
  ]
}
```

---

### POST `/api/admin/shipping/carriers`

**Create** (omit `id`) or **update** (include `id`).

```json
{
  "name": "J&T Express",
  "code": "JT",
  "baseFee": 25000,
  "freeShippingThreshold": 800000,
  "estimatedDays": "1-3 ngày",
  "isActive": true
}
```

**Required:** `name`, `code`

---

### DELETE `/api/admin/shipping/carriers?id={id}`

---

## 12. Refunds

### GET `/api/admin/refunds`

**Query:** `?page=1&limit=20&status=pending`

### GET `/api/admin/refunds/[id]`

### PATCH `/api/admin/refunds/[id]`

```json
{ "status": "approved"|"rejected", "adminResponse": "Approved after review." }
```

### POST `/api/admin/refunds/bulk`

```json
{ "action": "status", "value": "approved"|"rejected", "ids": [1,2,3] }
```

---

## 13. Users & Customers

### GET `/api/admin/users`

**Query:** `?page=1&limit=20&search=nguyen&isBanned=false`

### GET `/api/admin/users/[id]`

Profile, orders, addresses, notes.

### PATCH `/api/admin/users`

```json
{ "userId": 55, "isBanned": true, "banReason": "Fraudulent activity" }
```

### POST `/api/admin/users/bulk`

```json
{ "action": "ban"|"unban"|"delete", "ids": [1,2,3] }
```

### GET `/api/admin/customers/[userId]/notes`

### POST `/api/admin/customers/[userId]/notes`

```json
{ "note": "Customer requested priority handling." }
```

---

## 14. Loyalty & Membership

**Base path:** `/api/admin/loyalty`

**Tier thresholds (lifetime points):**

| Tier     | Minimum Lifetime Points |
| -------- | ----------------------- |
| Bronze   | 0                       |
| Silver   | 500                     |
| Gold     | 2,000                   |
| Platinum | 5,000                   |

### GET `/api/admin/loyalty`

Latest 100 point transactions across all customers.

```json
{
  "data": [
    {
      "id": 1,
      "userId": 42,
      "customerName": "Nguyen Van A",
      "customerEmail": "a@example.com",
      "orderId": 150,
      "points": 500,
      "type": "earn",
      "description": "Points earned from order TS1786523877"
    }
  ]
}
```

---

### GET `/api/admin/loyalty?mode=users&search={q}`

List customers with point balances and membership tiers.

```json
{
  "data": [
    {
      "id": 42,
      "fullName": "Nguyen Van A",
      "email": "a@example.com",
      "availablePoints": 1250,
      "lifetimePoints": 3400,
      "membershipTier": "gold"
    }
  ]
}
```

---

### POST `/api/admin/loyalty`

Manually adjust a customer's points. **Tier is auto-recalculated.**

```json
{
  "userId": 42,
  "points": 200,
  "type": "bonus",
  "description": "Compensation for delayed order TS1786523877"
}
```

| Field    | Required | Type   | Notes                                                            |
| -------- | -------- | ------ | ---------------------------------------------------------------- |
| `userId` | ✅       | number | Target customer ID                                               |
| `points` | ✅       | number | Positive to add, negative to deduct                              |
| `type`   | ❌       | enum   | `earn`\|`redeem`\|`bonus`\|`adjust`\|`expire`. Default: `adjust` |

**Response `200`:** `{ "data": { "id": 88 }, "message": "Đã cập nhật điểm thưởng và hạng hội viên" }`

---

### DELETE `/api/admin/loyalty?id={id}`

Delete a transaction record. Does **not** auto-reverse balance — issue a compensating transaction instead.

---

## 15. Staff Management

### GET `/api/admin/staff`

### POST `/api/admin/staff`

```json
{
  "username": "staff_01",
  "email": "staff@toanstore.com",
  "password": "secure-pass",
  "fullName": "Nhan Vien A",
  "roleId": 3
}
```

### PATCH `/api/admin/staff/[id]`

### DELETE `/api/admin/staff/[id]`

### POST `/api/admin/staff/bulk`

---

## 16. Roles & Permissions

### GET `/api/admin/roles`

### POST `/api/admin/roles`

```json
{
  "name": "Content Manager",
  "description": "Manage news, FAQs, banners",
  "permissions": ["read:news", "write:news", "read:faqs", "write:faqs"]
}
```

### PUT `/api/admin/roles/[id]`

### DELETE `/api/admin/roles/[id]`

### GET `/api/admin/permissions` — List all 31 available permission strings

---

## 17. Flash Sales

### GET `/api/admin/flash-sales`

### POST `/api/admin/flash-sales`

```json
{
  "name": "Summer Sale 2026",
  "startTime": "2026-08-01T09:00:00Z",
  "endTime": "2026-08-01T23:59:00Z",
  "discountPercent": 30
}
```

### GET `/api/admin/flash-sales/[id]`

### PATCH `/api/admin/flash-sales/[id]`

### POST `/api/admin/flash-sales/[id]/items`

```json
{ "productId": 12, "discountPercent": 25, "stockLimit": 50 }
```

### DELETE `/api/admin/flash-sales/[id]/items?itemId={itemId}`

---

## 18. Vouchers

### GET `/api/admin/vouchers`

### POST `/api/admin/vouchers`

```json
{
  "code": "WELCOME50",
  "discountType": "fixed",
  "discountValue": 50000,
  "minOrderValue": 200000,
  "maxUsage": 1,
  "expiresAt": "2026-12-31T23:59:59Z",
  "recipientUserId": 42
}
```

### PATCH `/api/admin/vouchers/[id]`

### DELETE `/api/admin/vouchers?id={id}`

---

## 19. Promo Codes / Coupons

### GET `/api/admin/promo-codes`

### POST `/api/admin/promo-codes`

```json
{
  "code": "NIKE10",
  "discountType": "percentage",
  "discountValue": 10,
  "minOrderValue": 500000,
  "maxUsageTotal": 100,
  "maxUsagePerUser": 1,
  "validFrom": "2026-07-01T00:00:00Z",
  "validUntil": "2026-07-31T23:59:59Z",
  "isActive": true
}
```

### PATCH `/api/admin/promo-codes/[id]`

### DELETE `/api/admin/promo-codes?id={id}`

### POST `/api/admin/promo-codes/import` — `multipart/form-data`, field: `file` (CSV)

---

## 20. Gift Cards

### GET `/api/admin/gift-cards`

### POST `/api/admin/gift-cards`

```json
{
  "code": "GIFT-XMAS-2026",
  "initialBalance": 500000,
  "expiresAt": "2026-12-31T23:59:59Z",
  "recipientEmail": "customer@email.com"
}
```

### GET `/api/admin/gift-cards/[id]/transactions`

### POST `/api/admin/gift-cards/[id]/lock`

### POST `/api/admin/gift-cards/[id]/unlock`

---

## 21. Marketing — Bulk Discounts

### GET `/api/admin/marketing/bulk-discounts`

### POST `/api/admin/marketing/bulk-discounts`

```json
{
  "name": "Weekend 15% Off",
  "discountPercent": 15,
  "categoryIds": [1, 3],
  "startDate": "2026-08-02T00:00:00Z",
  "endDate": "2026-08-03T23:59:59Z",
  "isActive": true
}
```

### PATCH `/api/admin/marketing/bulk-discounts?id={id}`

### DELETE `/api/admin/marketing/bulk-discounts?id={id}`

---

## 22. Banners

### GET `/api/admin/banners`

### POST `/api/admin/banners`

```json
{
  "title": "Summer Collection",
  "subtitle": "Up to 40% off",
  "imageUrl": "https://...",
  "linkUrl": "/collections/summer",
  "position": "hero",
  "isActive": true,
  "sortOrder": 1
}
```

### DELETE `/api/admin/banners?id={id}`

---

## 23. News & Content

### GET `/api/admin/news` / ### GET `/api/admin/news/[id]`

### POST `/api/admin/news`

```json
{
  "title": "Nike Air Max 270 Release",
  "slug": "...",
  "content": "<p>HTML...</p>",
  "excerpt": "Short description",
  "thumbnail": "https://...",
  "category": "news",
  "tags": ["Nike", "Sneakers"],
  "status": "published"
}
```

### PUT `/api/admin/news/[id]`

### DELETE `/api/admin/news/[id]`

---

## 24. FAQs

### GET `/api/admin/faqs`

### POST `/api/admin/faqs`

```json
{
  "question": "Chính sách đổi trả?",
  "questionEn": "Return policy?",
  "answer": "...",
  "answerEn": "...",
  "categoryId": 2,
  "sortOrder": 1
}
```

### DELETE `/api/admin/faqs?id={id}`

### GET `/api/admin/faqs/categories`

### POST `/api/admin/faqs/import` — JSON file upload

---

## 25. Menus

### GET `/api/admin/menus`

### POST `/api/admin/menus`

```json
{
  "title": "Giày Nam",
  "titleEn": "Men's Shoes",
  "url": "/category/giay-nam",
  "parentId": null,
  "sortOrder": 1,
  "isActive": true
}
```

### PUT `/api/admin/menus?id={id}`

### DELETE `/api/admin/menus?id={id}`

---

## 26. CMS Pages & Page Sections

### GET `/api/admin/pages`

### POST `/api/admin/pages`

```json
{
  "slug": "chinh-sach-doi-tra",
  "title": "Chính sách đổi trả",
  "titleEn": "Return Policy",
  "content": "<h1>...</h1>",
  "metaTitle": "Chính sách | TOAN Store",
  "isActive": true
}
```

### DELETE `/api/admin/pages?id={id}`

### GET `/api/admin/page-sections`

### POST `/api/admin/page-sections`

---

## 27. SEO Metadata

### GET `/api/admin/seo` — `?type=page|product|category`

### POST `/api/admin/seo`

```json
{
  "type": "page",
  "slug": "giay-nike",
  "metaTitle": "Giày Nike | TOAN Store",
  "metaDescription": "Mua giày Nike chính hãng...",
  "ogImage": "https://...",
  "canonicalUrl": "https://toanstore.com/..."
}
```

### DELETE `/api/admin/seo?id={id}`

### PUT `/api/admin/seo/files`

```json
{ "type": "robots"|"sitemap", "content": "User-agent: *\nDisallow: /admin/" }
```

---

## 28. Media Library

### GET `/api/admin/media` — `?page=1&limit=30&type=image`

### POST `/api/admin/media`

`multipart/form-data`, field: `file` (max 10 MB)

**Response `201`:**

```json
{
  "data": {
    "id": 88,
    "url": "https://cdn.toanstore.com/media/2026/07/file.jpg",
    "fileName": "file.jpg",
    "mimeType": "image/jpeg",
    "size": 245678
  }
}
```

### DELETE `/api/admin/media/[id]`

---

## 29. Careers & Job Applications

### GET `/api/admin/careers`

### POST `/api/admin/careers`

```json
{
  "title": "Senior Frontend Engineer",
  "description": "...",
  "department": "Engineering",
  "location": "Hà Nội",
  "type": "full-time",
  "isActive": true
}
```

### PUT `/api/admin/careers?id={id}`

### DELETE `/api/admin/careers?id={id}`

### GET `/api/admin/careers/applicants` — `?status=pending&jobId=3`

### PATCH `/api/admin/careers/applicants?id={id}`

```json
{ "status": "reviewed"|"interviewed"|"accepted"|"rejected", "notes": "..." }
```

---

## 30. Customer Support (Chat)

### GET `/api/admin/support/chats` — `?status=open|closed`

### GET `/api/admin/support/chats/[chatId]`

### POST `/api/admin/support/chats/[chatId]`

```json
{ "message": "Chào bạn, tôi có thể hỗ trợ gì?", "type": "text" }
```

---

## 31. Contact Messages

### GET `/api/admin/contact`

### GET `/api/admin/contact/[id]`

### PATCH `/api/admin/contact/[id]`

```json
{ "adminReply": "Cảm ơn bạn...", "status": "resolved" }
```

---

## 32. Stores

### GET `/api/admin/stores`

### POST `/api/admin/stores`

```json
{
  "name": "TOAN Store Hà Nội",
  "address": "123 Phố Huế, HN",
  "phone": "024 1234 5678",
  "mapUrl": "https://goo.gl/maps/...",
  "isActive": true
}
```

### PATCH `/api/admin/stores/[id]`

---

## 33. Reviews

### GET `/api/admin/reviews/[id]`

### PATCH `/api/admin/reviews/[id]`

```json
{ "status": "approved"|"rejected", "adminNote": "Genuine review" }
```

### DELETE `/api/admin/reviews/[id]`

---

## 34. Settings

### GET `/api/admin/settings`

### POST `/api/admin/settings`

```json
{ "key": "store_phone", "value": "0901234567", "group": "contact" }
```

### GET `/api/admin/settings/keys`

### POST `/api/admin/settings/keys`

### DELETE `/api/admin/settings/keys?id={id}`

### GET `/api/admin/settings/keys/external` — Values masked

### POST `/api/admin/settings/keys/external`

```json
{ "service": "GHN", "keyName": "API_KEY", "keyValue": "your-secret" }
```

### DELETE `/api/admin/settings/keys/external?id={id}`

### GET `/api/admin/settings/emails`

### PATCH `/api/admin/settings/emails?id={id}`

---

## 35. Audit Logs

### GET `/api/admin/audit-logs`

**Query params:**

| Param      | Type     | Description                |
| ---------- | -------- | -------------------------- |
| `page`     | number   | Default: 1                 |
| `limit`    | number   | Default: 30                |
| `search`   | string   | Filter by action or entity |
| `module`   | string   | e.g. `orders`, `products`  |
| `adminId`  | number   | Filter by admin            |
| `dateFrom` | ISO date | Start date                 |
| `dateTo`   | ISO date | End date                   |

**Response `200`:**

```json
{
  "data": [
    {
      "id": 1,
      "action": "UPDATE_ORDER_STATUS",
      "entityType": "orders",
      "entityId": "150",
      "oldValues": { "status": "pending" },
      "newValues": { "status": "confirmed" },
      "ipAddress": "103.12.45.67",
      "createdAt": "2026-07-20T10:30:00Z",
      "adminName": "Toan Admin",
      "adminUsername": "admin"
    }
  ]
}
```

---

## 36. Reports

### GET `/api/admin/reports/financial`

**Query:** `?period=7d|30d|90d|custom&from=2026-07-01&to=2026-07-31`

Returns: revenue, VAT, discounts, shipping costs, net profit, profit margin.

### GET `/api/admin/reports/audit`

Anomaly detection: unusual order volumes, suspicious transactions.

---

## 37. Automation

### POST `/api/admin/automation/run-tasks`

```json
{
  "taskName": "cleanup_expired_reservations" | "sync_recommendations" | "aggregate_metrics" | "expire_points"
}
```

---

## 38. AI Endpoints

All require admin session and consume Gemini API quota.

| Endpoint                                  | Description                             |
| ----------------------------------------- | --------------------------------------- |
| `POST /api/admin/ai/generate-description` | Product description from name + specs   |
| `POST /api/admin/ai/summarize-reviews`    | Review summary with sentiment           |
| `POST /api/admin/ai/assess-order-risk`    | Fraud risk score for an order           |
| `POST /api/admin/ai/customer-analysis`    | Customer LTV and behavior               |
| `POST /api/admin/ai/dynamic-pricing`      | Suggested price from demand/competition |
| `POST /api/admin/ai/inventory-forecast`   | 30-day restock prediction               |
| `POST /api/admin/ai/generate-newsletter`  | Email newsletter content                |
| `POST /api/admin/ai/suggest-reply`        | Reply suggestion for support chat       |

---

## 39. Telegram Bot Management ⭐

Tất cả endpoints yêu cầu phiên đăng nhập Admin. Yêu cầu quyền `write:settings` hoặc `super_admin` cho các thao tác ghi. Mọi thao tác đều được ghi nhận vào `admin_audit_logs`.

### GET `/api/admin/telegram/settings`

Lấy cấu hình hiện tại của bot Telegram (token đã che mặt nạ `***`, webhook url, quick buttons, authorized chat IDs, notify settings).

**Response (200):**

```json
{
  "success": true,
  "data": {
    "botToken": "7123456789:AAH***masked***",
    "botUsername": "toanstore_bot",
    "webhookUrl": "https://toanstore.com/api/webhooks/telegram",
    "authorizedChatIds": ["123456789", "987654321"],
    "quickButtons": [
      { "id": "1", "label": "📦 Tra cứu đơn", "command": "/donhang", "enabled": true }
    ],
    "notifyOnNewOrder": true,
    "notifyOnLowStock": true,
    "notifyOnRefund": true
  }
}
```

### PUT `/api/admin/telegram/settings`

Cập nhật cấu hình Telegram Bot. Hệ thống tự động phân tách và dispatch hành động audit log chi tiết:

- `TELEGRAM_UPDATE_BOT_TOKEN`
- `TELEGRAM_UPDATE_WEBHOOK`
- `TELEGRAM_UPDATE_AUTHORIZED_CHATS`
- `TELEGRAM_UPDATE_QUICK_BUTTONS`
- `TELEGRAM_UPDATE_SETTINGS`

**Permission**: `write:settings`

**Body:**

```json
{
  "botToken": "7123456789:AAH...",
  "botUsername": "toanstore_bot",
  "webhookUrl": "https://toanstore.com/api/webhooks/telegram",
  "authorizedChatIds": ["123456789"],
  "quickButtons": [...],
  "notifyOnNewOrder": true,
  "notifyOnLowStock": true
}
```

### POST `/api/admin/telegram/test`

Kiểm tra kết nối và gửi tin nhắn chẩn đoán.

**Permission**: `write:settings`

**Body:**

```json
{
  "action": "ping" | "send" | "webhook" | "getme",
  "chatId": "123456789",
  "message": "Test notification from TOAN Store Admin"
}
```

Audit Action: `TELEGRAM_TEST_PING` | `TELEGRAM_TEST_SEND` | `TELEGRAM_TEST_WEBHOOK` | `TELEGRAM_TEST_GETME`.

### GET `/api/admin/telegram/logs`

Lấy danh sách nhật ký kiểm toán dành riêng cho hệ thống Telegram. Hỗ trợ tìm kiếm, lọc theo action code, phân trang server-side, và tự động giải mã PII (email/tên admin).

**Query parameters:**

- `page` (default: 1)
- `limit` (default: 10, max: 100)
- `search`: Chuỗi tìm kiếm theo admin name, action, IP, hoặc chi tiết
- `action`: Lọc mã hành động (ví dụ: `TELEGRAM_UPDATE_SETTINGS`, `TELEGRAM_COMMAND_UNAUTHORIZED`)

**Response (200):**

```json
{
  "success": true,
  "data": [
    {
      "id": 105,
      "action": "TELEGRAM_CREATE_COMMAND",
      "entityType": "telegram_bot_command",
      "entityId": "/setting",
      "oldValues": null,
      "newValues": { "command": "/setting", "actionType": "builtin" },
      "ipAddress": "127.0.0.1",
      "userAgent": "Mozilla/5.0...",
      "createdAt": "2026-09-07T12:00:00.000Z",
      "adminName": "Thanh Toan",
      "adminEmail": "admin@toanstore.com"
    }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 45, "totalPages": 5 }
}
```

### GET `/api/admin/telegram/commands`

Lấy danh sách toàn bộ lệnh động của bot kèm thông tin cấu hình RBAC, danh sách `roles` và `permissions` từ database.

**Response (200):**

```json
{
  "success": true,
  "data": {
    "commands": [
      {
        "id": "cmd_1",
        "command": "/baocao",
        "title": "Báo cáo tổng hợp",
        "description": "Báo cáo doanh thu & đơn hàng nhanh",
        "actionType": "builtin",
        "allowedRoles": ["super_admin", "admin", "manager"],
        "requiredPermissions": ["read:settings"],
        "isEnabled": true,
        "isMenuVisible": true,
        "displayOrder": 1
      }
    ],
    "roles": [
      { "id": 1, "name": "super_admin", "displayName": "Super Admin" },
      { "id": 2, "name": "admin", "displayName": "Admin" },
      { "id": 3, "name": "manager", "displayName": "Quản lý" },
      { "id": 4, "name": "staff", "displayName": "Nhân viên" }
    ],
    "permissions": [
      { "id": 1, "code": "read:settings", "name": "Xem cài đặt" },
      { "id": 2, "code": "write:orders", "name": "Sửa đơn hàng" }
    ]
  }
}
```

### POST `/api/admin/telegram/commands`

Tạo lệnh bot mới hoặc cấu hình endpoint API gọi tự động.

**Permission**: `write:settings`
**Audit Action**: `TELEGRAM_CREATE_COMMAND`

**Body:**

```json
{
  "command": "/setting",
  "title": "Cài đặt hệ thống",
  "description": "Xem trạng thái bảo trì & cấu hình",
  "actionType": "api",
  "apiEndpoint": "/api/admin/settings",
  "apiMethod": "GET",
  "responseTemplate": "Cấu hình hiện tại:\n{data}",
  "allowedRoles": ["super_admin", "admin"],
  "requiredPermissions": ["write:settings"],
  "isEnabled": true,
  "isMenuVisible": true
}
```

### PUT `/api/admin/telegram/commands`

Cập nhật thông tin lệnh bot hoặc thay đổi phân quyền RBAC.

**Permission**: `write:settings`
**Audit Action**: `TELEGRAM_UPDATE_COMMAND`

**Body:** Tham số tương tự POST + `id`.

### DELETE `/api/admin/telegram/commands`

Xóa lệnh bot khỏi hệ thống.

**Permission**: `delete:settings` hoặc `write:settings`
**Audit Action**: `TELEGRAM_DELETE_COMMAND`

**Query parameter**: `?id=cmd_1` hoặc Body `{ "id": "cmd_1" }`

### POST `/api/admin/telegram/commands/sync`

Đồng bộ toàn bộ danh sách lệnh có `isMenuVisible: true` và `isEnabled: true` trực tiếp lên API `setMyCommands` của Telegram Bot (tối đa 100 lệnh).

**Permission**: `write:settings`
**Audit Action**: `TELEGRAM_SYNC_COMMANDS`

---

## 40. Product Combos & Bundles ⭐

Quản lý các gói combo sản phẩm bán kèm với chiết khấu.

### GET `/api/admin/combos`

- **Permission**: `read:combos`
- **Query**: `page`, `limit`, `search`, `is_active`
- **Response**: Danh sách combo kèm tổng số lượng, trạng thái, danh sách sản phẩm trong combo.

### POST `/api/admin/combos`

- **Permission**: `write:combos`
- **Audit Action**: `CREATE_COMBO`
- **Body**: `{ "name": "Combo Sneaker + Socks", "description": "...", "discountType": "percentage" | "fixed", "discountValue": 15, "productIds": [1, 5], "isActive": 1 }`

### GET `/api/admin/combos/:id`

- **Permission**: `read:combos`

### PUT `/api/admin/combos/:id`

- **Permission**: `write:combos`
- **Audit Action**: `UPDATE_COMBO`

### DELETE `/api/admin/combos/:id`

- **Permission**: `delete:combos`
- **Audit Action**: `DELETE_COMBO` (Soft-delete)

---

## 41. Returns & Exchanges (RMA) ⭐

Trung tâm tiếp nhận và xử lý yêu cầu đổi size, trả hàng và hoàn tiền từ khách hàng.

### GET `/api/admin/returns-exchanges`

- **Permission**: `read:returns_exchanges`
- **Query**: `page`, `limit`, `status` (`pending`, `approved`, `rejected`, `completed`), `type` (`return`, `exchange`), `search`
- **Response**: Danh sách đơn RMA, thông tin khách hàng, đơn hàng gốc, mã RMA.

### GET `/api/admin/returns-exchanges/:id`

- **Permission**: `read:returns_exchanges`
- **Response**: Chi tiết yêu cầu, danh sách sản phẩm cần đổi/trả, lý do, bằng chứng ảnh chụp, ghi chú nội bộ.

### PATCH `/api/admin/returns-exchanges/:id`

- **Permission**: `write:returns_exchanges`
- **Audit Action**: `UPDATE_RETURN_EXCHANGE_STATUS`
- **Body**: `{ "status": "approved" | "rejected" | "completed", "adminNote": "...", "refundAmount": 500000 }`

---

## 42. Recycle Bin & Trash Studio ⭐

Thùng rác quản trị viên hỗ trợ xem, khôi phục hoặc xóa vĩnh viễn trên toàn bộ 20 thực thể kinh doanh cốt lõi (Products, Categories, Users, Vouchers, Flash Sales, Combos, Suppliers, PO, v.v.).

### GET `/api/admin/trash`

- **Permission**: `read:settings`
- **Query**: `entity` (tên bảng), `page`, `limit`, `search`
- **Response**: Danh sách bản ghi đã bị xóa mềm (`deleted_at IS NOT NULL`).

### POST `/api/admin/trash/restore`

- **Permission**: `write:settings`
- **Audit Action**: `RESTORE_TRASH_ITEM`
- **Body**: `{ "entity": "products", "id": 123 }`

### DELETE `/api/admin/trash/purge`

- **Permission**: `delete:settings` (Super Admin)
- **Audit Action**: `PURGE_TRASH_ITEM`
- **Body**: `{ "entity": "products", "id": 123 }` (Hard delete vĩnh viễn)

### POST `/api/admin/trash/bulk`

- **Permission**: `write:settings` / `delete:settings`
- **Body**: `{ "action": "restore" | "purge", "entity": "products", "ids": [1, 2, 3] }`

---

## 43. Database Backup & Retention ⭐

Sao lưu cơ sở dữ liệu MySQL và JSON snapshot theo yêu cầu hoặc tự động hàng ngày.

### GET `/api/admin/backup`

- **Permission**: `read:settings`
- **Response**: Danh sách file sao lưu hiện có trong thư mục backups, dung lượng, ngày tạo.

### POST `/api/admin/backup`

- **Permission**: `write:settings`
- **Audit Action**: `CREATE_DATABASE_BACKUP`
- **Response**: Kích hoạt sao lưu tức thì (`.sql` / `.json`).

### GET `/api/admin/backup/download`

- **Permission**: `read:settings`
- **Query**: `?filename=backup_2026-09-07.sql`
- **Response**: Tải trực tiếp file sao lưu với Content-Disposition attachment.

### GET `/api/cron/backup`

- **Cron**: Chạy tự động 00:00 hàng ngày (bảo vệ bởi `CRON_SECRET`).
- **Policy**: Tự động dọn dẹp các bản sao lưu cũ hơn 30 ngày.

---

## 44. AI Knowledge Base Studio ⭐

Quản lý cơ sở tri thức nghiệp vụ cho AI Chatbot (Retrieval-Augmented Generation - RAG).

### GET `/api/admin/ai/knowledge-base`

- **Permission**: `read:settings`
- **Query**: `page`, `limit`, `category`, `search`
- **Response**: Danh sách bài viết kiến thức (tiêu đề, nội dung Markdown, từ khóa, mức ưu tiên).

### POST `/api/admin/ai/knowledge-base`

- **Permission**: `write:settings`
- **Audit Action**: `CREATE_AI_KNOWLEDGE`
- **Body**: `{ "title": "Chính sách đổi trả 30 ngày", "content": "...", "category": "policy", "keywords": ["đổi trả", "bảo hành"] }`

### PUT `/api/admin/ai/knowledge-base/:id`

- **Permission**: `write:settings`
- **Audit Action**: `UPDATE_AI_KNOWLEDGE`

### DELETE `/api/admin/ai/knowledge-base/:id`

- **Permission**: `delete:settings`
- **Audit Action**: `DELETE_AI_KNOWLEDGE`

---

## 45. Data Models

### SizeChart

```typescript
interface SizeChart {
  id: number;
  brand: string; // "Nike", "Adidas"
  category: string; // "shoes", "apparel"
  gender: 'men' | 'women' | 'unisex' | 'kids';
  chartData: {
    headers: string[]; // ["EU","US","UK","CM"]
    rows: string[][]; // [["40","7","6","25.0"]]
  };
  createdAt: string; // ISO 8601
  updatedAt: string;
}
```

### Supplier

```typescript
interface Supplier {
  id: number;
  name: string;
  code: string; // Unique code
  contactName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  status: 'active' | 'inactive';
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}
```

### PurchaseOrder

```typescript
interface PurchaseOrder {
  id: number;
  poNumber: string; // "PO_LXK3M_AB2C"
  supplierId: number;
  supplierName: string;
  status: 'draft' | 'sent' | 'shipping' | 'received' | 'cancelled';
  totalAmount: string; // Decimal string, VND
  expectedDelivery: string | null; // ISO 8601
  receivedAt: string | null; // Auto-set when status→received
  notes: string | null;
  createdAt: string;
}

interface PurchaseOrderItem {
  productVariantId: number;
  quantity: number;
  unitCost: number; // VND
}
```

### ShippingCarrier

```typescript
interface ShippingCarrier {
  id: number;
  name: string;
  code: string; // "GHN", "GHTK"
  baseFee: string; // Decimal VND, e.g. "30000.00"
  freeShippingThreshold: string | null; // Decimal VND
  estimatedDays: string; // "2-3 ngày"
  isActive: 0 | 1;
  createdAt: string;
  updatedAt: string;
}
```

### PointTransaction

```typescript
interface PointTransaction {
  id: number;
  userId: number;
  customerName: string;
  customerEmail: string;
  orderId: number | null;
  points: number; // Positive=add, Negative=deduct
  type: 'earn' | 'redeem' | 'bonus' | 'adjust' | 'expire';
  description: string | null;
  createdAt: string;
}
```

### AuditLog

```typescript
interface AuditLog {
  id: number;
  action: string; // e.g. "UPDATE_ORDER_STATUS"
  entityType: string; // e.g. "orders"
  entityId: string | null;
  oldValues: Record<string, any> | null;
  newValues: Record<string, any> | null;
  ipAddress: string;
  userAgent: string | null;
  createdAt: string;
  adminName: string;
  adminUsername: string;
}
```

### TelegramCommand

```typescript
interface TelegramCommand {
  id: string; // e.g. "cmd_baocao"
  command: string; // "/baocao"
  title: string; // "Báo cáo tổng hợp"
  description: string; // "Báo cáo doanh thu & đơn hàng nhanh"
  actionType: 'builtin' | 'api' | 'text';
  apiEndpoint?: string; // "/api/admin/reports/financial"
  apiMethod?: 'GET' | 'POST' | 'PUT';
  responseTemplate?: string;
  allowedRoles: string[]; // ["super_admin", "admin"] or ["*"] for public
  requiredPermissions: string[]; // ["read:settings"]
  isEnabled: boolean;
  isMenuVisible: boolean;
  displayOrder: number;
  createdAt?: string;
  updatedAt?: string;
}
```

### TelegramBotConfig

```typescript
interface TelegramBotConfig {
  botToken: string;
  botUsername?: string;
  webhookUrl?: string;
  authorizedChatIds: string[];
  quickButtons: Array<{
    id: string;
    label: string;
    command: string;
    enabled: boolean;
  }>;
  notifyOnNewOrder?: boolean;
  notifyOnLowStock?: boolean;
  notifyOnRefund?: boolean;
}
```

---

## Changelog

| Version | Date       | Changes                                                                                                                                            |
| ------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2.26.0  | 2026-09-07 | ⭐ Added Telegram Bot Management APIs (Settings, Test Diagnostics, Logs with PII Decrypt, Dynamic Commands CRUD & Telegram Sync, 5-tier RBAC)      |
| 2.24.0  | 2026-07-20 | ⭐ Added: Size Charts, Suppliers, Purchase Orders, Loyalty, Shipping Carriers, Shipments APIs. Standardized all action strings to UPPER_SNAKE_CASE |
| 2.13.0  | 2026-05-10 | Flash Sale items management, Bulk operations for all modules                                                                                       |
| 2.0.0   | 2026-01-01 | Initial release                                                                                                                                    |

---

_© 2026 TOAN Store — For authorized third-party integrators and internal development use only._
