# Database Schema

TOAN Store sử dụng **MySQL 8.0**

- **Schema source:** `src/lib/db/schema.ts`, `src/lib/db/init.ts` và các migration được gọi bởi ứng dụng.
- Số bảng, trigger, migration đã áp dụng và coverage của `deleted_at` cần được kiểm tra trực tiếp trên database đích; database không khả dụng trong audit ngày 17/11/2026.
- Tài liệu này là bản tham khảo, không xác nhận trạng thái production hoặc trạng thái của volume hiện có.

---

## Entity Relationship Overview

```mermaid
erDiagram
    users ||--o{ orders : "places"
    users ||--o{ user_addresses : "has"
    users ||--o{ cart_items : "owns"
    users ||--o{ product_reviews : "writes"
    users ||--o{ wishlists : "saves"
    users ||--o{ user_consents : "agrees"
    users ||--o{ data_requests : "requests"
    orders ||--o{ order_items : "contains"
    orders ||--o{ transactions : "pays"
    orders ||--o{ shipments : "ships"
    orders ||--o{ refund_requests : "refunds"
    products ||--o{ product_variants : "has"
    products ||--o{ product_images : "displays"
    products ||--o{ product_colors : "colors"
    products ||--o{ order_items : "sold in"
    products ||--o{ product_reviews : "reviewed"
    categories ||--o{ products : "contains"
    flash_sales ||--o{ flash_sale_items : "includes"
    admin_users ||--o{ admin_activity_logs : "logs"
    warehouses ||--o{ inventory_logs : "tracks"
```

---

## Core Tables

### `users`

| Column                | Type                                      | Description                                                   |
| --------------------- | ----------------------------------------- | ------------------------------------------------------------- |
| id                    | BIGINT PK                                 | Auto-increment                                                |
| email                 | VARCHAR(255) UNIQUE                       | Encrypted (AES-256-GCM)                                       |
| password              | VARCHAR(255) NULL                         | Bcrypt hash (NULL for OAuth)                                  |
| first_name            | VARCHAR(100)                              | —                                                             |
| last_name             | VARCHAR(100)                              | —                                                             |
| phone                 | VARCHAR(50)                               | Encrypted                                                     |
| date_of_birth         | DATE                                      | —                                                             |
| gender                | ENUM('male','female','other')             | —                                                             |
| google_id             | VARCHAR(255) UNIQUE NULL                  | OAuth Google                                                  |
| facebook_id           | VARCHAR(255) UNIQUE NULL                  | OAuth Facebook                                                |
| avatar_url            | VARCHAR(1000) NULL                        | —                                                             |
| available_points      | INT DEFAULT 0                             | Điểm hiện có. Ràng buộc `available_points <= lifetime_points` |
| lifetime_points       | INT DEFAULT 0                             | Tổng điểm tích lũy trọn đời                                   |
| membership_tier       | ENUM('bronze','silver','gold','platinum') | Auto-calculated                                               |
| is_active             | TINYINT(1) DEFAULT 1                      | —                                                             |
| is_verified           | TINYINT(1) DEFAULT 0                      | Email verified                                                |
| is_banned             | TINYINT(1) DEFAULT 0                      | Ban status                                                    |
| failed_login_attempts | INT DEFAULT 0                             | Anti-brute-force                                              |
| locked_until          | TIMESTAMP NULL                            | Account lockout                                               |
| token_version         | INT DEFAULT 1                             | Remote logout logic                                           |
| two_factor_enabled    | TINYINT(1) DEFAULT 0                      | 2FA Status (Standard: 0)                                      |
| created_at            | TIMESTAMP                                 | —                                                             |
| updated_at            | TIMESTAMP                                 | —                                                             |
| deleted_at            | TIMESTAMP NULL                            | Soft delete                                                   |

### `user_addresses`

| Column            | Type                 | Description            |
| ----------------- | -------------------- | ---------------------- |
| id                | BIGINT PK            | —                      |
| user_id           | BIGINT FK→users      | —                      |
| receiver_name     | VARCHAR(200)         | —                      |
| phone             | VARCHAR(50)          | Legacy (Masked \*\*\*) |
| phone_encrypted   | TEXT                 | AES-256-GCM Encrypted  |
| address_line      | TEXT                 | Legacy (Masked \*\*\*) |
| address_encrypted | TEXT                 | AES-256-GCM Encrypted  |
| city              | VARCHAR(100)         | —                      |
| is_default        | TINYINT(1) DEFAULT 0 | —                      |
| is_encrypted      | TINYINT(1) DEFAULT 1 | Has been migrated      |

### `admin_users`

| Column       | Type                 | Description                                 |
| ------------ | -------------------- | ------------------------------------------- |
| id           | BIGINT PK            | —                                           |
| email        | VARCHAR(255) UNIQUE  | —                                           |
| password     | VARCHAR(255)         | Bcrypt                                      |
| full_name    | VARCHAR(200)         | —                                           |
| bio          | TEXT NULL            | Tiểu sử tác giả (Author Profile)            |
| avatar_url   | VARCHAR(1000) NULL   | Ảnh đại diện tác giả                        |
| social_links | JSON NULL            | Liên kết mạng xã hội (Facebook, Twitter...) |
| role_id      | INT FK→roles         | Relational RBAC Role ID                     |
| is_active    | TINYINT(1) DEFAULT 1 | —                                           |
| last_login   | TIMESTAMP NULL       | —                                           |
| created_at   | TIMESTAMP            | —                                           |
| updated_at   | TIMESTAMP            | —                                           |
| deleted_at   | TIMESTAMP NULL       | Soft delete — giữ audit trail khi xóa admin |

---

## Product Tables

### `products`

| Column            | Type                                | Description                 |
| ----------------- | ----------------------------------- | --------------------------- |
| id                | BIGINT PK                           | —                           |
| name              | VARCHAR(500)                        | —                           |
| slug              | VARCHAR(600) UNIQUE                 | URL-friendly                |
| description       | TEXT                                | —                           |
| price_cache       | DECIMAL(12,2)                       | Base/Sale price             |
| msrp_price        | DECIMAL(12,2) NOT NULL              | Official retail price       |
| cost_price        | DECIMAL(12,2)                       | Internal cost price         |
| is_new_arrival    | TINYINT(1)                          | Badge "New Arrival"         |
| category_id       | BIGINT FK→categories                | —                           |
| gender            | ENUM('men','women','kids','unisex') | —                           |
| is_active         | TINYINT(1) DEFAULT 1                | —                           |
| stock_quantity    | INT DEFAULT 0                       | Total stock                 |
| reserved_quantity | INT DEFAULT 0                       | Reserved for pending orders |
| sold_count        | INT DEFAULT 0                       | —                           |
| views             | INT DEFAULT 0                       | Tổng lượt xem sản phẩm      |
| brand_id          | BIGINT FK→brands                    | Thương hiệu sản phẩm        |
| collection_id     | BIGINT FK→collections               | Bộ sưu tập sản phẩm         |
| sport_id          | BIGINT FK→sports                    | Phân loại theo môn thể thao |
| created_at        | TIMESTAMP                           | —                           |

### `product_variants`

| Column     | Type                     | Description                              |
| ---------- | ------------------------ | ---------------------------------------- |
| id         | BIGINT PK                | —                                        |
| product_id | BIGINT FK→products       | —                                        |
| size       | VARCHAR(20)              | e.g., "42", "M"                          |
| color_id   | BIGINT FK→product_colors | —                                        |
| sku        | VARCHAR(100) UNIQUE      | —                                        |
| price      | DECIMAL(12,2)            | Giá riêng cho biến thể (Source of Truth) |
| weight     | DECIMAL(10,3)            | Trọng lượng (kg)                         |

> [!NOTE]
> Các cột `stock_quantity` và `reserved_quantity` đã được loại bỏ hoàn toàn. Dữ liệu tồn kho hiện được quản lý tập trung tại bảng `inventory`.

---

## Order Tables

### `orders`

| Column               | Type                    | Description                               |
| -------------------- | ----------------------- | ----------------------------------------- |
| id                   | BIGINT PK               | —                                         |
| order_number         | VARCHAR(50) UNIQUE      | e.g., "TS-20260213-XXXXX"                 |
| user_id              | BIGINT FK→users         | —                                         |
| email                | VARCHAR(255)            | Legacy (Masked \*\*\*)                    |
| email_encrypted      | TEXT                    | AES-256-GCM Encrypted                     |
| phone                | VARCHAR(50)             | Legacy (Masked \*\*\*)                    |
| phone_encrypted      | TEXT                    | AES-256-GCM Encrypted                     |
| is_encrypted         | TINYINT(1) DEFAULT 1    | Has been migrated                         |
| status               | VARCHAR(50)             | State Machine status                      |
| total                | DECIMAL(12,2)           | Final amount paid                         |
| subtotal             | DECIMAL(12,2)           | Before discounts                          |
| discount             | DECIMAL(12,2) DEFAULT 0 | General/Membership discount               |
| shipping_fee         | DECIMAL(12,2) DEFAULT 0 | —                                         |
| tax                  | DECIMAL(12,2) DEFAULT 0 | VAT Tax amount (10%)                      |
| voucher_code         | VARCHAR(50) NULL        | Applied voucher                           |
| voucher_discount     | DECIMAL(12,2) DEFAULT 0 | —                                         |
| giftcard_number      | VARCHAR(100) NULL       | Legacy (Replaced by `giftcard_id`)        |
| giftcard_id          | BIGINT FK→gift_cards    | Link tới thẻ quà tặng đã dùng             |
| giftcard_discount    | DECIMAL(12,2) DEFAULT 0 | —                                         |
| tracking_number      | VARCHAR(100) NULL       | Shipping tracking                         |
| carrier              | VARCHAR(100) NULL       | Shipping carrier                          |
| notes                | TEXT NULL               | Customer notes                            |
| payment_confirmed_at | TIMESTAMP NULL          | —                                         |
| shipped_at           | TIMESTAMP NULL          | —                                         |
| delivered_at         | TIMESTAMP NULL          | —                                         |
| cancelled_at         | TIMESTAMP NULL          | Thời điểm đơn bị hủy (status → cancelled) |
| created_at           | TIMESTAMP               | —                                         |

---

## 📊 Analytics & Reporting

### `daily_metrics`

Thống kê hiệu năng và kinh doanh hàng ngày.

### `system_logs`

Lưu vết lỗi hệ thống tập trung.

---

## Loyalty Tables

### `point_transactions`

| Column        | Type            | Description                                |
| ------------- | --------------- | ------------------------------------------ |
| id            | BIGINT PK       | —                                          |
| user_id       | BIGINT FK→users | —                                          |
| points        | INT             | Số điểm giao dịch (Dương: Earn, Âm: Spend) |
| type          | ENUM            | `earn`, `redeem`, `expire`, `refund`       |
| source        | VARCHAR(50)     | Nguồn (order, gift_card, admin, v.v.)      |
| source_id     | VARCHAR(100)    | ID của resource liên quan (ví dụ order #)  |
| balance_after | INT             | Số dư khả dụng sau giao dịch               |
| expires_at    | TIMESTAMP NULL  | Thời điểm điểm này sẽ hết hạn              |
| created_at    | TIMESTAMP       | —                                          |

---

## RBAC Tables (Auth)

### `roles` / `permissions` / `role_permissions`

Hệ thống Role-Based Access Control cho Admin.

---

## Indexes

Các index quan trọng:

- `users.email` — Unique index cho đăng nhập
- `products.slug` — Unique index cho URL
- `products.(name, sku, description)` — **FULLTEXT INDEX** cho tìm kiếm sản phẩm tốc độ cao
- `products.(category_id, is_active)` — Composite index tối ưu bộ lọc sản phẩm trang Shop
- `orders.order_number` — Unique index cho tra cứu
- `orders.(user_id, created_at DESC)` — Composite index cho trang Lịch sử đơn hàng
- `inventory.(product_variant_id, warehouse_id)` — UNIQUE constraint (Thay thế index trùng lặp đã bị xóa ở Phase 8)
- `search_analytics.(query, created_at)` — Index tối ưu báo cáo từ khóa tìm kiếm
- `admin_users.deleted_at` — Index cho filter soft-deleted admins

> [!NOTE]
> **Phase 8 — Index Optimization**: Index `idx_variant_warehouse` trên bảng `inventory` đã bị xóa vì trùng lặp hoàn toàn với `UNIQUE KEY unq_variant_warehouse`.

---

## Additional Tables

### `product_embeddings`

Lưu trữ AI vector embedding (JSON format). Xem khuyến nghị nâng cấp tại ghi chú bên dưới.

> [!WARNING]
> **AI Embedding Vector Strategy**: Hiện tại dùng `JSON` array. Khuyến nghị nâng cấp lên **MySQL 9+ VECTOR type** hoặc **Meilisearch Vector Search** để tối ưu hiệu năng tìm kiếm tương đồng (similarity search) khi catalog sản phẩm mở rộng.

### `security_logs`

Ghi nhận các sự kiện bảo mật (failed logins, rate limit hits).

> [!NOTE]
> **Rate Limiting**: Bảng `rate_limit_attempts` đã bị xóa khỏi schema. Toàn bộ rate limiting hiện chạy trên **Redis sliding window**.

---

## Footwear & ERP Extensions

### `size_charts`

| Column     | Type                                | Description                                                          |
| ---------- | ----------------------------------- | -------------------------------------------------------------------- |
| id         | INT PK                              | Auto-increment                                                       |
| brand      | VARCHAR(100)                        | Thương hiệu giày (ví dụ: Nike, Jordan)                               |
| category   | VARCHAR(100)                        | Phân loại (mặc định: shoes)                                          |
| gender     | ENUM('men','women','unisex','kids') | Giới tính/Nhóm đối tượng áp dụng                                     |
| chart_data | JSON                                | Ma trận quy đổi size (ví dụ: [{eu:'40', us:'7', uk:'6.5', cm:'25'}]) |
| created_at | TIMESTAMP                           | —                                                                    |
| updated_at | TIMESTAMP                           | —                                                                    |

### `suppliers`

| Column       | Type                      | Description                           |
| ------------ | ------------------------- | ------------------------------------- |
| id           | INT PK                    | Auto-increment                        |
| name         | VARCHAR(255)              | Tên nhà cung cấp                      |
| code         | VARCHAR(50) UNIQUE        | Mã nhà cung cấp                       |
| contact_name | VARCHAR(255) NULL         | Người đại diện liên hệ                |
| email        | VARCHAR(255) NULL         | Email liên hệ                         |
| phone        | VARCHAR(50) NULL          | Số điện thoại                         |
| address      | TEXT NULL                 | Địa chỉ văn phòng/kho                 |
| status       | ENUM('active','inactive') | Trạng thái hợp tác (active, inactive) |
| notes        | TEXT NULL                 | Ghi chú bổ sung                       |
| created_at   | TIMESTAMP                 | —                                     |
| updated_at   | TIMESTAMP                 | —                                     |

### `purchase_orders`

| Column              | Type                                                   | Description                                            |
| ------------------- | ------------------------------------------------------ | ------------------------------------------------------ |
| id                  | INT PK                                                 | Auto-increment                                         |
| po_number           | VARCHAR(100) UNIQUE                                    | Mã đơn nhập hàng (PO #)                                |
| supplier_id         | BIGINT FK→suppliers                                    | ID nhà cung cấp                                        |
| status              | ENUM('draft','sent','shipping','received','cancelled') | Trạng thái đơn nhập (nhập kho khi status = 'received') |
| total_amount        | DECIMAL(15,2)                                          | Tổng tiền nhập hàng                                    |
| expected_delivery   | TIMESTAMP NULL                                         | Ngày dự kiến nhận hàng                                 |
| received_at         | TIMESTAMP NULL                                         | Ngày thực tế nhận hàng                                 |
| notes               | TEXT NULL                                              | Ghi chú                                                |
| created_by_admin_id | BIGINT FK→admin_users                                  | ID quản trị viên tạo đơn                               |
| created_at          | TIMESTAMP                                              | —                                                      |
| updated_at          | TIMESTAMP                                              | —                                                      |

### `purchase_order_items`

| Column             | Type                       | Description                             |
| ------------------ | -------------------------- | --------------------------------------- |
| id                 | INT PK                     | Auto-increment                          |
| purchase_order_id  | BIGINT FK→purchase_orders  | ID đơn nhập hàng                        |
| product_variant_id | BIGINT FK→product_variants | ID biến thể sản phẩm nhập               |
| quantity           | INT                        | Số lượng đặt nhập                       |
| unit_cost          | DECIMAL(12,2)              | Giá vốn nhập của một đơn vị             |
| received_quantity  | INT                        | Số lượng thực tế nhận được khi nhập kho |

### `shipping_carriers`

| Column                  | Type               | Description                                   |
| ----------------------- | ------------------ | --------------------------------------------- |
| id                      | INT PK             | Auto-increment                                |
| name                    | VARCHAR(100)       | Tên đơn vị vận chuyển                         |
| code                    | VARCHAR(50) UNIQUE | Mã đơn vị (ví dụ: GHN, GHTK)                  |
| base_fee                | DECIMAL(12,2)      | Phí vận chuyển cơ bản                         |
| free_shipping_threshold | DECIMAL(12,2) NULL | Ngưỡng giá trị đơn hàng được miễn phí ship    |
| estimated_days          | VARCHAR(50)        | Thời gian giao hàng dự kiến (ví dụ: 2-4 ngày) |
| is_active               | TINYINT(1)         | Trạng thái hoạt động (1: Active, 0: Inactive) |
| created_at              | TIMESTAMP          | —                                             |
| updated_at              | TIMESTAMP          | —                                             |

### `combos`

| Column         | Type                       | Description                |
| -------------- | -------------------------- | -------------------------- |
| id             | INT PK                     | Auto-increment             |
| name           | VARCHAR(255)               | Tên combo ưu đãi           |
| slug           | VARCHAR(255) UNIQUE        | Slug đường dẫn             |
| description    | TEXT NULL                  | Mô tả combo                |
| discount_type  | ENUM('percentage','fixed') | Loại giảm giá              |
| discount_value | DECIMAL(10,2)              | Giá trị giảm (%, hoặc VNĐ) |
| is_active      | TINYINT(1) DEFAULT 1       | Trạng thái hoạt động       |
| created_at     | TIMESTAMP                  | —                          |
| updated_at     | TIMESTAMP                  | —                          |
| deleted_at     | TIMESTAMP NULL             | Soft Delete                |

### `combo_items`

| Column     | Type               | Description             |
| ---------- | ------------------ | ----------------------- |
| id         | INT PK             | Auto-increment          |
| combo_id   | INT FK→combos      | ID combo                |
| product_id | BIGINT FK→products | ID sản phẩm thuộc combo |

### `return_exchange_requests`

| Column        | Type                                              | Description                                           |
| ------------- | ------------------------------------------------- | ----------------------------------------------------- |
| id            | INT PK                                            | Auto-increment                                        |
| request_code  | VARCHAR(100) UNIQUE                               | Mã yêu cầu RMA (ví dụ: RMA_20260907_AB12)             |
| order_id      | BIGINT FK→orders                                  | ID đơn hàng yêu cầu đổi/trả                           |
| user_id       | BIGINT FK→users                                   | ID khách hàng                                         |
| type          | ENUM('return','exchange')                         | Loại yêu cầu (trả hàng hoàn tiền / đổi size sản phẩm) |
| status        | ENUM('pending','approved','rejected','completed') | Trạng thái xử lý                                      |
| reason        | VARCHAR(255)                                      | Lý do đổi/trả                                         |
| description   | TEXT NULL                                         | Mô tả chi tiết từ khách hàng                          |
| images        | JSON NULL                                         | Mảng URL hình ảnh bằng chứng                          |
| admin_note    | TEXT NULL                                         | Ghi chú của quản trị viên                             |
| refund_amount | DECIMAL(12,2) NULL                                | Số tiền hoàn lại thực tế                              |
| created_at    | TIMESTAMP                                         | —                                                     |
| updated_at    | TIMESTAMP                                         | —                                                     |

### `site_settings`

| Column      | Type              | Description                                                           |
| ----------- | ----------------- | --------------------------------------------------------------------- |
| key         | VARCHAR(100) PK   | Khóa cấu hình (ví dụ: `telegram_bot_config`, `telegram_bot_commands`) |
| value       | LONGTEXT          | Dữ liệu JSON hoặc chuỗi cấu hình                                      |
| description | VARCHAR(255) NULL | Mô tả mục đích cấu hình                                               |
| updated_at  | TIMESTAMP         | Ngày cập nhật lần cuối                                                |

### `admin_audit_logs`

| Column      | Type                  | Description                                 |
| ----------- | --------------------- | ------------------------------------------- |
| id          | BIGINT PK             | Auto-increment                              |
| admin_id    | BIGINT FK→admin_users | Quản trị viên thực hiện                     |
| action      | VARCHAR(100)          | Mã hành động (UPPER_SNAKE_CASE)             |
| entity_type | VARCHAR(50)           | Loại đối tượng tác động                     |
| entity_id   | VARCHAR(255) NULL     | ID đối tượng (hỗ trợ số và chuỗi định danh) |
| old_values  | JSON NULL             | Giá trị trước khi thay đổi                  |
| new_values  | JSON NULL             | Giá trị sau khi thay đổi                    |
| ip_address  | VARCHAR(45)           | Địa chỉ IP người thực hiện                  |
| user_agent  | TEXT NULL             | Thông tin trình duyệt/thiết bị              |
| signature   | VARCHAR(255) NULL     | Chữ ký số HMAC chống giả mạo nhật ký        |
| created_at  | TIMESTAMP             | Thời điểm thực hiện                         |
