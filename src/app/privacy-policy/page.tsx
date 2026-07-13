'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function PrivacyPolicyPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-6">
            {isEn ? 'Privacy Policy' : 'Chính Sách Bảo Mật'}
          </h1>

          <div className="bg-white rounded-lg p-8 shadow-sm space-y-6">
            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">
                {isEn ? '1. Information We Collect' : '1. Thông Tin Chúng Tôi Thu Thập'}
              </h2>
              <p className="text-gray-700 mb-4">
                {isEn
                  ? 'We collect the following information:'
                  : 'Chúng tôi thu thập các thông tin sau:'}
              </p>
              <ul className="space-y-2 text-gray-700">
                <li>
                  •{' '}
                  {isEn
                    ? 'Personal information: name, email, phone number, address'
                    : 'Thông tin cá nhân: tên, email, số điện thoại, địa chỉ'}
                </li>
                <li>
                  •{' '}
                  {isEn
                    ? 'Payment information: processed by secure payment partners'
                    : 'Thông tin thanh toán: được xử lý bởi các đối tác thanh toán an toàn'}
                </li>
                <li>
                  •{' '}
                  {isEn
                    ? 'Browsing information: cookies and analytics data'
                    : 'Thông tin duyệt web: cookies và dữ liệu phân tích'}
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">
                {isEn ? '2. How We Use Your Information' : '2. Cách Chúng Tôi Sử Dụng Thông Tin'}
              </h2>
              <ul className="space-y-2 text-gray-700">
                <li>
                  •{' '}
                  {isEn ? 'Process and deliver your orders' : 'Xử lý và giao hàng đơn hàng của bạn'}
                </li>
                <li>
                  •{' '}
                  {isEn
                    ? 'Improve our services and customer experience'
                    : 'Cải thiện dịch vụ và trải nghiệm khách hàng'}
                </li>
                <li>
                  •{' '}
                  {isEn
                    ? 'Send updates about products and promotions (with your consent)'
                    : 'Gửi thông tin về sản phẩm và khuyến mãi (nếu bạn đồng ý)'}
                </li>
                <li>
                  • {isEn ? 'Analyze and improve our website' : 'Phân tích và cải thiện website'}
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">
                {isEn ? '3. Information Security' : '3. Bảo Mật Thông Tin'}
              </h2>
              <p className="text-gray-700 leading-relaxed">
                {isEn
                  ? 'We use advanced security measures to protect your information. All data is encrypted and stored securely.'
                  : 'Chúng tôi sử dụng các biện pháp bảo mật tiên tiến để bảo vệ thông tin của bạn. Tất cả dữ liệu được mã hóa và lưu trữ an toàn.'}
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">
                {isEn ? '4. Information Sharing' : '4. Chia Sẻ Thông Tin'}
              </h2>
              <p className="text-gray-700 leading-relaxed">
                {isEn
                  ? 'We do not sell or rent your personal information. We only share information with partners necessary to provide services (such as shipping carriers, payment partners).'
                  : 'Chúng tôi không bán hoặc cho thuê thông tin cá nhân của bạn. Chúng tôi chỉ chia sẻ thông tin với các đối tác cần thiết để cung cấp dịch vụ (như đơn vị vận chuyển, đối tác thanh toán).'}
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">
                {isEn ? '5. Your Rights' : '5. Quyền Của Bạn'}
              </h2>
              <ul className="space-y-2 text-gray-700">
                <li>
                  •{' '}
                  {isEn
                    ? 'Access and edit your personal details'
                    : 'Truy cập và chỉnh sửa thông tin cá nhân'}
                </li>
                <li>• {isEn ? 'Request account deletion' : 'Yêu cầu xóa tài khoản'}</li>
                <li>• {isEn ? 'Opt out of marketing emails' : 'Từ chối nhận email marketing'}</li>
                <li>
                  • {isEn ? 'Request export of personal data' : 'Yêu cầu xuất dữ liệu cá nhân'}
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">
                {isEn ? '6. Cookies' : '6. Cookies'}
              </h2>
              <p className="text-gray-700 leading-relaxed">
                {isEn
                  ? 'We use cookies to improve your experience. You can disable cookies in your browser settings, but this may affect website functionality.'
                  : 'Chúng tôi sử dụng cookies để cải thiện trải nghiệm của bạn. Bạn có thể tắt cookies trong cài đặt trình duyệt, nhưng điều này có thể ảnh hưởng đến chức năng của website.'}
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-helvetica-medium mb-4">
                {isEn ? '7. Contact Us' : '7. Liên Hệ'}
              </h2>
              <p className="text-gray-700">
                {isEn ? (
                  <>
                    If you have any questions about our privacy policy, please{' '}
                    <a href="/help/contact" className="text-black underline">
                      contact us
                    </a>
                    .
                  </>
                ) : (
                  <>
                    Nếu bạn có câu hỏi về chính sách bảo mật, vui lòng{' '}
                    <a href="/help/contact" className="text-black underline">
                      liên hệ với chúng tôi
                    </a>
                    .
                  </>
                )}
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
