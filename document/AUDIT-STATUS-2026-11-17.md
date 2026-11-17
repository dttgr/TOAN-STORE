# Trạng thái kiểm tra kỹ thuật — 17/11/2026

Tài liệu này ghi lại những kiểm tra đã chạy trong workspace tại ngày nêu trên. Đây không phải chứng nhận bảo mật, kiểm thử tải, hay xác nhận hệ thống production.

## Kết quả đã xác minh

| Kiểm tra                          | Kết quả                                                                                                              |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `npm test -- --reporter=dot`      | 481 tests passed, 30 test files                                                                                      |
| `npx tsc --noEmit --pretty false` | Thành công                                                                                                           |
| `npm run lint`                    | Thành công                                                                                                           |
| `npm run security-test`           | Thành công; session verification passed                                                                              |
| `npm run build`                   | Thành công; Next.js tạo 227 trang. Trong lúc build có log Redis `ECONNREFUSED 127.0.0.1:6379`, nhưng build hoàn tất. |
| `docker compose config --quiet`   | Thành công                                                                                                           |
| `npx playwright test --list`      | Phát hiện 131 tests trong 5 files; đây chỉ là liệt kê, chưa chạy browser tests.                                      |

## Các điểm đã gia cố trong code

- Cron endpoints dùng chung helper xác thực secret, so sánh constant-time và từ chối khi chưa cấu hình secret.
- Telegram webhook kiểm tra payload, deduplicate `update_id` qua Redis với TTL 7 ngày, và fail-closed nếu Redis không khả dụng.
- VNPay reconciliation lưu mã giao dịch/thời điểm tạo để QueryDR, kiểm tra chữ ký, mã giao dịch và số tiền trước khi phân loại kết quả.
- Payment reconciliation không tự đánh dấu unpaid khi thiếu dữ liệu hoặc provider trả trạng thái không xác định.
- Container app khởi tạo quyền thư mục backup rồi hạ quyền chạy xuống user `nextjs`; Compose không còn cấu hình root MySQL host wildcard cho lần khởi tạo mới.
- Cấu hình Playwright chỉ nhận các file e2e, tránh nạp nhầm test Vitest.

## Giới hạn và việc còn cần xác minh

- Docker daemon không chạy trong lần kiểm tra này. Không xác minh được Docker image build, trạng thái container, database/Redis thực tế hay luồng E2E trên browser.
- Chưa chạy kiểm thử thanh toán với VNPay, MoMo hoặc SePay sandbox/live; các bài test provider là kiểm tra logic/chữ ký trong môi trường test.
- Giao dịch VNPay pending cũ không có `transactionCode` hoặc `vnp_CreateDate` sẽ không đủ dữ liệu để QueryDR tự đối soát. Cần xử lý thủ công hoặc bổ sung dữ liệu theo quy trình được phê duyệt.
- MoMo/ZaloPay chưa được cron reconciliation xác nhận là unpaid. Trạng thái không hỗ trợ/không xác định được giữ lại để điều tra, không tự hủy đơn.
- Thay đổi Compose chỉ áp dụng khi khởi tạo MySQL mới. Volume hiện có có thể vẫn giữ grants cũ như `root@'%'`; cần kiểm tra grants trên database hiện tại và thu hồi quyền từ xa không cần thiết sau khi xác nhận account vận hành.
- Thư mục/file backup được đổi quyền khi container khởi động. Chưa kiểm chứng hành vi ownership trên Docker Desktop bind mount của máy triển khai.
- Nếu secret thực từng xuất hiện trong Git history, phải rotate/revoke secret đó. Xóa hoặc che giá trị trong working tree không làm secret cũ mất hiệu lực hay biến mất khỏi commit history.

## Lệnh tái kiểm tra

```bash
npm test
npx tsc --noEmit --pretty false
npm run lint
npm run security-test
npm run build
docker compose config --quiet
npx playwright test --list
```

Chỉ chạy browser E2E sau khi các dependency cần thiết đã healthy. Không dùng database production để thử thanh toán, tạo đơn hoặc kiểm tra CRUD nếu chưa có dữ liệu/test account và quy trình dọn dẹp được xác nhận.
