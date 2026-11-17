# ARCHITECTURE.md — Kiến trúc hệ thống

> Sơ đồ khái quát. Cấu hình triển khai và phạm vi từng middleware/guard cần được đối chiếu với code và `docker-compose.yml` hiện tại.

---

## 🏗️ Sơ đồ tổng quát

```
TOAN Store — System Architecture
=================================

┌──────────────────────────────────────────────────────────┐
│                        CLIENT                            │
│           Next.js 15 App Router (React 18)               │
│   ┌──────────┐  ┌──────────┐  ┌──────────────────────┐  │
│   │  Pages   │  │  Admin   │  │    AI Chatbot UI      │  │
│   │ /shop/*  │  │/admin/*  │  │  (Gemini streaming)   │  │
│   └──────────┘  └──────────┘  └──────────────────────┘  │
└────────────────────────┬─────────────────────────────────┘
                         │ HTTP/HTTPS
┌────────────────────────▼─────────────────────────────────┐
│                  NEXT.JS EDGE MIDDLEWARE                  │
│   - JWT verify (Admin routes)                            │
│   - Maintenance mode check                               │
│   - CSRF origin validation                               │
└────────────────────────┬─────────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────────┐
│                   API ROUTES (/api/*)                     │
│                                                           │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │  Auth Layer  │  │  Rate Limit  │  │  RBAC Check   │  │
│  │  (JWT Cookie)│  │  (Redis)     │  │  withPermission│  │
│  └──────┬───────┘  └──────┬───────┘  └───────┬───────┘  │
│         └─────────────────┼──────────────────┘           │
│                           ▼                               │
│  ┌────────────────────────────────────────────────────┐  │
│  │               Business Logic Layer                 │  │
│  │  order-logic.ts │ encryption.ts │ ResponseWrapper  │  │
│  │  Error handling / validation / rate limits (per route)│ │
│  │  Zod .strict() (Chống Mass Assignment & Recon)     │  │
│  └────────────────────────────────────────────────────┘  │
│                           │                               │
│  ┌────────────────────────▼───────────────────────────┐  │
│  │              Repository / DB Layer                  │  │
│  │         Drizzle ORM (Type-safe) + mysql2           │  │
│  │         Connection Pool Warm-up (instrumentation)  │  │
│  └────────────────────────────────────────────────────┘  │
└──────────────┬────────────────────────┬──────────────────┘
               │                        │
┌──────────────▼───────┐  ┌─────────────▼────────────────┐
│       MySQL 8.0      │  │           Redis 7            │
│  toan_store DB       │  │  ┌──────────┬──────────────┐ │
│ - Schema via init/migrations│ │ Rate limit / session    │ │
│ - Counts vary by schema     │ ├──────────┼──────────────┤ │
│ - AES-256 PII        │  │  │API Cache │ BullMQ Jobs  │ │
│ - Log Auto-Archive   │  │  ├──────────┼──────────────┤ │
│ - Metrics require live measurement│ │ Cache / BullMQ       │ │
│ - Soft deletes       │  │  └──────────┴──────────────┘ │
└──────────────────────┘  └──────────────────────────────┘

External Services
─────────────────
┌──────────────┐  ┌──────────────┐  ┌────────────────────┐
│  Google      │  │  Gemini AI   │  │   Cloudinary       │
│  OAuth 2.0   │  │  (Chatbot)   │  │   (Image CDN)      │
└──────────────┘  └──────────────┘  └────────────────────┘
┌──────────────┐  ┌──────────────┐  ┌────────────────────┐
│  VNPay       │  │  MoMo Wallet │  │  Meilisearch       │
│  (Payment)   │  │  (Payment)   │  │  (Full-text Search)│
└──────────────┘  └──────────────┘  └────────────────────┘
┌──────────────┐  ┌──────────────┐  ┌────────────────────┐
│  Nodemailer  │  │  Sentry      │  │  Telegram Bot API  │
│  (Email)     │  │  (Monitoring)│  │  (Operations & AI) │
└──────────────┘  └──────────────┘  └────────────────────┘
```

## 🛠️ Tech Stack

Sơ đồ không cam kết mọi API đều dùng chung một wrapper, Redis, RBAC path hoặc cùng cách xử lý lỗi. Kiểm tra handler cụ thể trước khi thay đổi quyền, fallback hoặc cấu hình triển khai. Không có benchmark latency được xác nhận trong lần audit gần nhất.

| Layer       | Technology          | Version | Purpose                              |
| ----------- | ------------------- | ------- | ------------------------------------ |
| Framework   | Next.js             | 15      | App Router, SSR/SSG, API Routes      |
| Language    | TypeScript          | 5+      | Type safety                          |
| Database    | MySQL               | 8.0     | Primary data store                   |
| Cache/Queue | Redis               | 7+      | Caching, Rate limiting, BullMQ       |
| Search      | Meilisearch         | Latest  | Full-text product search             |
| ORM         | Drizzle ORM         | Latest  | Type-safe queries, schema management |
| Driver      | mysql2              | —       | Database connection pool             |
| Auth        | JWT + Cookie        | —       | HTTP-Only cookies, rotation          |
| Encryption  | AES-256-GCM         | —       | PII data at rest                     |
| Email       | Nodemailer + BullMQ | —       | Async email queue                    |
| AI          | Google Gemini       | 1.5/2.0 | Chatbot với Function Calling         |
| Bot/Ops     | Telegram Bot API    | —       | Webhook, Dynamic RBAC, Admin Ops     |
| Image       | Cloudinary          | —       | CDN + transformation                 |
| Testing     | Vitest + Playwright | —       | Unit + E2E                           |
| Monitoring  | Sentry              | —       | Error tracking                       |
| Container   | Docker Compose      | —       | Dev infrastructure                   |

## 🔄 Luồng dữ liệu — Order Lifecycle

```
User adds to cart
      │
      ▼
Stock reservation (Redis TTL 15min)
      │
      ▼
Checkout → Order created (status: pending)
      │
      ├─── COD ──────────────────────────────┐
      │                                       │
      └─── VNPay/MoMo → IPN callback         │
                │         (FOR UPDATE lock)   │
                ▼                             │
         payment_received                     │
                │                             │
                ▼                             ▼
           confirmed ◄──────────── Admin confirms
                │
                ▼
           processing → shipped → delivered
                                      │
                                      ├─ Points earned
                                      ├─ Gift card deducted
                                      └─ Email notification
```

## 🤖 Kiến trúc Telegram Bot & RBAC Engine

```
Telegram Client (Staff/Admin)
       │
       ▼ (HTTPS Webhook POST)
┌──────────────────────────────────────────────────────────┐
│        Webhook Route: /api/webhooks/telegram             │
│  - Timing-Safe Token Check (crypto.timingSafeEqual)      │
│  - Idempotency via Redis (SET update:{id} 1 EX 86400 NX) │
│  - Rate Limiter (120 req/minute, Fail-Closed)            │
└──────────────────────────┬───────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────┐
│              handleTelegramUpdate() Router               │
│  1. Callback Query Dispatch (55 buttons)                 │
│  2. Public commands (/id, /myid)                         │
│  3. Whitelist check (authorizedChatIds)                  │
│  4. 2FA Check & Verification (/otp hoặc 6 số)            │
│  5. Swipe-to-reply CSKH & Live Support                   │
│  6. Session Auth (/login, /logout, /whoami)              │
│  7. Fast-path & Admin page preview (/admin <slug>)       │
│  8. ⚡ DYNAMIC COMMANDS & 5-TIER RBAC DISPATCHER          │
│  9. Builtin Handlers (/baocao, /kho, /donhang, ...)      │
│ 10. Auto pattern-match (mã đơn, SĐT, email)             │
│ 11. Fallback: Gemini AI Copilot                          │
└──────────────────────────┬───────────────────────────────┘
                           │
       ┌───────────────────┴───────────────────┐
       ▼                                       ▼
┌─────────────────────────────┐ ┌─────────────────────────────┐
│    Dynamic Commands (DB)    │ │   Dual-Layer Staff Auth     │
│  - Stored in siteSettings   │ │  - In-Memory RAM Map        │
│  - 15s in-memory cache      │ │  - MySQL site_settings sync │
│  - Action: builtin/api/text │ │  - 2FA (TOTP / Email OTP)   │
│  - 5-Tier RBAC Permission   │ │  - Active status & Lockout  │
└─────────────────────────────┘ └─────────────────────────────┘
```

### 5-Tier RBAC Dispatch Flow

1. **Disabled Check**: Lệnh có `isEnabled === false` -> Phản hồi thông báo bảo trì.
2. **Public Bypass**: `allowedRoles: ['*']` -> Cho phép thực thi.
3. **Primary Owner Bypass**: Khớp Chat ID chính -> Bỏ qua kiểm tra quyền.
4. **Super Admin Bypass**: Role `super_admin` hoặc quyền wildcard `*` -> Bỏ qua kiểm tra.
5. **Role & Permission Check**: Khớp role nhân viên hoặc kiểm tra quyền cụ thể trong bảng `role_permissions` -> Cho phép hoặc từ chối + ghi log `TELEGRAM_COMMAND_UNAUTHORIZED`.

### Modular Telegram Bot Handlers (`src/lib/telegram/handlers/`)

Tách kiến trúc từ God-file `bot-handler.ts` thành các domain handlers độc lập nhằm tối ưu AST parsing, type-checking, và chống thắt cổ chai bảo trì:

- `order-handlers.ts`: Duyệt/đóng gói/giao/hủy đơn, xác nhận thanh toán, RMA đổi trả, tra cứu đơn hàng, hậu cần vận chuyển.
- `inventory-handlers.ts`: Báo cáo tồn kho, nhập hàng PO, điều chỉnh tồn kho, combo, kho bãi, nhà cung cấp, danh mục.
- `system-handlers.ts`: Giám sát sức khỏe máy chủ, audit logs, backup CSDL (Redis cached 30s chống cạn kiệt pool), quản lý IP blocklist, xóa cache Redis, hub tài chính & AI monitor.
- `support-handlers.ts`: Quản lý hội thoại Live Support, đánh giá sản phẩm, tra cứu/khóa tài khoản khách hàng, điểm thưởng loyalty, yêu cầu GDPR/dữ liệu cá nhân.
- `marketing-handlers.ts`: Quản lý mã giảm giá (voucher), Flash Sale, thẻ quà tặng (Gift Card), banner quảng cáo, tin tức & hòm thư liên hệ.

---

## Hiệu năng và lưu trữ log

Ứng dụng có Redis, BullMQ, worker và cron routes, nhưng throughput, giới hạn concurrency và retention phụ thuộc cấu hình triển khai. Không có benchmark tải hoặc xác nhận lịch DB events trong audit 17/11/2026. Trước khi chạy Flash Sale, cần kiểm thử tải có kiểm soát trên staging, xác minh reservation/idempotency và theo dõi MySQL/Redis/queue. Kiểm tra lịch cleanup trong code và database đích thay vì giả định các job đã được lên lịch.
