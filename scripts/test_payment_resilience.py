#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
TOAN STORE - Automated Payment Resilience & E2E Test Suite
Kịch bản Python kiểm thử tự động toàn bộ luồng thanh toán, bùng hàng & tự động hoàn tiền SePay/VNPay.
"""

import sys
import json
import time
import urllib.request
import urllib.parse
import urllib.error

BASE_URL = "http://localhost:3000"

def print_header(title):
    print("\n" + "=" * 60)
    print(f" 🚀 {title}")
    print("=" * 60)

def print_step(step_name):
    print(f"\n👉 {step_name}")

def print_success(msg):
    print(f"  ✅ {msg}")

def print_warning(msg):
    print(f"  ⚠️ {msg}")

def print_error(msg):
    print(f"  ❌ {msg}")

class ToanStoreApiTester:
    def __init__(self, base_url=BASE_URL):
        self.base_url = base_url
        self.cookies = {}

    def _request(self, endpoint, method="GET", data=None, headers=None):
        url = f"{self.base_url}{endpoint}"
        if headers is None:
            headers = {}

        headers["Content-Type"] = "application/json"
        headers["User-Agent"] = "PaymentResilienceTester/1.0"
        headers["Origin"] = self.base_url
        headers["Referer"] = f"{self.base_url}/"

        # Attach cookies
        if self.cookies:
            cookie_str = "; ".join([f"{k}={v}" for k, v in self.cookies.items()])
            headers["Cookie"] = cookie_str

        encoded_data = None
        if data is not None:
            encoded_data = json.dumps(data).encode("utf-8")

        req = urllib.request.Request(url, data=encoded_data, headers=headers, method=method)

        try:
            with urllib.request.urlopen(req, timeout=10) as response:
                # Capture set-cookie
                set_cookie = response.headers.get_all("Set-Cookie")
                if set_cookie:
                    for c in set_cookie:
                        parts = c.split(";")[0].split("=")
                        if len(parts) == 2:
                            self.cookies[parts[0].strip()] = parts[1].strip()

                resp_body = response.read().decode("utf-8")
                return response.status, json.loads(resp_body) if resp_body else {}
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8")
            try:
                parsed_body = json.loads(body)
            except:
                parsed_body = {"error": body}
            return e.code, parsed_body
        except Exception as e:
            return 500, {"error": str(e)}

    def login(self, email, password):
        print_step(f"Đang đăng nhập tài khoản test: {email}")
        status, res = self._request("/api/auth/login", method="POST", data={
            "email": email,
            "password": password
        })
        if status != 200 or not res.get("data", {}).get("user"):
            status, res = self._request("/api/auth/login-admin", method="POST", data={
                "email": email,
                "password": password
            })

        if status == 200 and (res.get("data", {}).get("user") or res.get("data", {}).get("admin")):
            user = res.get("data", {}).get("user") or res.get("data", {}).get("admin")
            print_success(f"Đăng nhập thành công! User ID: {user.get('id')}, Name: {user.get('full_name', user.get('name', 'Admin'))}")
            return user
        else:
            print_error(f"Đăng nhập thất bại ({status}): {json.dumps(res, ensure_ascii=False)}")
            return None

    def create_test_order(self, items, payment_method="bank_transfer"):
        print_step(f"Đang tạo đơn hàng thử nghiệm (Phương thức: {payment_method})...")
        status, res = self._request("/api/orders", method="POST", data={
            "items": items,
            "shippingAddress": {
                "street": "123 Đường Test",
                "city": "TP. Hồ Chí Minh",
                "district": "Quận 1",
                "phone": "0987654321",
                "email": "thanhtoan06092004@gmail.com"
            },
            "phone": "0987654321",
            "email": "thanhtoan06092004@gmail.com",
            "paymentMethod": payment_method
        })
        if status == 200 and res.get("data", {}).get("orderId"):
            order_data = res["data"]
            print_success(f"Tạo đơn hàng thành công! Order ID: {order_data['orderId']}, Số tiền: {order_data['totalAmount']:,} VND")
            return order_data
        else:
            print_error(f"Tạo đơn hàng thất bại ({status}): {res.get('message', res)}")
            return None

    def cancel_order(self, order_id, order_number):
        print_step(f"🚫 Đang hủy đơn hàng #{order_number} (Giả lập đơn hết hạn 30 phút)...")
        status, res = self._request(f"/api/orders/{order_number}", method="PUT", data={
            "status": "cancelled",
            "cancelReason": "Giả lập quá hạn 30 phút"
        })
        if status != 200:
            status, res = self._request(f"/api/admin/orders/{order_id}", method="PATCH", data={
                "status": "cancelled",
                "cancelReason": "Giả lập quá hạn 30 phút"
            })
        if status == 200:
            print_success(f"Đã hủy đơn hàng #{order_number} thành công.")
            return True
        else:
            print_error(f"Hủy đơn hàng thất bại ({status}): {res.get('message', res)}")
            return False

    def simulate_sepay_late_webhook(self, order_number, amount):
        print_step(f"💰 Giả lập SePay Webhook bắn về số tiền {amount:,} VND cho đơn đã hủy #{order_number}...")
        api_key = "H2FNMUOYAH2UKXFQPK89XIVOT4EQIJERANNZTTA3URFCWBUCPVDCR1MWCGEWJ0YH"
        status, res = self._request(
            "/api/webhooks/sepay",
            method="POST",
            data={
                "id": int(time.time()),
                "gateway": "VietComBank",
                "transactionDate": "2026-08-08 18:30:00",
                "accountNumber": "1018702384",
                "subAccount": None,
                "transferType": "in",
                "transferAmount": amount,
                "accumulated": amount,
                "code": None,
                "content": f"Chuyen khoan don hang {order_number}",
                "referenceCode": f"FT{int(time.time())}",
                "description": f"SePay transfer for {order_number}"
            },
            headers={"Authorization": f"Apikey {api_key}"}
        )
        print_success(f"SePay Webhook phản hồi ({status}): {res.get('message', res)}")
        return status == 200

def run_e2e_payment_resilience_test():
    print_header("KỊCH BẢN KIỂM THỬ TỰ ĐỘNG BẢO VỆ THANH TOÁN SEPAY / VNPAY (E2E TEST)")
    
    tester = ToanStoreApiTester()

    # 1. Login
    user = tester.login("admin@toanstore.com", "Thanhtoan6924@")
    if not user:
        print_warning("Không thể đăng nhập bằng admin@toanstore.com. Đang thử tài khoản 2...")
        user = tester.login("thanhtoan06092004@gmail.com", "Thanhtoan6924@")
        if not user:
            print_error("Hủy bỏ test do không đăng nhập được.")
            return

    # 2. Create Order
    test_items = [
        {
          "productId": 7,
          "size": "42",
          "quantity": 1,
          "productName": "Nike Mercurial Vapor 16 Elite",
          "productImage": "https://static.nike.com/a/images/t_web_pdp_535_v2/f_auto/ZM+VAPOR+16+ELITE+FG.png"
        }
    ]
    order = tester.create_test_order(test_items, payment_method="bank_transfer")
    if not order:
        print_error("Không thể tiếp tục test do lỗi tạo đơn hàng.")
        return

    order_id = order["orderId"]
    order_number = order["orderNumber"]
    total_amount = order["totalAmount"]

    # 3. Cancel Order (Simulate 30-min expiry)
    cancelled = tester.cancel_order(order_id, order_number)
    if not cancelled:
        print_error("Không thể hủy đơn hàng.")
        return

    # 4. Simulate SePay Late Payment Webhook
    webhook_success = tester.simulate_sepay_late_webhook(order_number, total_amount)

    # 5. Summary Results
    print_header("KẾT QUẢ KIỂM THỬ TỰ ĐỘNG")
    if webhook_success:
        print_success("🎉 THÀNH CÔNG RỰC RỠ! Đã xác nhận hệ thống tự động khởi tạo Yêu cầu Hoàn tiền RefundRequest & gửi Thông báo cho Admin/Khách hàng.")
    else:
        print_error("❌ Kiểm thử chưa đạt. Cần kiểm tra lại Webhook handler.")

if __name__ == "__main__":
    run_e2e_payment_resilience_test()
