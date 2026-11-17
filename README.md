# TOAN Store E-commerce 👟

Dự án thương mại điện tử full-stack TOAN Store, xây dựng trên Next.js App Router, TypeScript, MySQL và Redis. Hệ thống gồm trải nghiệm mua sắm, trang quản trị, thanh toán, quản lý kho, tác vụ nền và các tích hợp AI/Telegram.

> **Trạng thái kiểm tra gần nhất: 17/11/2026** · **481 unit tests passed** · TypeScript, lint, security-test và build đã chạy thành công. Kiểm thử E2E với dịch vụ Docker chưa được thực hiện trong lần kiểm tra này. [Chi tiết và giới hạn](document/AUDIT-STATUS-2026-11-17.md).

---

## 🚀 Technology Stack

### Frontend

| Technology                                                                  | Purpose                                   |
| --------------------------------------------------------------------------- | ----------------------------------------- |
| [Next.js 15+](https://nextjs.org/)                                          | App Router, Server Components, API Routes |
| [Tailwind CSS](https://tailwindcss.com/)                                    | Utility-first styling                     |
| [Shadcn UI](https://ui.shadcn.com/) / [Radix UI](https://www.radix-ui.com/) | Accessible UI components                  |
| [Serwist (PWA)](https://serwist.pages.dev/)                                 | Progressive Web App (Offline, Install)    |
| [Socket.io](https://socket.io/)                                             | Real-time Synchronization (Client side)   |
| React Context API                                                           | State Management (Cart, Auth, Language)   |

### Backend & Infrastructure

| Technology                                                       | Purpose                                                 |
| ---------------------------------------------------------------- | ------------------------------------------------------- |
| [Node.js](https://nodejs.org/)                                   | Runtime                                                 |
| [MySQL 8.0](https://www.mysql.com/)                              | Primary relational database                             |
| [Meilisearch v1.10](https://www.meilisearch.com/)                | Full-text Search Engine (typo-tolerance, highlighting)  |
| [Redis](https://redis.io/)                                       | Caching, Rate Limiting, Pub/Sub, Redlock Locking        |
| [RBAC (Granular)](document/SECURITY.md)                          | Role-Based Access Control (Super Admin, Manager, Staff) |
| [BullMQ Workers](https://optimalbits.github.io/bull/)            | Dedicated Background Worker Process (Order, Telegram)   |
| [Cloudflare R2 / Cloudinary](https://www.cloudflare.com/r2/)     | S3-Compatible & CDN Media Storage                       |
| [MailHog](https://github.com/mailhog/MailHog)                    | Email Testing Server (Local)                            |
| [Google Gemini AI](https://deepmind.google/technologies/gemini/) | AI features (enabled when configured)                   |
| [Telegram Bot API](https://core.telegram.org/bots/api)           | 5-Tier RBAC Remote Operations & Management Bot          |

### Testing

| Technology                            | Purpose                                            |
| ------------------------------------- | -------------------------------------------------- |
| [Vitest](https://vitest.dev/)         | Unit and integration-style tests                   |
| [Playwright](https://playwright.dev/) | Browser tests for configured routes and user flows |

### Monitoring & DevOps

| Technology                                         | Purpose                                                               |
| -------------------------------------------------- | --------------------------------------------------------------------- |
| [Sentry](https://sentry.io/)                       | Error Tracking & Performance Monitoring (Standard Hooks)              |
| [Pino](https://getpino.io/)                        | Structured JSON Logging with PII Masking & Sentry Integration         |
| [OpenTelemetry](src/lib/observability/)            | Telemetry & Distributed Tracing                                       |
| [GitHub Actions](.github/workflows/ci.yml)         | CI/CD Pipeline (Lint, Test, Build)                                    |
| [Docker Compose](https://docs.docker.com/compose/) | Infrastructure (MySQL, Redis, Meilisearch, MailHog) with Healthchecks |

### Payments

| Provider                   | Method                                     |
| -------------------------- | ------------------------------------------ |
| [VNPay](https://vnpay.vn/) | QR Code, ATM, Internet Banking             |
| [MoMo](https://momo.vn/)   | E-wallet Payment                           |
| [SePay](https://sepay.vn/) | VietQR / Auto Bank Transfer Reconciliation |

---

## ✨ Key Features

### 🛍️ Client Experience

- **PWA (Progressive Web App)**: Cài đặt ứng dụng trực tiếp từ trình duyệt, hỗ trợ Offline Caching, Splash Screen và mượt mà như app gốc.
- **Real-time Sync (Socket.io + Redis Pub/Sub)**: Cập nhật tồn kho (Stock) và trạng thái đơn hàng tức thì trên mọi thiết bị đang truy cập mà không cần tải lại trang.
- **Premium Shop**: Duyệt sản phẩm theo danh mục (Nam, Nữ, Trẻ em), tìm kiếm thông minh và bộ lọc nâng cao.
- **Flash Sales**: Trang `/flash-sales` chuyên biệt với bộ đếm ngược thời gian thực, giới hạn suất mua trên mỗi người dùng.
- **Cart & Checkout**: Giỏ hàng lưu trữ thông minh, hỗ trợ Voucher, Coupon, Gift Card, Promo Code, phí giao hàng động và **tự động tính thuế VAT**.
- **Optimistic UI Cart**: Trải nghiệm cập nhật số lượng giỏ hàng tức thì (không độ trễ) nhờ kỹ thuật Optimistic UI và cơ chế tự động Rollback khi gặp lỗi API.
- **AI Size Recommender**: Tư vấn kích cỡ giày chuẩn xác bằng AI dựa trên chiều cao, cân nặng, form chân và lịch sử mua sắm (`AISizeRecommenderModal`).
- **Visual Product Search**: Tìm kiếm sản phẩm thông minh bằng ảnh chụp hoặc tải ảnh trực tiếp (`/api/products/search/visual`).
- **Shop The Look & Personalized Feed**: Gợi ý trang phục phối sẵn (giày + áo + phụ kiện) và luồng sản phẩm cá nhân hóa theo hành vi người dùng.
- **Spin The Wheel Gamification**: Vòng quay may mắn tương tác trúng voucher khuyến mãi và điểm thưởng tích lũy (`SpinWheelModal`).
- **Back-in-Stock Notifications**: Khách hàng đăng ký nhận thông báo tự động khi biến thể sản phẩm hết hàng có hàng trở lại (`BackInStockModal`).
- **Returns & Exchanges (RMA)**: Cổng gửi yêu cầu đổi size/trả hàng trực tuyến kèm ảnh bằng chứng thực tế (`/returns-exchanges`).
- **Order Address Self-Service**: Khách hàng chủ động chỉnh sửa địa chỉ giao hàng của đơn hàng khi còn ở trạng thái chờ xử lý.
- **Interactive Voucher Selector**: Modal duyệt và chọn mã giảm giá, coupon khả dụng trực tiếp tại bước Checkout (`VoucherSelectorModal`).
- **Professional Printing**: Hệ thống in hóa đơn (Invoice) và catalog sản phẩm (Spec Sheet) chuyên nghiệp, tối ưu hóa A4, tự động ẩn UI thừa.
- **Membership & Loyalty**: Hệ thống cấp bậc thành viên (Bronze → Silver → Gold → Platinum) tự động tính chiết khẩu và tích điểm. Thu hồi điểm khi hủy/hoàn trả và tự động hết hạn điểm định kỳ.
- **AI Assistant**: Chatbot hỗ trợ tìm sản phẩm, xem hàng mới và tra cứu trạng thái đơn hàng trực tiếp qua ngôn ngữ tự nhiên (Gemini RAG).
- **Voice Search**: Tìm kiếm bằng giọng nói (`Speech-to-Text`) tích hợp trực tiếp vào thanh điều hướng và giao diện tìm kiếm nâng cao.
- **Smart Notifications**: Hệ thống chuông thông báo (Bell) trên Header (Mobile & Desktop), tự động gửi tin nhắn khi có Voucher mới hoặc thay đổi trạng thái đơn hàng.
- **Reviews & Ratings**: Đánh giá sản phẩm với media (ảnh/video), kiểm tra lịch sử mua hàng và dịch tự động đa ngôn ngữ bằng AI.
- **Refund Request & Returns**: Yêu cầu hoàn tiền cho đơn hàng đã giao và quản lý trả hàng (`/help/returns`).
- **Gift Cards & Vouchers**: Mua/tặng Thẻ quà tặng và quản lý Voucher cá nhân tại trang Account (`/account/vouchers`).
- **Order Tracking**: Tra cứu hành trình đơn hàng không cần đăng nhập (`/order-lookup`).
- **Dynamic Navigation**: Hệ thống Header & Footer điều hướng đa cấp (Menus Tree) tải trọng song ngữ (VI/EN) trực tiếp từ database.
- **Multi-language**: Hỗ trợ nội dung Tiếng Việt và English tại các khu vực đã tích hợp; phạm vi bản dịch tùy từng trang.
- **Point Redemption**: Đổi điểm thưởng tích lũy lấy Voucher giảm giá, giao dịch an toàn với DB Transaction.

### 📊 Admin Management

- **Analytics Dashboard**: Thống kê doanh thu, đơn hàng, tăng trưởng, khách đang online (Live Visitors) và biểu đồ trực quan.
- **Product Combos & Bundles (`/admin/combos`)**: Thiết lập và quản lý các combo sản phẩm bán kèm với chiết khấu linh hoạt nhằm tối ưu giá trị đơn hàng (AOV).
- **Returns & Exchanges Hub (`/admin/returns-exchanges`)**: Trung tâm xử lý yêu cầu đổi hàng/hoàn tiền, duyệt bằng chứng hình ảnh và điều hướng hoàn kho.
- **Product & Inventory**: Quản lý biến thể (Size, Color), theo dõi lịch sử nhập xuất kho (`inventory_logs`), hỗ trợ đa kho (Multi-Warehouse) và thuật toán phân bổ kho tự động (Warehouse Allocation).
- **Order Control**: Quy trình xử lý đơn hàng qua **Order State Machine** (pending → processing → shipped → delivered), hoàn kho tự động khi hủy và hỗ trợ in hóa đơn chuẩn doanh nghiệp (A4 Thermal/Laser).
- **Promotion Management**: Flash Sales, Voucher (với cơ chế **Smart Restore**), Coupon, Promo Codes với giới hạn danh mục sản phẩm.
- **Customer Management**: Quản lý người dùng, Ban/Unban User, xem chi tiết tài khoản, phân tích LTV bằng AI cùng quyền hạn linh hoạt.
- **Bulk Import/Export**: Nhập/xuất sản phẩm hàng loạt qua file Excel (.xlsx) với validation và audit log.
- **Menu Manager & CMS Pages**: Giao diện quản lý Menu đa cấp (Parent/Child) và tài liệu nội dung (Pages Manager, Page Sections) linh hoạt không cần sửa code.
- **Drag & Drop Categories**: Kéo thả sắp xếp thứ tự danh mục sản phẩm với `@hello-pangea/dnd`.
- **Manual Metrics Aggregation**: API `/api/admin/metrics/trigger` cho phép Admin chủ động tổng hợp báo cáo doanh thu theo yêu cầu.
- **Support Center**: Hệ thống chat support real-time giữa Admin và khách hàng, gợi ý câu trả lời thông minh bằng AI.
- **Content Management**: Quản lý Banner, News (với hồ sơ Tác giả), FAQ, Contact submissions (trả lời trực tiếp qua email).
- **Financial Reports**: Báo cáo tài chính chi tiết (Doanh thu, COGS, Lợi nhuận gộp, Chiết khấu, Hoàn tiền, Phương thức thanh toán) với biểu đồ trực quan và so sánh kỳ trước (Period-over-Period).
- **Audit Reports & Anomaly Detection**: Báo cáo kiểm toán toàn diện — theo dõi hành động nhạy cảm, phát hiện hoạt động ngoài giờ, cảnh báo brute-force, thống kê hoạt động theo admin/module.
- **AI Knowledge Base Studio (`/admin/ai/knowledge-base`)**: Quản lý bài viết tri thức huấn luyện ngữ cảnh nghiệp vụ chuyên sâu cho chatbot AI (RAG).
- **ERP & Footwear Management**: Bảng quy đổi size giày (Size Charts), Quản lý Nhà cung cấp (Suppliers), Đơn nhập hàng tự động cộng dồn kho (Purchase Orders - PO), Nhật ký tích điểm & Hội viên (Loyalty), Quản lý đối tác Vận chuyển & Phí ship (Shipping).
- **System Health & Pool Monitor**: Giám sát kết nối MySQL Connection Pool, độ trễ Redis, bộ nhớ RAM và trạng thái mạng trực quan (`SystemHealthModal`, `NetworkStatusChip`).
- **Audit Log Modal Integration**: Tích hợp nút xem lịch sử chỉnh sửa trên toàn bộ các trang quản trị để truy vết thay đổi dữ liệu nhanh chóng.
- **Telegram Bot Management** (`/admin/telegram`): Trang cấu hình bot, webhook, quyền truy cập/lệnh và nhật ký. Hành vi còn phụ thuộc cấu hình, quyền staff và dịch vụ ngoài.
- **Dedicated Background Worker Process**: Tiến trình worker BullMQ độc lập (`worker-process.ts`) chịu trách nhiệm xử lý hàng đợi sự kiện, tự động hủy đơn hết hạn và điều hướng thông báo bot.

---

## 🔒 Security & Architecture

Codebase có các lớp authentication, authorization, input validation, rate limiting và audit logging. Đây không phải chứng nhận bảo mật; xem [kết quả kiểm tra và rủi ro còn mở](document/AUDIT-STATUS-2026-11-17.md).

### Authentication & Authorization

- **JWT Authentication** với cơ chế **Session Isolation** (tách biệt User/Admin tokens)
- **Token Versioning**: Hỗ trợ "Đăng xuất khỏi tất cả thiết bị" tức thì bằng cách vô hiệu hóa Token phiên bản cũ trong DB.
- **Two-Factor Authentication (2FA)**: Bảo mật đăng nhập đa lớp qua OTP Email cho Admin/User.
- **Refresh Token Rotation** với Redis — phát hiện token bị đánh cắp và revoke tự động
- **Middleware JWT Verification** cho Admin routes (xác minh chữ ký, không chỉ check cookie)
- **Super Admin RBAC**: Giới hạn quyền quản lý cài đặt hệ thống và nhân sự chỉ dành cho Super Admin.
- **Granular Server-side RBAC**: Phân quyền đa cấp **tại tầng API** — mỗi endpoint ghi dữ liệu (POST/PUT/DELETE) yêu cầu quyền cụ thể (`write:products`, `delete:products`, `write:orders`, `write:users`, `write:settings`, `write:inventory`, `write:categories`). Hệ thống `requirePermission()` kết hợp xác thực + phân quyền trong 1 lần gọi, Super Admin tự động bypass.
- **Granular RBAC**: Quyền được kiểm tra theo module/action ở các route đã tích hợp; cần kiểm tra route cụ thể trước khi cấp quyền.
- **Audit Logging**: Một số thao tác quản trị và bảo mật được ghi nhật ký; không giả định mọi mutation đều được log.
- **Rate Limiting**: Redis-backed rate limiting được dùng cho các nhóm endpoint đã cấu hình.

### Data Protection

- **AES-256-GCM Encryption** cho dữ liệu nhạy cảm (email, phone)
- **Bcrypt** cho mật khẩu và PIN thẻ quà tặng.
- **Input Validation**: Email format, password strength, XSS sanitization (thư viện `xss` đã audit).
- **Full-Text Search Safety**: Hệ thống tìm kiếm sản phẩm đa cấp. Sử dụng **MySQL FULLTEXT Index** (Match Against) kết hợp Meilisearch, đảm bảo tốc độ cực nhanh kể cả khi DB lớn.
- **SQL Injection Prevention**: Drizzle ORM/parameterized queries được dùng phổ biến; rà soát raw SQL riêng khi thay đổi.
- **IDOR Protection**: Các resource cần kiểm tra ownership tại handler; không suy rộng coverage cho mọi endpoint.
- **Accessibility (A11y)**: Đảm bảo khả năng truy cập và chuẩn SEO với `OptimizedImage` và cấu trúc HTML semantic.

### Business Logic Integrity

- **Order State Machine**: Centralized transition rules với `isValidStatusTransition()`
- **Idempotency**: Payment IPN handlers (VNPay/MoMo) kiểm tra duplicate trước khi xử lý
- **Stock Reservation & Rollback**: Pessimistic locking đảm bảo tồn kho chính xác
- **Gift Card Double-deduction Prevention**: Logic trừ tiền tập trung trong `updateOrderStatus`
- **Loyalty Point Reversal**: Tự động thu hồi điểm khi hủy/hoàn trả đơn hàng đã giao
- **Price Guard (v2)**: Kiểm tra giá và số tiền thanh toán (VNPAY) tại Server thông qua đối soát Database, tuyệt đối không tin tưởng client input.
- **Response Standardization**: API response helpers được dùng ở nhiều route; định dạng có thể khác giữa các handler cũ/mới.
- **Database Triggers**: Trigger/migration phải được xác minh trên database đích; không xem tài liệu schema là bằng chứng đã áp dụng.

### Infrastructure

- **Redis Caching Layer** cho Product API (tối ưu tốc độ phản hồi)
- **Database Indexing**: Schema khai báo các index phục vụ truy vấn; lợi ích hiệu năng cần đo trên dữ liệu và workload thực tế.
- **Background Jobs** via BullMQ (gửi Email, cleanup expired orders)
- **CRON Jobs**: Tự động cleanup hết hạn reservations, pending orders và điểm thưởng hết hạn
- **Dependency behavior**: Fallback tùy theo từng dịch vụ; một số luồng bảo mật chủ động từ chối request khi Redis không sẵn sàng.
- **Security Headers**: CSP tương thích Next.js static pages, HSTS, X-Frame-Options DENY, COOP/COEP/CORP chống Spectre
- **CSRF Protection**: Strict Origin comparison cho production
- **GDPR Compliance**: `user_consents`, `cookie_consents`, `data_requests` tables + Consent API
- **Optimized Connection Pool**: MySQL pool limit điều chỉnh theo tài nguyên (15 connections mặc định)

### Earlier Security Fixes (Historical)

Các mục dưới đây ghi lại những thay đổi trước đây, không phải chứng nhận bảo mật hiện tại. Xem [trạng thái audit gần nhất](document/AUDIT-STATUS-2026-11-17.md) và chạy kiểm thử trên đúng môi trường triển khai trước khi phát hành.

| Hạng mục                | Trạng thái | Chi tiết                                     |
| ----------------------- | ---------- | -------------------------------------------- |
| IP Whitelist bypass     | ✅ Đã sửa  | Khôi phục `isIPAllowed()`, fail-closed logic |
| Refresh Token Secret    | ✅ Đã sửa  | Thêm `REFRESH_TOKEN_SECRET` riêng biệt       |
| Database Password       | ✅ Đã sửa  | Bắt buộc `MYSQL_ROOT_PASSWORD`               |
| Debug logs (Middleware) | ✅ Đã sửa  | Xóa `console.log` trong Edge Runtime         |
| CSP unsafe-eval         | ✅ Đã sửa  | Loại bỏ `unsafe-eval` + `unsafe-inline`      |
| Healthcheck lộ password | ✅ Đã sửa  | Dùng `mysqladmin ping` không kèm password    |
| `isIpInWhitelist` logic | ✅ Đã sửa  | Fail-closed, wildcard chỉ cho `*` đơn        |
| Meilisearch Master Key  | ✅ Đã sửa  | Key mạnh 40+ ký tự                           |
| Redis Password          | ✅ Đã sửa  | Bật password bảo vệ                          |
| Connection Pool         | ✅ Đã sửa  | Giảm từ 50 xuống 15                          |
| Stale closure timeout   | ✅ Đã sửa  | Dùng `useRef` thay state trực tiếp           |
| Admin logout endpoint   | ✅ Đã sửa  | Xóa đúng cookie `toan_admin_session`         |
| Middleware matcher      | ✅ Đã sửa  | Thu hẹp, loại trừ static assets              |

---

## 📂 Project Structure

```
src/
├── app/
│   ├── (shop)/              # Client pages (Home, Products, Cart, Checkout...)
│   ├── admin/               # Admin dashboard pages
│   │   └── telegram/        # Telegram Bot Admin (4 tabs: Config, Buttons, Commands, Logs)
│   └── api/                 # Route handlers (danh sách thay đổi theo mã nguồn)
│       ├── auth/            # Authentication (13 routes)
│       ├── account/         # User account management
│       ├── cart/             # Cart operations
│       ├── orders/          # Order CRUD
│       ├── payment/         # VNPay & MoMo integration
│       ├── reviews/         # Product reviews
│       ├── refunds/         # Refund requests
│       ├── admin/           # Admin APIs
│       │   └── telegram/    # Telegram Bot API (settings, test, logs, commands, commands/sync)
│       ├── cron/            # Scheduled cleanup jobs
│       └── webhooks/        # Webhook handlers (Telegram, SePay)
├── components/              # Reusable UI components
├── contexts/                # React Context (Auth, Cart, Language)
├── lib/
│   ├── db/
│   │   ├── mysql.ts         # Database connection & queries
│   │   ├── init.ts          # Schema initialization & migrations
│   │   └── repositories/    # Data access layer (order, refund, audit...)
│   ├── telegram/            # Telegram Bot system
│   │   ├── bot-handler.ts   # Main router (8062 dòng, 75+ handlers)
│   │   ├── bot-auth.ts      # Session, 2FA, RBAC, audit logging
│   │   ├── commands-manager.ts  # Dynamic Commands & RBAC engine
│   │   ├── telegram-client.ts   # API client (Keep-alive, retry 429)
│   │   ├── config.ts        # Bot config from DB/env
│   │   ├── admin-directory.ts   # 47 admin page directory
│   │   └── omni-handlers.ts # Extended feature handlers
│   ├── auth.ts              # JWT verification & generation
│   ├── encryption.ts        # AES-256-GCM encryption
│   ├── order-logic.ts       # Order State Machine
│   ├── rate-limit.ts        # Redis-backed rate limiter
│   ├── redis/               # Redis utilities (cache, lock, rateLimit)
│   ├── payment/             # VNPay & MoMo SDK
│   └── email-templates.ts   # Email notification templates
├── middleware.ts             # Security headers, CSRF, Admin guard
tests/                        # Playwright E2E tests (auth, security, api)
src/test/                     # Vitest unit tests (order-logic, encryption, utils)
document/                     # API-DOCS, DATABASE, SECURITY, DEPLOYMENT, BACKUP_RESTORE, CHANGELOG
```

---

## ⚙️ Getting Started

### 1. Prerequisites

- **Node.js**: v20+
- **MySQL**: 8.0+
- **Docker Desktop**: Để chạy Redis, MySQL, Meilisearch và MailHog

### 2. Installation

```bash
npm install
```

### 3. Environment Variables

Copy file `.env.example` sang `.env` và điền thông tin:

```bash
cp .env.example .env
```

> Xem chi tiết tất cả 30+ biến trong [`.env.example`](.env.example) (Dev) hoặc [`.env.production.example`](.env.production.example) (Production)

**Biến bắt buộc quan trọng:**

| Biến                     | Mô tả                                           | Yêu cầu                   |
| ------------------------ | ----------------------------------------------- | ------------------------- |
| `JWT_SECRET`             | Secret cho Access Token                         | ≥ 32 ký tự                |
| `REFRESH_TOKEN_SECRET`   | Secret cho Refresh Token (PHẢI khác JWT_SECRET) | ≥ 32 ký tự                |
| `ENCRYPTION_KEY`         | Khóa mã hóa PII (AES-256-GCM)                   | Đúng 64 ký tự hex         |
| `DB_PASSWORD`            | Mật khẩu MySQL                                  | Bắt buộc trong Production |
| `REDIS_PASSWORD`         | Mật khẩu Redis                                  | Khuyến nghị               |
| `MEILISEARCH_MASTER_KEY` | Khóa bảo vệ Meilisearch                         | ≥ 16 ký tự                |
| `CRON_SECRET`            | Secret cho CRON endpoints                       | ≥ 32 ký tự                |

### 4. Running the Project

```bash
# Chạy hạ tầng (MySQL, Redis, MailHog)
npm run infra:up

# Chạy ứng dụng ở chế độ phát triển
npm run dev

# Build production
npm run build
```

### 5. Infrastructure Management

| Service        | Command                | URL                     |
| -------------- | ---------------------- | ----------------------- |
| Start all      | `docker-compose up -d` | —                       |
| MailHog UI     | —                      | `http://localhost:8025` |
| Meilisearch UI | —                      | `http://localhost:7700` |
| MySQL          | —                      | `localhost:3307`        |
| Redis          | —                      | `localhost:6379`        |
| Stop           | `docker-compose stop`  | —                       |
| Remove         | `docker-compose down`  | —                       |

---

## 🧪 Testing

### Unit Tests (Vitest)

```bash
npm test
```

Lần chạy gần nhất: **481 tests passed trên 30 test files** (17/11/2026). Kết quả là kiểm thử tự động tại workspace, không thay thế kiểm thử tích hợp trên database/provider production.

### E2E Tests (Playwright)

```bash
npm run dev              # Terminal 1
npx playwright test      # Terminal 2
```

Playwright hiện cấu hình Chromium, Firefox, WebKit và hai profile mobile. `npx playwright test --list` phát hiện 131 trường hợp trong 5 file; danh sách này không đồng nghĩa các test đã chạy thành công. E2E cần ứng dụng và dịch vụ phụ trợ sẵn sàng.

### API Testing (Postman)

Import file `toan-store-api.postman_collection.json` vào [Postman](https://www.postman.com/) để kiểm tra các request mẫu được khai báo. Collection có thể không bao phủ mọi route; đối chiếu handler hiện tại trong `src/app/api` trước khi dùng làm hợp đồng API.

> [!TIP]
> **Source of truth**: Mã Route Handler là nguồn hành vi thực tế; JSDoc và collection có thể chưa đầy đủ hoặc chưa đồng bộ.

### API Groups

Các nhóm chính gồm authentication, account, catalog, cart/checkout, orders/payments, admin, cron jobs và webhooks. Số route thay đổi theo mã nguồn; không dùng số liệu tĩnh trong tài liệu làm hợp đồng API.

---

## 🏗️ Order State Machine

```
pending → pending_payment → payment_received → confirmed → processing → shipped → delivered
   ↓           ↓                  ↓                ↓           ↓           ↓
 cancelled   cancelled         cancelled        cancelled   cancelled   → refunded
```

Mỗi transition kích hoạt các side-effects tự động:

- **Stock Finalize**: Khi chuyển sang `payment_received` / `confirmed`
- **Stock Release**: Khi `cancelled` hoặc `refunded`
- **Loyalty Points**: Tích điểm khi `delivered`, thu hồi khi `cancelled`/`refunded`
- **Gift Card Deduction**: Trừ số dư khi `delivered`
- **Email Notifications**: Gửi email tự động ở mỗi bước

---

## 📚 Documentation

| Document                                                         | Description                                                        |
| ---------------------------------------------------------------- | ------------------------------------------------------------------ |
| [Audit Status (17/11/2026)](document/AUDIT-STATUS-2026-11-17.md) | Kết quả kiểm tra đã chạy và giới hạn môi trường                    |
| [API Documentation](document/API-DOCS.md)                        | Tham khảo endpoint và request/response; mã nguồn là nguồn chuẩn    |
| [Admin API Reference](document/ADMIN-API-REFERENCE.md)           | Tham khảo API quản trị; đối chiếu Route Handler trước khi tích hợp |
| [Architecture](document/ARCHITECTURE.md)                         | Sơ đồ kiến trúc hệ thống và luồng dữ liệu                          |
| [Database Schema](document/DATABASE.md)                          | Mô tả schema; xác minh số lượng trên database đang chạy            |
| [Security](document/SECURITY.md)                                 | Các cơ chế bảo mật và giới hạn đã biết                             |
| [Testing Guide](document/TESTING.md)                             | Hướng dẫn chạy/viết Unit Test và E2E Test                          |
| [Deployment Guide](document/DEPLOYMENT.md)                       | Local, Docker, Cloud deployment, CRON setup                        |
| [Backup & Restore](document/BACKUP_RESTORE.md)                   | MySQL, Redis, Meilisearch backup & disaster recovery               |
| [Changelog](document/CHANGELOG.md)                               | Version history và audit fixes                                     |
| [OpenAPI Spec](document/openapi.yaml)                            | Machine-readable API specification                                 |

---

## 📖 Glossary (Thuật ngữ)

- **PII (Personally Identifiable Information)**: Thông tin định danh cá nhân (Email, SĐT, Địa chỉ).
- **IDOR (Insecure Direct Object Reference)**: Lỗ hổng truy cập tài nguyên của người khác qua ID.
- **RBAC (Role-Based Access Control)**: Kiểm soát truy cập dựa trên quyền hạn.
- **MSRP (Manufacturer's Suggested Retail Price)**: Giá bán lẻ đề xuất của hãng.
- **IPN (Instant Payment Notification)**: Thông báo trạng thái thanh toán từ cổng thanh toán.

---

## ❌ Common Error Codes

| Code   | Message          | Description                            |
| ------ | ---------------- | -------------------------------------- |
| `E001` | Unauthorized     | Token không hợp lệ hoặc hết hạn        |
| `E002` | Forbidden        | Không có quyền thực hiện hành động này |
| `E003` | Validation Error | Dữ liệu đầu vào sai định dạng          |
| `E004` | Stock Conflict   | Hết hàng hoặc không đủ tồn kho         |
| `E005` | Internal Error   | Lỗi server (đã log vào Sentry)         |

---

© 2026 TOAN Store Development Team. Built for **Performance**, **Scalability**, and **Security**.
