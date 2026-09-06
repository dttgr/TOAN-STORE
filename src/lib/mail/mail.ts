/**
 * Hệ thống Gửi Thư Điện Tử (SMTP Transport).
 * Sử dụng thư viện `nodemailer` để kết nối với SMTP server (như Gmail, SendGrid, Amazon SES)
 * Phụ trách hòm thư thông báo Đăng ký, Đặt hàng thành công, OTP Xác thực.
 */
import nodemailer from 'nodemailer';

import { getSettings } from '@/lib/db/settings';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

async function getTransporter() {
  const settings = await getSettings();

  const host = settings.smtp_host
    ? settings.smtp_host
    : process.env.SMTP_HOST
      ? process.env.SMTP_HOST
      : process.env.SPRING_MAIL_HOST
        ? process.env.SPRING_MAIL_HOST
        : 'smtp.gmail.com';
  const rawPort = settings.smtp_port
    ? settings.smtp_port
    : process.env.SMTP_PORT
      ? process.env.SMTP_PORT
      : process.env.SPRING_MAIL_PORT
        ? process.env.SPRING_MAIL_PORT
        : '587';
  const port = parseInt(String(rawPort));
  const user = settings.smtp_user
    ? settings.smtp_user
    : process.env.SMTP_USER
      ? process.env.SMTP_USER
      : process.env.MAIL_USERNAME
        ? process.env.MAIL_USERNAME
        : '';
  const pass = settings.smtp_pass
    ? settings.smtp_pass
    : process.env.SMTP_PASS
      ? process.env.SMTP_PASS
      : process.env.MAIL_PASSWORD
        ? process.env.MAIL_PASSWORD
        : '';

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });
}

const SMTP_FROM_DEFAULT = '"TOAN Store" <no-reply@toanstore.com>';

const BASE_STYLES = `
  body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
  table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
  img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; max-width: 100%; }
  body { width: 100% !important; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #09090b; margin: 0; padding: 0; background-color: #ffffff; }
  .wrapper { width: 100%; max-width: 600px; margin: 40px auto; border: 1px solid #e4e4e7; border-radius: 0.5rem; overflow: hidden; background-color: #ffffff; box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); box-sizing: border-box; }
  .header { background-color: #09090b; padding: 32px 24px; text-align: center; }
  .header h1, .header-title { color: #ffffff !important; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.025em; text-decoration: none; }
  
  /* Utility Classes (Tailwind-like) */
  .w-12 { width: 48px; }
  .h-12 { height: 48px; }
  .w-8 { width: 32px; }
  .h-8 { height: 32px; }
  .text-black { color: #000000; }
  .mx-auto { margin-left: auto; margin-right: auto; }
  .mb-4 { margin-bottom: 16px; }
  .flex { display: flex; }
  .items-center { align-items: center; }
  .justify-center { justify-content: center; }
  
  .content { padding: 32px 24px; box-sizing: border-box; max-width: 100%; }
  .content * { box-sizing: border-box; max-width: 100%; }
  .content p { font-size: 15px; line-height: 1.7; color: #18181b; }
  .box { background-color: #f4f4f5; padding: 24px; border-radius: 0.5rem; text-align: center; margin: 24px 0; border: 1px solid #e4e4e7; }
  .box h2 { color: #09090b; margin: 8px 0; font-size: 30px; font-weight: 700; letter-spacing: -0.025em; overflow-wrap: anywhere; word-break: break-word; }
  .box p { margin: 0; color: #3f3f46; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; }
  .btn-container { margin-top: 32px; text-align: center; }
  .btn { background-color: #18181b; color: #fafafa !important; padding: 12px 24px; text-decoration: none; border-radius: 0.375rem; font-weight: 600; font-size: 14px; display: inline-block; transition: background-color 0.2s; max-width: 100%; box-sizing: border-box; text-align: center; }
  .footer { background-color: #ffffff; padding: 24px; text-align: center; font-size: 13px; color: #52525b; border-top: 1px solid #e4e4e7; }
  .footer p { margin: 0; }
  .text-highlight { font-weight: 600; color: #18181b; }
  .note-box { background-color: #f4f4f5; padding: 16px; border-radius: 0.5rem; margin-top: 24px; border: 1px solid #e4e4e7; width: 100%; max-width: 100%; box-sizing: border-box; overflow-wrap: anywhere; word-break: break-word; }
  .note-title { margin: 0 0 8px; font-weight: 600; font-size: 14px; color: #09090b; }
  .note-list { margin: 0; padding-left: 20px; color: #27272a; font-size: 13px; }
  .note-list li { margin-bottom: 4px; }
  .fluid-table { width: 100% !important; max-width: 100% !important; }
  .signature-inner { width: 100% !important; max-width: 400px !important; }
  .break-word { overflow-wrap: anywhere; word-break: break-word; }
  .order-items-table { table-layout: fixed; }
  .order-product-cell { width: 58%; }
  .order-qty-cell { width: 14%; }
  .order-price-cell { width: 28%; }
  .metric-grid { width: 100%; table-layout: fixed; }
  .metric-cell { width: 50%; }
  .long-value { overflow-wrap: anywhere !important; word-break: break-word !important; word-break: break-all !important; }
  @media only screen and (max-width: 640px) {
    .wrapper { width: calc(100% - 24px) !important; max-width: calc(100% - 24px) !important; margin: 12px auto !important; border-radius: 8px !important; }
    .header-cell { padding: 26px 16px !important; }
    .header-title { font-size: 21px !important; line-height: 1.25 !important; }
    .content { padding: 24px 16px !important; }
    .content p { font-size: 14px !important; }
    .box { padding: 16px !important; margin: 18px 0 !important; }
    .box h2 { font-size: 26px !important; }
    .btn { display: block !important; width: 100% !important; padding: 14px 18px !important; }
    .footer { padding: 18px 14px !important; }
    .email-signature-table, .signature-inner { width: 100% !important; max-width: 100% !important; }
    .order-items-table th, .order-items-table td { padding: 9px 6px !important; font-size: 12px !important; line-height: 1.45 !important; }
    .order-product-cell { width: 56% !important; }
    .order-qty-cell { width: 12% !important; }
    .order-price-cell { width: 32% !important; }
    .mobile-stack { display: block !important; width: 100% !important; box-sizing: border-box !important; }
    .metric-cell { display: block !important; width: 100% !important; padding: 0 0 12px 0 !important; }
  }
`;

const ICON_URLS = {
  user: 'https://img.icons8.com/ios-filled/100/ffffff/user.png',
  check: 'https://img.icons8.com/ios-filled/100/ffffff/ok.png',
  lock: 'https://img.icons8.com/ios-filled/100/ffffff/lock.png',
  star: 'https://img.icons8.com/ios-filled/100/ffffff/star.png',
  truck: 'https://img.icons8.com/ios-filled/100/ffffff/delivery.png',
  alert: 'https://img.icons8.com/ios-filled/100/ffffff/shield.png',
  cart: 'https://img.icons8.com/ios-filled/100/ffffff/shopping-cart.png',
  cancel: 'https://img.icons8.com/ios-filled/100/ffffff/cancel.png',
  fire: 'https://img.icons8.com/ios-filled/100/ffffff/fire-element.png',
  box: 'https://img.icons8.com/ios-filled/100/ffffff/box.png',
  bell: 'https://img.icons8.com/ios-filled/100/ffffff/appointment-reminders.png',
};

/**
 * Trình bao bọc khung Giao diện HTML chung (Wrapper) cho tất cả Email.
 * Đảm bảo mọi Email hệ thống gửi ra đều có Logo, Header, Footer theo CSS chuẩn của Brand.
 * Sử dụng CSS Inline để không bị ứng dụng Gmail/Outlook trên điện thoại tự ý cắt mất style.
 */
export function wrapEmailHtml(
  title: string,
  iconName: keyof typeof ICON_URLS,
  bodyContent: string
) {
  const iconUrl = ICON_URLS[iconName] ? ICON_URLS[iconName] : ICON_URLS.user;
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta name="x-apple-disable-message-reformatting">
      <style>${BASE_STYLES}</style>
    </head>
    <body style="margin: 0; padding: 0; width: 100%; background-color: #ffffff; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%;">
      <center style="width: 100%; background-color: #ffffff;">
      <div class="wrapper" style="width: 100%; max-width: 600px; margin: 40px auto; border: 1px solid #e4e4e7; border-radius: 8px; overflow: hidden; background-color: #ffffff; box-sizing: border-box;">
        <table class="header fluid-table" width="100%" border="0" cellspacing="0" cellpadding="0" bgcolor="#09090b" style="width: 100%; max-width: 100%; background-color: #09090b; border-collapse: collapse; table-layout: fixed;">
          <tr>
            <td class="header-cell" align="center" style="padding: 32px 24px; background-color: #09090b;">
              <img src="${iconUrl}" width="48" height="48" alt="${iconName}" style="display: block; margin-bottom: 12px;">
              <h1 class="header-title" style="margin: 0; color: #ffffff !important; font-size: 24px; line-height: 1.3; font-weight: 700; font-family: Arial, sans-serif; text-decoration: none;">${title}</h1>
            </td>
          </tr>
        </table>
        <div class="content">
          ${bodyContent}
          <div style="margin-top: 40px; border-top: 1px solid #e4e4e7; padding-top: 24px; text-align: left;">
            <style>
                .email-signature-table * {
                    font-family: Arial, sans-serif;
                    font-size: 13px;
                    color: #18181b;
                }
                .email-signature-table a {
                    text-decoration: none !important;
                    color: #18181b;
                }
                .email-signature-table,
                .email-signature-table th,
                .email-signature-table td {
                    border: none;
                }
            </style>
            <table class="email-signature-table fluid-table" width="100%" style="width: 100%; max-width: 100%; direction: ltr; border-collapse: collapse; border: none;">
                <tbody><tr>
                    <td style="border: none;">
                        <table class="signature-inner fluid-table" width="400" style="width: 100%; max-width: 400px; border-collapse: collapse; border: none;">
                            <!-- Header Section -->
                            <tbody><tr>
                                <td style="padding-bottom: 4px; text-align: left; font-weight: bold; color: #09090b; font-size: 15px; border: none;">
                                    Đội ngũ Chăm sóc Khách hàng
                                </td>
                            </tr>
                            <tr>
                                <td style="padding-bottom: 2px; text-align: left; color: #71717a; font-size: 12px; border: none;">
                                    <a href="__STORE_URL__" target="_blank" style="text-decoration: none; color: #18181b; font-weight: bold;">TOAN STORE</a> • Thương Hiệu Thể Thao Hàng Đầu
                                </td>
                            </tr>
                            <tr>
                                <td style="border-top: 1px solid #18181b; padding: 12px 0 8px; border-bottom: none; border-left: none; border-right: none;">
                                    <!-- Contact Info Table -->
                                    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="border-collapse: collapse; border: none;">
                                        <tbody><tr>
                                            <td class="break-word" style="padding-bottom: 6px; border: none; overflow-wrap: anywhere; word-break: break-word;">
                                                <a href="mailto:__STORE_EMAIL__" target="_blank" style="text-decoration: none; color: #18181b;">
                                                    <span style="display: inline-block; width: 18px; height: 18px; border-radius: 50%; background-color: #18181b; text-align: center; line-height: 18px; vertical-align: middle; margin-right: 6px;">
                                                        <img style="border: 0px; width: 10px; height: 10px; vertical-align: middle; display: inline-block; margin-top: -2px;" src="https://img.icons8.com/ios-filled/50/ffffff/mail.png" width="10" height="10" border="0" alt="Email">
                                                    </span>
                                                    __STORE_EMAIL__
                                                </a>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td style="padding-bottom: 6px; border: none;">
                                                <a href="tel:__STORE_PHONE__" target="_blank" style="text-decoration: none; color: #18181b;">
                                                    <span style="display: inline-block; width: 18px; height: 18px; border-radius: 50%; background-color: #18181b; text-align: center; line-height: 18px; vertical-align: middle; margin-right: 6px;">
                                                        <img style="border: 0px; width: 10px; height: 10px; vertical-align: middle; display: inline-block; margin-top: -2px;" src="https://img.icons8.com/ios-filled/50/ffffff/phone.png" width="10" height="10" border="0" alt="Phone">
                                                    </span>
                                                    Hotline: __STORE_PHONE__
                                                </a>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td class="break-word" style="padding-bottom: 6px; border: none; color: #18181b; overflow-wrap: anywhere; word-break: break-word;">
                                                <a href="__STORE_URL__/store" target="_blank" style="text-decoration: none; color: #18181b;">
                                                    <span style="display: inline-block; width: 18px; height: 18px; border-radius: 50%; background-color: #18181b; text-align: center; line-height: 18px; vertical-align: middle; margin-right: 6px;">
                                                        <img style="border: 0px; width: 10px; height: 10px; vertical-align: middle; display: inline-block; margin-top: -2px;" src="https://img.icons8.com/ios-filled/50/ffffff/home.png" width="10" height="10" border="0" alt="Address">
                                                    </span>
                                                    Hệ thống cửa hàng TOAN Store trên toàn quốc
                                                </a>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td class="break-word" style="padding-bottom: 6px; border: none; color: #18181b; overflow-wrap: anywhere; word-break: break-word;">
                                                <a href="__STORE_URL__" target="_blank" style="text-decoration: none; color: #18181b;">
                                                    <span style="display: inline-block; width: 18px; height: 18px; border-radius: 50%; background-color: #18181b; text-align: center; line-height: 18px; vertical-align: middle; margin-right: 6px;">
                                                        <img style="border: 0px; width: 10px; height: 10px; vertical-align: middle; display: inline-block; margin-top: -2px;" src="https://img.icons8.com/ios-filled/50/ffffff/globe.png" width="10" height="10" border="0" alt="Website">
                                                    </span>
                                                    Website: toanstore.com
                                                </a>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td style="padding-top: 6px; border: none;">
                                                <!-- Social Links -->
                                                <a href="__SOCIAL_FACEBOOK__" target="_blank" style="display: inline-block; margin-right: 12px; text-decoration: none; width: 28px; height: 28px; border-radius: 50%; background-color: #18181b; text-align: center; line-height: 28px; vertical-align: middle;">
                                                    <img src="https://img.icons8.com/ios-filled/50/ffffff/facebook-new.png" width="14" height="14" style="display: inline-block; vertical-align: middle; border: 0;" alt="Facebook">
                                                </a>
                                                <a href="__SOCIAL_INSTAGRAM__" target="_blank" style="display: inline-block; margin-right: 12px; text-decoration: none; width: 28px; height: 28px; border-radius: 50%; background-color: #18181b; text-align: center; line-height: 28px; vertical-align: middle;">
                                                    <img src="https://img.icons8.com/ios-filled/50/ffffff/instagram-new.png" width="14" height="14" style="display: inline-block; vertical-align: middle; border: 0;" alt="Instagram">
                                                </a>
                                                <a href="__SOCIAL_YOUTUBE__" target="_blank" style="display: inline-block; margin-right: 12px; text-decoration: none; width: 28px; height: 28px; border-radius: 50%; background-color: #18181b; text-align: center; line-height: 28px; vertical-align: middle;">
                                                    <img src="https://img.icons8.com/ios-filled/50/ffffff/youtube-play.png" width="14" height="14" style="display: inline-block; vertical-align: middle; border: 0;" alt="YouTube">
                                                </a>
                                                <a href="__SOCIAL_TWITTER__" target="_blank" style="display: inline-block; text-decoration: none; width: 28px; height: 28px; border-radius: 50%; background-color: #18181b; text-align: center; line-height: 28px; vertical-align: middle;">
                                                    <img src="https://img.icons8.com/ios-filled/50/ffffff/twitter.png" width="14" height="14" style="display: inline-block; vertical-align: middle; border: 0;" alt="Twitter">
                                                </a>
                                            </td>
                                        </tr>
                                    </tbody></table>
                                </td>
                            </tr>
                        </tbody></table>
                    </td>
                </tr>
            </tbody></table>
          </div>
        </div>
        <div class="footer" style="background-color: #f9f9f9; padding: 24px; text-align: center; font-size: 12px; color: #71717a; border-top: 1px solid #e4e4e7;">
          <p>© 2026 TOAN Store. All rights reserved.</p>
        </div>
      </div>
      </center>
    </body>
    </html>
  `;
}

export async function sendEmail({ to, subject, html }: EmailOptions) {
  const settings = await getSettings();
  const smtpFrom = settings.smtp_from
    ? settings.smtp_from
    : process.env.SMTP_FROM
      ? process.env.SMTP_FROM
      : SMTP_FROM_DEFAULT;
  const smtpUser = settings.smtp_user
    ? settings.smtp_user
    : process.env.SMTP_USER
      ? process.env.SMTP_USER
      : '';
  const smtpPass = settings.smtp_pass
    ? settings.smtp_pass
    : process.env.SMTP_PASS
      ? process.env.SMTP_PASS
      : '';

  // If credentials are missing, log and skip (for dev environment safety)
  if (!smtpUser || !smtpPass) {
    console.warn('⚠️ SMTP credentials missing. Email would have been sent to:', to);
    console.log('--- EMAIL PREVIEW ---');
    console.log('Subject:', subject);
    console.log('--- END PREVIEW ---');
    return false;
  }

  // Dynamically inject store settings into the email signature
  const storeEmail = settings.store_email ? settings.store_email : 'info@toanstore.com';
  const storePhone = settings.store_phone ? settings.store_phone : '0869426904';

  // Parse Social Links
  let facebook = 'https://facebook.com';
  let instagram = 'https://instagram.com';
  let youtube = 'https://youtube.com';
  let twitter = 'https://twitter.com';

  if (settings.facebook) facebook = settings.facebook;
  if (settings.instagram) instagram = settings.instagram;
  if (settings.youtube) youtube = settings.youtube;
  if (settings.twitter) twitter = settings.twitter;

  if (settings.social_links) {
    try {
      const socialObj =
        typeof settings.social_links === 'string'
          ? JSON.parse(settings.social_links)
          : settings.social_links;
      if (socialObj.facebook) facebook = socialObj.facebook;
      if (socialObj.instagram) instagram = socialObj.instagram;
      if (socialObj.youtube) youtube = socialObj.youtube;
      if (socialObj.twitter) twitter = socialObj.twitter;
    } catch (e) {
      // ignore
    }
  }

  const storeUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  const finalHtml = html
    .replaceAll('__STORE_EMAIL__', storeEmail)
    .replaceAll('__STORE_PHONE__', storePhone)
    .replaceAll('__STORE_URL__', storeUrl)
    .replaceAll('__SOCIAL_FACEBOOK__', facebook)
    .replaceAll('__SOCIAL_INSTAGRAM__', instagram)
    .replaceAll('__SOCIAL_YOUTUBE__', youtube)
    .replaceAll('__SOCIAL_TWITTER__', twitter);

  try {
    const transporter = await getTransporter();
    const info = await transporter.sendMail({
      from: smtpFrom,
      to,
      subject,
      html: finalHtml,
    });

    return true;
  } catch (error) {
    console.error('❌ Error sending email:', error);
    return false;
  }
}

export async function sendWelcomeEmail(to: string, name: string) {
  const subject = 'Welcome to TOAN Store!';
  const body = `
    <p>Xin chào&nbsp;<strong class="text-highlight">${name},</strong></p>
    <p>Cảm ơn bạn đã đăng ký tài khoản tại TOAN Store. Chúng tôi rất vui mừng khi có bạn đồng hành.</p>
    
    <div class="box" style="text-align: left; padding: 20px;">
      <p style="text-transform: none; font-size: 16px; color: #333;">Hãy bắt đầu khám phá những bộ sưu tập mới nhất và tận hưởng các ưu đãi dành riêng cho thành viên.</p>
    </div>
    
    <div class="btn-container">
      <a href="${process.env.NEXT_PUBLIC_APP_URL ? process.env.NEXT_PUBLIC_APP_URL : 'http://localhost:3000'}" class="btn">Mua sắm ngay</a>
    </div>
  `;
  return sendEmail({ to, subject, html: wrapEmailHtml('Chào mừng bạn mới', 'user', body) });
}

export async function sendOrderConfirmation(
  to: string,
  name: string,
  orderNumber: string,
  total: number
) {
  const subject = `Order Confirmation #${orderNumber}`;
  const body = `
    <p>Xin chào&nbsp;<strong class="text-highlight">${name},</strong></p>
    <p>Cảm ơn bạn đã đặt hàng! Đơn hàng <strong class="text-highlight">#${orderNumber}</strong> của bạn đã được ghi nhận thành công.</p>
    
    <div class="box">
      <p>Tổng thanh toán</p>
      <h2>${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(total)}</h2>
    </div>

    <p>Chúng tôi sẽ thông báo cho bạn ngay khi đơn hàng được gửi đi.</p>
    
    <div class="btn-container">
      <a href="${process.env.NEXT_PUBLIC_APP_URL ? process.env.NEXT_PUBLIC_APP_URL : 'http://localhost:3000'}/account/orders" class="btn">Chi tiết đơn hàng</a>
    </div>
  `;
  return sendEmail({ to, subject, html: wrapEmailHtml('Xác nhận đơn hàng', 'check', body) });
}

export async function sendPasswordResetEmail(to: string, name: string, token: string) {
  const resetLink = `${process.env.NEXT_PUBLIC_APP_URL ? process.env.NEXT_PUBLIC_APP_URL : 'http://localhost:3000'}/reset-password?token=${token}`;
  const subject = 'Đặt lại mật khẩu - TOAN Store';
  const body = `
    <p>Xin chào&nbsp;<strong class="text-highlight">${name},</strong></p>
    <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>
    
    <div class="btn-container">
      <a href="${resetLink}" class="btn">Đặt lại mật khẩu ngay</a>
    </div>
    
    <div class="note-box">
       <p class="note-title">Lưu ý quan trọng:</p>
       <ul class="note-list">
         <li>Link này chỉ có hiệu lực trong <strong>1 giờ</strong></li>
         <li>Nếu bạn không yêu cầu, vui lòng bỏ qua email này</li>
         <li>Tuyệt đối không chia sẻ link này với người khác</li>
       </ul>
    </div>
    
    <p style="margin-top: 20px; font-size: 13px; color: #999;">Hoặc copy link sau vào trình duyệt:<br>
    <span style="color: #666; word-break: break-all;">${resetLink}</span></p>
  `;
  return sendEmail({ to, subject, html: wrapEmailHtml('Đặt lại mật khẩu', 'lock', body) });
}

// Email thông báo nhận thanh toán
export async function sendPaymentReceivedEmail(
  to: string,
  name: string,
  orderNumber: string,
  amount: number
) {
  const subject = `Xác nhận thanh toán thành công cho đơn hàng #${orderNumber}`;
  const formattedAmount = new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);

  const body = `
    <p>Xin chào&nbsp;<strong class="text-highlight">${name},</strong></p>
    <p>Chúng tôi đã nhận được thanh toán cho đơn hàng <strong class="text-highlight">#${orderNumber}</strong> của bạn.</p>
    
    <div class="box">
      <p>Số tiền đã nhận</p>
      <h2>${formattedAmount}</h2>
    </div>

    <p>Đơn hàng đang được xử lý và sẽ sớm được gửi đi.</p>
    
    <div class="btn-container">
      <a href="${process.env.NEXT_PUBLIC_APP_URL ? process.env.NEXT_PUBLIC_APP_URL : 'http://localhost:3000'}/account/orders" class="btn">Xem đơn hàng</a>
    </div>
  `;
  return sendEmail({ to, subject, html: wrapEmailHtml('Thanh toán thành công', 'check', body) });
}

export async function sendVoucherReceivedEmail(
  to: string,
  name: string,
  code: string,
  value: number,
  discountType: string,
  minOrderValue: number | null
) {
  const subject = 'Bạn nhận được một Voucher mới từ TOAN Store';
  const formattedValue =
    discountType === 'percent'
      ? `${value}%`
      : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);

  const body = `
    <p>Xin chào&nbsp;<strong class="text-highlight">${name},</strong></p>
    <p>TOAN Store xin gửi tặng bạn một mã giảm giá đặc biệt:</p>
    
    <div class="box" style="border: 1px dashed #ccc;">
      <h2 class="break-word" style="font-size: 32px; letter-spacing: 2px; overflow-wrap: anywhere; word-break: break-word;">${code}</h2>
      <p style="text-transform: none; font-size: 18px; margin-top: 10px;">Giảm <strong>${formattedValue}</strong></p>
      ${minOrderValue ? `<p style="text-transform: none; font-size: 14px; color: #888; margin-top: 5px;">Đơn tối thiểu: ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(minOrderValue)}</p>` : ''}
    </div>

    <p>Hãy sử dụng mã này ở bước thanh toán nhé!</p>
    
    <div class="btn-container">
      <a href="${process.env.NEXT_PUBLIC_APP_URL ? process.env.NEXT_PUBLIC_APP_URL : 'http://localhost:3000'}" class="btn">Mua sắm ngay</a>
    </div>
    
    <p style="margin-top: 20px; font-size: 12px; color: #999; text-align: center;">Nếu bạn không mong đợi email này, vui lòng bỏ qua.</p>
  `;
  return sendEmail({
    to,
    subject,
    html: wrapEmailHtml('Quà tặng dành riêng cho bạn', 'star', body),
  });
}

export async function sendOrderShippedEmail(to: string, name: string, orderNumber: string) {
  const subject = `Đơn hàng #${orderNumber} đang được giao`;
  const body = `
    <p>Xin chào&nbsp;<strong class="text-highlight">${name},</strong></p>
    <p>Tin vui! Đơn hàng <strong class="text-highlight">#${orderNumber}</strong> của bạn đã được đóng gói và giao cho đơn vị vận chuyển.</p>
    
    <div class="box">
      <p style="text-transform: none; color: #555;">Đơn hàng sẽ sớm đến tay bạn trong thời gian tới.</p>
    </div>
    
    <div class="btn-container">
      <a href="${process.env.NEXT_PUBLIC_APP_URL ? process.env.NEXT_PUBLIC_APP_URL : 'http://localhost:3000'}/account/orders" class="btn">Theo dõi đơn hàng</a>
    </div>
  `;
  return sendEmail({ to, subject, html: wrapEmailHtml('Đơn hàng đang giao', 'truck', body) });
}

export async function sendTierUpgradeEmail(
  to: string,
  name: string,
  newTier: string,
  oldTier: string,
  totalPoints: number
) {
  const tierNames = {
    bronze: 'Đồng (Bronze)',
    silver: 'Bạc (Silver)',
    gold: 'Vàng (Gold)',
    platinum: 'Bạch Kim (Platinum)',
  };

  const displayNewTier = tierNames[newTier as keyof typeof tierNames]
    ? tierNames[newTier as keyof typeof tierNames]
    : newTier;
  const displayOldTier = tierNames[oldTier as keyof typeof tierNames]
    ? tierNames[oldTier as keyof typeof tierNames]
    : oldTier;

  let subjectText = `Chúc mừng bạn đã thăng hạng ${displayNewTier.toUpperCase()} tại TOAN Store!`;
  let bodyHtml = `
    <p>Xin chào&nbsp;<strong class="text-highlight">${name},</strong></p>
    <p>Chúc mừng bạn! Nhờ sự ủng hộ nhiệt tình của bạn, mức thẻ hội viên của bạn vừa được thăng hạng thành công.</p>
    
    <div class="box" style="border: 1px solid #eab308; background-color: #fefce8;">
      <h2 style="color: #ca8a04; font-size: 28px;">HẠNG ${displayNewTier.toUpperCase()}</h2>
      <p>Tổng điểm tích luỹ: <strong>${new Intl.NumberFormat('vi-VN').format(totalPoints)} điểm</strong></p>
    </div>

    <p style="margin-top: 16px;">Với hạng thẻ mới, bạn sẽ nhận được nhiều đặc quyền, ưu đãi chiết khấu và quà tặng độc quyền từ TOAN Store.</p>
    
    <div class="btn-container">
      <a href="${process.env.NEXT_PUBLIC_APP_URL ? process.env.NEXT_PUBLIC_APP_URL : 'http://localhost:3000'}/account/settings" class="btn">Khám phá Đặc quyền ngay</a>
    </div>
  `;

  try {
    const { db } = await import('@/lib/db/drizzle');
    const { emailTemplates } = await import('@/lib/db/schema');
    const { eq } = await import('drizzle-orm');

    const [dbTemplate] = await db
      .select()
      .from(emailTemplates)
      .where(eq(emailTemplates.slug, 'tier_upgrade'))
      .limit(1);

    if (dbTemplate) {
      const replacements: Record<string, string> = {
        customer_name: name,
        old_tier: displayOldTier.toUpperCase(),
        new_tier: displayNewTier.toUpperCase(),
        total_points: new Intl.NumberFormat('vi-VN').format(totalPoints),
      };

      let tSubject = dbTemplate.subject;
      let tBody = dbTemplate.htmlBody;

      for (const [k, v] of Object.entries(replacements)) {
        const regex = new RegExp(`{{${k}}}`, 'g');
        tSubject = tSubject.replace(regex, v);
        tBody = tBody.replace(regex, v);
      }

      subjectText = tSubject;
      bodyHtml = tBody;
    }
  } catch (error) {
    console.error('Failed to load tier_upgrade email template from DB, using fallback:', error);
  }

  return sendEmail({
    to,
    subject: subjectText,
    html: wrapEmailHtml('Thăng Hạng Thành Viên', 'star', bodyHtml),
  });
}

/**
 * Helper function to query custom HTML email template from MySQL `email_templates` table by slug,
 * perform dynamic variable replacement {{var}}, and return custom Subject & HTML Body.
 * If template doesn't exist in DB, falls back to standard default subject & body.
 */
export async function getDynamicEmailContent(
  slug: string,
  defaultSubject: string,
  defaultBody: string,
  replacements: Record<string, string>
) {
  let subject = defaultSubject;
  let bodyHtml = defaultBody;

  try {
    const { db } = await import('@/lib/db/drizzle');
    const { emailTemplates } = await import('@/lib/db/schema');
    const { eq } = await import('drizzle-orm');

    const [dbTemplate] = await db
      .select()
      .from(emailTemplates)
      .where(eq(emailTemplates.slug, slug))
      .limit(1);

    if (dbTemplate) {
      subject = dbTemplate.subject || defaultSubject;
      bodyHtml = dbTemplate.htmlBody || defaultBody;

      for (const [k, v] of Object.entries(replacements)) {
        const regex = new RegExp(`{{${k}}}`, 'g');
        subject = subject.replace(regex, v || '');
        bodyHtml = bodyHtml.replace(regex, v || '');
      }
    }
  } catch (error) {
    console.error(`Failed to load dynamic email template for ${slug}:`, error);
  }

  return { subject, bodyHtml };
}
