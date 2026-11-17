# Security Documentation

Tài liệu mô tả các cơ chế bảo mật trong codebase TOAN Store. Đây không phải chứng nhận độc lập hay đảm bảo an toàn production. Kết quả kiểm tra gần nhất và các giới hạn môi trường được ghi tại [Audit Status 17/11/2026](AUDIT-STATUS-2026-11-17.md).

---

## 🔐 Authentication Architecture

### JWT Token System

```
┌─────────────┐      ┌──────────────┐      ┌────────────┐
│   Client    │──────▶│  Auth API    │──────▶│  MySQL DB  │
│  (Browser)  │      │              │      │            │
│  Cookies:   │      │              │      │  Verify    │
│  - auth     │      └──────┬───────┘      └────────────┘
│  - admin    │             │              (JWT is verified centrally
│  - refresh  │      ┌──────▼───────┐       at Edge Middleware for Admin
│             │      │    Redis     │       with maxTokenAge, issuer,
│             │      │  Refresh     │       audience, and strict fallbacks)
│             │      │  Token Store │
│             │      └──────────────┘
└─────────────┘
```

### Token Types

| Token                | Cookie Name          | Purpose                  | Expiry |
| -------------------- | -------------------- | ------------------------ | ------ |
| Access Token (User)  | `toan_auth_session`  | API authentication       | 15 min |
| Access Token (Admin) | `toan_admin_session` | Admin API authentication | 15 min |
| Refresh Token        | `toan_refresh_token` | Renew access tokens      | 7 days |

### Session Isolation

- User tokens và Admin tokens tách biệt hoàn toàn
- Admin middleware verify JWT signature và kiểm tra `token_version` trong DB
- Refresh Token rotation: mỗi lần refresh tạo token mới, token cũ bị revoke
- **JWT Secret Split**: Sử dụng `JWT_SECRET` cho Access Token và `REFRESH_TOKEN_SECRET` riêng biệt cho Refresh Token.

### Token Security

- **Token Versioning (tv)**: Lưu `token_version` trong database cho cả User và Admin. Khi đổi mật khẩu hoặc "Đăng xuất tất cả thiết bị", version này tăng lên -> làm tất cả JWT cũ (access/refresh) trở nên vô hiệu ngay cả khi còn hạn. Kiểm tra này được thực thi ở tầng Middleware và Auth Guard.
- **Production Enforcement**: `JWT_SECRET` bắt buộc phải set trong production, app crash nếu thiếu

### Multi-Factor Authentication (MFA/2FA)

- **Email OTP**: Sử dụng mã OTP 6 số gửi qua email (TTL 5 phút).
- **Redis Scoping**: OTP được lưu trong Redis với prefix `2fa:otp:{userId}` để đảm bảo tốc độ và tự động hết hạn.
- **Graceful Migration**: Người dùng cũ được tự động gán trạng thái 2FA mặc định nhưng có thể tùy chỉnh tắt/bật trong Settings.

### Role-Based Access Control (RBAC)

- **Server-side Enforcement**: Mọi API endpoint ghi dữ liệu (POST/PUT/PATCH/DELETE) đều được bảo vệ bằng hàm `requirePermission()` — kết hợp xác thực (Authentication) + kiểm tra quyền (Authorization) trong 1 lần gọi.
- **Default Super Admin**: Role `super_admin` tự động bypass mọi kiểm tra quyền cụ thể.
- **31 Granular Permissions** cho 15 module, được quản lý thông qua bảng `permissions` + `role_permissions` trong DB.

- **Permission Matrix (Enforced at API Level)**:

  | API Module | Action                 | Permission Required | HTTP Method |
  | ---------- | ---------------------- | ------------------- | ----------- |
  | Products   | Tạo/Sửa sản phẩm       | `write:products`    | POST/PUT    |
  | Products   | Xóa sản phẩm           | `delete:products`   | DELETE      |
  | Orders     | Cập nhật trạng thái    | `write:orders`      | PATCH       |
  | Users      | Chỉnh sửa thông tin KH | `write:users`       | PATCH       |
  | Categories | Tạo danh mục           | `write:categories`  | POST        |
  | Inventory  | Cập nhật kho           | `write:inventory`   | PATCH       |
  | Settings   | Thay đổi cài đặt       | `write:settings`    | POST        |
  | Audit Logs | Xem nhật ký            | `view:audit_logs`   | GET         |
  | Reports    | Xem báo cáo tài chính  | `read:settings`     | GET         |
  | Reports    | Xem báo cáo kiểm toán  | `read:audit_logs`   | GET         |

- **Full Permission List** (Seed):
  - Products: `read:products`, `write:products`, `delete:products`
  - Categories: `read:categories`, `write:categories`
  - Orders: `read:orders`, `view:orders`, `write:orders`, `delete:orders`
  - Users: `read:users`, `write:users`
  - Staff: `read:staff`, `write:staff`
  - Roles: `read:roles`, `write:roles`
  - Inventory: `read:inventory`, `write:inventory`
  - Media: `read:media`, `write:media`
  - Refunds: `read:refunds`, `write:refunds`
  - News: `read:news`, `write:news`
  - Marketing: `read:marketing`, `write:marketing`
  - CMS: `read:cms`, `write:cms`
  - SEO: `write:seo`
  - System: `read:audit_logs`, `view:audit_logs`, `read:settings`, `write:settings`

### Super Admin Restricted Actions

Một số hành động đặc biệt nhạy cảm chỉ được thực hiện bởi tài khoản có role `Super Admin`:

- **Quản lý cài đặt hệ thống (Settings):** Chỉnh sửa phí ship, thuế, phí gói quà, v.v.
- **Quản lý nhân sự (Admins):** Thêm, sửa, xóa hoặc đổi trạng thái các tài khoản Admin khác.
- **Truy cập Audit Logs:** Xem toàn bộ lịch sử thao tác của các nhân viên khác.
- **Seed Permissions:** Khởi tạo danh sách quyền hạn mặc định cho hệ thống.
- **Quản lý Telegram Bot Token & Webhook:** Thay đổi token bot hoặc cấu hình webhook URL.

### 🤖 Telegram Bot Security & RBAC Engine

Hệ thống Bot Telegram điều hành được thiết kế với kiến trúc bảo mật đa tầng:

- **Timing-Safe Webhook Token**: Xác thực header `X-Telegram-Bot-Api-Secret-Token` bằng thuật toán so sánh an toàn `crypto.timingSafeEqual` để loại trừ hoàn toàn nguy cơ Timing Attack.
- **Idempotency & Replay Protection**: Webhook dùng Redis `SET NX` với TTL 7 ngày để deduplicate `update_id`. Route fail-closed nếu Redis không khả dụng; đây là chống xử lý trùng, không phải bảo đảm chống mọi dạng replay.
- **Dual-Layer Staff Authentication**:
  - Tầng 1: In-Memory Map cho tốc độ phản hồi mili-giây.
  - Tầng 2: MySQL persistence (`site_settings` key `telegram_session:<chatId>`) giúp duy trì phiên qua các đợt server restart.
  - Tự động kiểm tra trạng thái hoạt động (`is_active`) của tài khoản nhân viên trong cơ sở dữ liệu trên mỗi request.
  - Khóa tài khoản tạm thời (Lockout 15 phút) sau 5 lần nhập sai mật khẩu liên tiếp.
- **Telegram 2FA OTP**: Tích hợp xác thực 2 bước (TOTP RFC 6238 + Email OTP) với thời gian hết hạn 5 phút (lưu trong cả RAM và Redis).
- **5-Tier Dynamic RBAC Engine (`canExecuteCommand`)**:
  1. **Disabled Check**: Lệnh có `isEnabled === false` bị chặn ngay lập tức với thông báo bảo trì.
  2. **Public Bypass**: Lệnh cấu hình `allowedRoles: ['*']` cho phép tất cả người dùng trong whitelist truy cập.
  3. **Primary Owner Bypass**: Chủ sở hữu bot (chat ID đầu tiên hoặc env `TELEGRAM_CHAT_ID`) được toàn quyền sử dụng mọi lệnh.
  4. **Super Admin Bypass**: Tài khoản có role `super_admin` hoặc quyền wildcard `*` tự động vượt qua kiểm tra quyền.
  5. **Role & Permission Check**: So khớp vai trò của nhân viên với `allowedRoles` và quyền hạn chi tiết trong bảng `role_permissions` với `requiredPermissions`.
- **Security Audit Trigger**: Khi người dùng không có quyền cố tình gọi lệnh, hệ thống lập tức từ chối và ghi nhật ký kiểm toán với mã hành động `TELEGRAM_COMMAND_UNAUTHORIZED`.

---

## 🛡️ Data Protection

### Data Protection (Dữ liệu cá nhân)

- **PII Encryption**: Các cột nhạy cảm (`email_encrypted`, `phone_encrypted`, `address_encrypted`) được mã hóa bằng **AES-256-GCM** ở tầng ứng dụng trước khi lưu vào DB.
- **Gift Card Security**:
  - Mã PIN được băm một chiều bằng **Bcrypt (salt rounds: 10)**, ngăn chặn việc rò rỉ hoặc đảo ngược mã PIN kể cả khi cơ sở dữ liệu bị lộ.
  - Số thẻ (Card Number) lưu dưới 3 dạng:
    - **Blind Index Hash (HMAC-SHA256)**: tra cứu thẻ an toàn khi khách hàng nhập thẻ ở checkout/verify.
    - **Last 4 digits**: hiển thị công khai trên giao diện người dùng và quản trị.
    - **Encrypted Card Number (AES-256-GCM)**: lưu trữ mã hóa riêng biệt, chỉ giải mã khi quản trị viên có quyền `read:gift_cards` tra cứu hỗ trợ và mọi thao tác đều ghi `admin_audit_logs`.
  - **Policy**: Mã PIN là bí mật của khách hàng và không thể khôi phục trực tiếp. Quản trị viên chỉ có thể cấp lại thẻ mới hoặc hủy thẻ cũ dựa trên bằng chứng thanh toán hợp lệ (Proof of Purchase).

### Encryption at Rest

| Data            | Method                       | Details                                                                       |
| --------------- | ---------------------------- | ----------------------------------------------------------------------------- |
| Passwords       | **Bcrypt** (salt rounds: 10) | One-way hash                                                                  |
| Gift Card PINs  | **Bcrypt**                   | One-way hash (High security, prevents internal PIN theft)                     |
| Email addresses | **AES-256-GCM**              | PII Protection: stored in `email_encrypted` columns, raw columns masked `***` |
| Phone numbers   | **AES-256-GCM**              | PII Protection: stored in `phone_encrypted` columns, raw columns masked `***` |
| Addresses       | **AES-256-GCM**              | PII Protection: stored in `address_line_encrypted` and address snapshots      |

### Double Column Encryption Strategy

Để đảm bảo an toàn tối đa cho dữ liệu PII (Personally Identifiable Information), hệ thống áp dụng chiến lược **Double Column**:

1. **Dữ liệu thật**: Được mã hóa bằng `AES-256-GCM` (Authenticated Encryption) và lưu vào các cột riêng biệt có postfix `_encrypted` (ví dụ: `phone_encrypted`).
2. **Cột hiển thị (Masked)**: Các cột nguyên bản (ví dụ: `phone`) sẽ được dập nhãn `***`. Điều này ngăn chặn việc dữ liệu nhạy cảm vô tình bị leak ra Logs hoặc giao diện nếu Developer quên che giấu.
3. **Decryption on Demand**: Dữ liệu chỉ được giải mã tại tầng [Repository](src/lib/db/repositories/) khi thực sự cần xử lý.

### Encryption Error Handling

- `encrypt()` → **Throw error** nếu thất bại (không bao giờ lưu plaintext)
- `decrypt()` → Return plaintext fallback nếu thất bại (backward compatibility với data cũ hoặc dữ liệu không chứa định dạng mã hóa `IV:AUTH_TAG:DATA`)

---

## 🚧 Input Validation

### Registration

| Field              | Validation                       | After Audit |
| ------------------ | -------------------------------- | ----------- |
| email              | Required, regex format check     | ✅ Fixed    |
| password           | Required, min 6 characters       | ✅ Fixed    |
| firstName/lastName | Strip HTML tags (XSS prevention) | ✅ Fixed    |

### API-level & Database-level Validations

- **Numeric ranges**: Giá không âm.
- **Strict Negative Inventory Protection**: Database schema thực thi cứng `CHECK (quantity >= 0)` trên bảng `inventory` để ngăn chặn chênh lệch giữa các Race Conditions mua hàng.
- **Status whitelists**: Order status, Review status chỉ chấp nhận giá trị hợp lệ.
- **Ownership checks**: Mỗi resource kiểm tra thuộc về user hiện tại (IDOR prevention).
- **SQL Parameterization**: 100% queries sử dụng parameterized statements.
- **Database Safety Triggers & Constraints**:
  - `trg_inventory_before_insert/update`: Đảm bảo `quantity >= 0` và `reserved <= quantity`.
  - **Foreign Key Constraints**: Toàn bộ hệ thống DB được ràng buộc bởi khóa ngoại cấp độ Database (`.references()`), ngăn chặn tình trạng dữ liệu "mồ côi" (orphaned data).
- **Zod Schema Validation**: Sử dụng `zod` để validate toàn bộ cấu trúc dữ liệu đầu vào (Request Body) tại các API quan trọng (Đặt hàng, Thanh toán), ngăn chặn payload không hợp lệ hoặc chứa mã độc.
- **Code Quality & Reliability**: Đạt 100% ESLint compliance, quy chuẩn hóa `const` cho toàn bộ logic nghiệp vụ, giảm thiểu rủi ro lỗi gán biến và side-effects ngoài ý muốn.

### IDOR Prevention (Phase 63.2)

| Resource                | Protection                                                                    |
| ----------------------- | ----------------------------------------------------------------------------- |
| Cart Items (PUT/DELETE) | `cart_items JOIN carts WHERE c.user_id = ?` — kiểm tra ownership tại database |
| Orders (GET/PUT/DELETE) | `order.user_id === session.userId`                                            |
| Review Purchase Check   | Session-based `userId` (không nhận từ query param)                            |
| Promo Code History      | Non-admin chỉ xem lịch sử của mình, admin có full access                      |

---

## 🔒 Request Security

### CSRF Protection (Enterprise Target Strict Match)

- Origin/Host matching tuyệt đối 100% (`===`) cho mutating requests (POST, PUT, PATCH, DELETE)
- Loại bỏ các ngoại lệ lách luật bằng Header `X-Requested-With`. Origin phải trùng khớp hoàn toàn trên Production.
- Đi kèm bảo mật SameSite Cookie.

### Response Standardization (`ResponseWrapper`)

Toàn bộ hệ thống API sử dụng một lớp bao bọc duy nhất `ResponseWrapper` để đảm bảo:

- **Consistent Structure:** Mọi phản hồi đều cùng một định dạng (JSON).
- **Safe Error Handling:** Không rò rỉ stack trace khi xảy ra lỗi server (500). Tự động log lỗi vào hệ thống log tập trung (Pino/Sentry).
- **Standardized Status Codes:** Tuân thủ chuẩn 401 (Unauthorized), 403 (Forbidden), 429 (Rate Limit) cho mọi module.

### Rate Limiting

| Endpoint Group          | Limit        | Window   |
| ----------------------- | ------------ | -------- |
| Auth (login/register)   | 5 requests   | 1 minute |
| General API             | 100 requests | 1 minute |
| Payment                 | 10 requests  | 1 minute |
| Forgot Password         | 3 requests   | 1 minute |
| Newsletter Subscribe    | 5 requests   | 1 minute |
| Gift Card Check Balance | 10 requests  | 1 minute |
| Cart Gift Card Check    | Rate limited | Per IP   |
| Telegram Webhook        | 120 requests | 1 minute |

Implementation: **100% Redis-backed sliding window**. Không còn phụ thuộc vào bảng `rate_limits` của MySQL để đạt tốc độ xử lý lớn nhất.

- **Fail-Closed**: Với các tag nhạy cảm (`auth`, `admin`, `payment`), hệ thống sẽ **chặn** request nếu Redis lỗi.
- **Fail-Open**: Với các API thông thường (GET products), hệ thống sẽ cho phép đi qua.

### Security Headers (Anti-Spectre & XSS Hardened)

```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://maps.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://maps.googleapis.com https://api.toanstore.com; object-src 'none'; frame-ancestors 'none'; ...
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(self)
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: credentialless
Cross-Origin-Resource-Policy: same-origin
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload (prod only)
```

---

## 💰 Business Logic Security

### Price Guard

- Server-side price calculation cho mọi đơn hàng
- Không tin tưởng giá từ client
- Membership discount tính ở server

### Order State Machine

- Centralized transition rules trong `src/lib/order-logic.ts`
- Validate mọi transition trước khi thực hiện
- Không cho phép quay về trạng thái trước (ngoại trừ `cancelled`)
- Terminal states: `cancelled`, `refunded` — không thể thay đổi

### Payment IPN Security

- **VNPay**: Verify checksum bằng `vnp_SecureHash`
- **MoMo**: Verify signature bằng HMAC SHA256
- **Atomicity**: Cả VNPay và MoMo IPN đều được bọc trong **Database Transaction**.
- **Idempotency**: Sử dụng `FOR UPDATE` (Pessimistic Locking) để kiểm tra `transactions.status` trước khi xử lý, ngăn chặn race condition.
- **Amount Verification**: So sánh số tiền IPN với đơn hàng

### Stock Integrity & Distributed Locking

- **Pessimistic Locking**: `SELECT ... FOR UPDATE` cho stock operations trong nội bộ single-instance.
- **Distributed Redlock (Redis)**: Sử dụng thuật toán Redlock (`src/lib/inventory/redlock.ts`) với khóa phân tán Redis multi-instance, ngăn chặn triệt để tình trạng oversell khi chạy multi-replica/cluster trong các đợt Flash Sales lưu lượng cực cao.
- **Reservation System**: Stock reserved khi đặt hàng, finalized khi thanh toán.
- **Auto-release**: CRON job cleanup expired reservations định kỳ.
- **Flash Sale Limits**: Per-user purchase limits enforced server-side.

### Payment Webhook Security (VNPay, MoMo & SePay)

- **VNPay**: Verify checksum bằng `vnp_SecureHash` SHA512.
- **MoMo**: Verify signature bằng HMAC SHA256.
- **SePay (VietQR / Bank Transfer)**: Xác thực API token secret qua Header `Authorization: Apikey ${SEPAY_API_KEY}`.
- **Atomicity**: Toàn bộ IPN và Webhooks được bọc trong **Database Transaction**.
- **Idempotency**: Sử dụng `FOR UPDATE` (Pessimistic Locking) và Redis NX key để kiểm tra duplicate transaction trước khi xử lý, loại bỏ race condition.
- **Amount Verification**: So sánh số tiền nhận được từ webhook với giá trị đơn hàng thực tế trong database trước khi cập nhật `payment_received`.

### Cryptographic Audit Integrity & Anti-Fraud

- **HMAC Audit Signature**: Mỗi bản ghi trong `admin_audit_logs` được ký số HMAC SHA256 (`src/lib/security/audit-signature.ts`). Bất kỳ hành vi chỉnh sửa trực tiếp nhật ký từ CSDL đều sẽ bị phát hiện khi đối soát chữ ký.
- **Device Fingerprinting**: Định danh thiết bị người dùng qua bộ utility an toàn (`src/lib/security/device-fingerprint.ts`), phát hiện hành vi spam mã giảm giá hoặc tạo nhiều tài khoản giả mạo từ cùng một thiết bị.
- **PII Masking & Privacy Guard**: Tự động lọc và che thông tin nhạy cảm (SĐT, Email, CCCD, Token) trước khi đẩy vào hệ thống log tập trung (Pino/Sentry).

### Point Redemption Transaction Security

- **DB Transaction + Pessimistic Locking**: Đổi điểm sử dụng `SELECT FOR UPDATE` trên cả bảng `users` và `vouchers` để ngăn Race Condition (2 request đồng thời trừ điểm).
- **Validate**: voucherId phải là số nguyên dương, user không bị banned/xóa mềm.
- **Atomic Operations**: Trừ điểm → Ghi log → Gán voucher trong cùng 1 transaction (commit hoặc rollback toàn bộ).

### Bulk Import Security

- **File Size Limit**: Tối đa 5MB, chỉ chấp nhận `.xlsx/.xls/.csv`.
- **Row Limit**: Tối đa 500 sản phẩm/lần import.
- **Data Validation**: Giá không âm, tên tối đa 500 ký tự, tự sinh slug/SKU an toàn.
- **Audit Trail**: Ghi nhận Admin nào import, số lượng, tên file vào `admin_audit_logs`.

### Author Profile Privacy

- API công khai chỉ trả về `full_name`, `username`, `avatar_url`, `bio`, `role`.
- **Không bao giờ** trả về `email`, `password` hoặc bất kỳ thông tin nhạy cảm nào của Admin.

---

## 🔍 Audit Trail

### Admin Activity Logs

Mọi hành động admin được ghi nhận:

- Order status changes
- User ban/unban
- Product CRUD
- Flash Sale management
- Settings changes

### Inventory Logs

Mọi thay đổi tồn kho được ghi nhận:

- `reserve`: Đặt chỗ khi tạo đơn
- `finalize`: Xác nhận khi thanh toán
- `release`: Hồi kho khi hủy/hoàn trả
- `manual`: Admin chỉnh tay

### Search Analytics Tracking

- **IP-based Audit**: Mọi lượt tìm kiếm từ khách hàng đều được ghi lại địa chỉ IP thực thông qua cơ chế `getClientIp()`. Điều này giúp phát hiện và ngăn chặn các cuộc tấn công rải thảm (Search Flooring) hoặc thu thập dữ liệu trái phép (Scraping).

---

## 🛡️ Active Defense & Redis Auto-Ban Architecture

Một số API validation và rate-limit path có cơ chế ghi nhận payload không hợp lệ và chặn IP qua Redis. Phạm vi phụ thuộc route/wrapper; không nên coi đây là bảo vệ toàn bộ API hoặc cam kết hiệu năng:

```
[ Request từ Client ]
         │
         ▼
[ withErrorBoundary Wrapper ] ──> Kiểm tra ban/rate-limit qua Redis (nếu được áp dụng)
         │                         ├── Bị cấm ──> HTTP 403 (IP_TEMPORARILY_BANNED)
         │                         └── Hợp lệ
         ▼
[ Zod Schema .strict() ] ────────> Bắt các trường thừa (is_admin, role, points)
         │                         ├── Phát hiện lạ ──> Ghi nhận `recordThreat(ip)`
         │                                              - Đạt 5 lần / 10 phút:
         │                                                Tự động BAN IP 30 phút trên Redis!
         │                                              - Ghi Security Log vào MySQL
         │                                              - Trả về HTTP 400 Bad Request
         └── Payload hợp lệ
         │
         ▼
[ Xử lý nghiệp vụ chính ]
```

### 1. Zod Schema Strict Mode

- Mọi schema người dùng (`RegisterSchema`, `LoginSchema`, `UpdateProfileSchema`,...) đều được kích hoạt `.strict()`.
- Ngăn chặn triệt để hành vi quét lỗ hổng (Scanning / Reconnaissance) và tấn công gán trường hàng loạt (Mass Assignment).

### 2. Thuật toán Tích lũy Mối đe dọa (Threat Accumulation)

- Khi phát hiện `unrecognized_keys`, hàm `handleApiError` tự động kích hoạt `RedisRateLimiter.recordThreat(ip)`.
- Bộ đếm sử dụng Redis key `threat_count:{ip}` với TTL trượt 10 phút.
- Ngưỡng kích hoạt: **5 lần vi phạm trong 10 phút** $\rightarrow$ Hệ thống lập tức tạo key `banned_ip:{ip}` với TTL **1,800 giây (30 phút)**.

### 3. Chặn request

- Các route được bọc trong wrapper tương ứng có thể kiểm tra trạng thái IP trước khi chạy nghiệp vụ.
- Không có benchmark hiện hành chứng minh độ trễ `<1ms`; cần đo trên môi trường và tải mục tiêu.

### 4. Phân tách Log Kiểm toán An toàn (Zero FK Conflict)

- Do cột `admin_user_id` trong `admin_activity_logs` là `bigint unsigned` ràng buộc khóa ngoại tới `admin_users.id`, các log xâm nhập của khách vãng lai hoặc bot dò quét được phân tuyến riêng vào bảng `security_logs`.
- Đảm bảo CSDL không bao giờ bị sập hoặc dính lỗi `ER_NO_REFERENCED_ROW_2`.

---

## ⚠️ Known Limitations

Các trạng thái trong bảng bên dưới là ghi chú lịch sử, không phải kết quả kiểm thử production hiện tại. Xem [Audit Status](AUDIT-STATUS-2026-11-17.md) để biết điều kiện xác minh và rủi ro còn mở.

| Issue                    | Severity | Status   | Description                                              |
| ------------------------ | -------- | -------- | -------------------------------------------------------- |
| Rate Limit Fail-Open     | MEDIUM   | ✅ Fixed | Đã chuyển sang Fail-Closed cho auth/payment/admin        |
| Cart Dual-Purpose POST   | MEDIUM   | Known    | POST `/api/cart` xử lý cả add-to-cart và gift card check |
| Orders JS Pagination     | MEDIUM   | ✅ Fixed | Đã chuyển sang SQL LIMIT/OFFSET để tối ưu memory         |
| Review ORDER BY          | LOW      | ✅ Fixed | Đã sử dụng whitelist mapping toàn bộ                     |
| CSRF Dev Mode            | LOW      | Known    | CSRF protection disabled trong development               |
| Debug Sentry Open        | HIGH     | ✅ Fixed | Đã thêm `checkAdminAuth` — chỉ admin truy cập được       |
| Cron Auth Bypass         | HIGH     | ✅ Fixed | Đã đổi logic: reject nếu `CRON_SECRET` chưa cấu hình     |
| Newsletter No Rate Limit | MEDIUM   | ✅ Fixed | Thêm rate limit 5 req/60s                                |
| Gift Card Brute Force    | MEDIUM   | ✅ Fixed | Thêm rate limit 10 req/60s                               |
| Promo Codes Data Leak    | LOW      | ✅ Fixed | Giới hạn fields trả về (ẩn discount_value, usage_limit)  |

---

## 📞 Reporting Security Issues

Nếu phát hiện lỗ hổng bảo mật, vui lòng liên hệ trực tiếp qua email thay vì tạo public issue.
