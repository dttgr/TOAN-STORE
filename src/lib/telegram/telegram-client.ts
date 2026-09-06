import https from 'node:https';
import dns from 'node:dns';
import { getTelegramConfig } from '@/lib/telegram/config';

// Ưu tiên IPv4 để tránh treo kết nối / timeout trong Docker container không có IPv6 gateway
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

// Shared Keep-Alive Agent để tái sử dụng kết nối TLS/TCP (giảm latency từ 1.8s xuống 0.2s)
const telegramHttpsAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 25,
  maxFreeSockets: 10,
  timeout: 65000,
});

export interface TelegramApiResponse<T = any> {
  ok: boolean;
  result?: T;
  description?: string;
  error_code?: number;
  parameters?: {
    migrate_to_chat_id?: number;
    retry_after?: number;
  };
}

let mockApiHandler: ((endpoint: string, payload?: any) => Promise<any>) | null = null;

export function setTelegramApiMock(
  mock: ((endpoint: string, payload?: any) => Promise<any>) | null
) {
  mockApiHandler = mock;
}

/**
 * Thực hiện một request HTTPS đơn lẻ tới Telegram API
 */
function makeSingleTelegramRequest<T = any>(
  token: string,
  endpoint: string,
  payload?: any,
  timeoutMs = 35000
): Promise<TelegramApiResponse<T>> {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  const path = `/bot${token}/${cleanEndpoint}`;

  return new Promise((resolve) => {
    const postData = payload !== undefined ? JSON.stringify(payload) : '';

    const req = https.request(
      {
        hostname: 'api.telegram.org',
        port: 443,
        path,
        method: payload !== undefined ? 'POST' : 'GET',
        agent: telegramHttpsAgent,
        headers: {
          'Content-Type': 'application/json',
          Connection: 'keep-alive',
          ...(postData ? { 'Content-Length': Buffer.byteLength(postData) } : {}),
        },
        timeout: timeoutMs,
      },
      (res) => {
        let rawBody = '';
        res.on('data', (chunk) => {
          rawBody += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(rawBody);
            resolve(parsed);
          } catch {
            resolve({
              ok: false,
              description: `Invalid JSON response: ${rawBody.slice(0, 100)}`,
            });
          }
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, description: 'Request timeout' });
    });

    req.on('error', (err) => {
      resolve({ ok: false, description: err.message });
    });

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

/**
 * Gọi Telegram Bot API với Keep-Alive Socket Pool và cơ chế tự động Retry (HTTP 429 & Network Error)
 */
export async function callTelegramApi<T = any>(
  endpoint: string,
  payload?: any,
  timeoutMs = 35000,
  maxRetries = 3
): Promise<TelegramApiResponse<T>> {
  if (mockApiHandler) {
    return mockApiHandler(endpoint, payload);
  }

  const config = await getTelegramConfig();
  const token = config.botToken || process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    return { ok: false, description: 'TELEGRAM_BOT_TOKEN not configured' };
  }

  let attempt = 0;
  while (attempt <= maxRetries) {
    const res = await makeSingleTelegramRequest<T>(token, endpoint, payload, timeoutMs);

    // Thành công
    if (res.ok) {
      return res;
    }

    // Xử lý Rate Limit từ Telegram (HTTP 429 Too Many Requests)
    if (res.error_code === 429 && attempt < maxRetries) {
      const retryAfterSec = res.parameters?.retry_after || Math.pow(2, attempt + 1);
      console.warn(
        `[Telegram API] 429 Too Many Requests on ${endpoint}. Retrying after ${retryAfterSec}s (Attempt ${attempt + 1}/${maxRetries})...`
      );
      await new Promise((r) => setTimeout(r, retryAfterSec * 1000));
      attempt++;
      continue;
    }

    // Xử lý lỗi kết nối tạm thời / timeout
    if (
      (res.description === 'Request timeout' || res.description?.includes('ECONNRESET')) &&
      attempt < maxRetries
    ) {
      const delayMs = Math.pow(2, attempt) * 500;
      console.warn(
        `[Telegram API] Network timeout on ${endpoint}. Retrying in ${delayMs}ms (Attempt ${attempt + 1}/${maxRetries})...`
      );
      await new Promise((r) => setTimeout(r, delayMs));
      attempt++;
      continue;
    }

    // Không thể retry hoặc lỗi khác (vd: 400 Bad Request)
    return res;
  }

  return { ok: false, description: 'Max retries exceeded' };
}

/**
 * Lấy thông tin trạng thái Webhook hiện tại từ Telegram
 */
export async function getWebhookInfo(): Promise<TelegramApiResponse<any>> {
  return callTelegramApi('getWebhookInfo', undefined, 10000);
}

/**
 * Đăng ký Webhook URL với Telegram kèm Secret Token chống giả mạo
 */
export async function setWebhook(
  url: string,
  secretToken?: string,
  options?: {
    drop_pending_updates?: boolean;
    allowed_updates?: string[];
    max_connections?: number;
  }
): Promise<TelegramApiResponse<any>> {
  const payload: any = {
    url,
    drop_pending_updates: options?.drop_pending_updates ?? false,
    allowed_updates: options?.allowed_updates ?? ['message', 'callback_query'],
    max_connections: options?.max_connections ?? 40,
  };

  if (secretToken) {
    payload.secret_token = secretToken;
  }

  return callTelegramApi('setWebhook', payload, 15000);
}

/**
 * Xóa Webhook hiện tại
 */
export async function deleteWebhook(dropPendingUpdates = false): Promise<TelegramApiResponse<any>> {
  return callTelegramApi('deleteWebhook', { drop_pending_updates: dropPendingUpdates }, 10000);
}

/**
 * Phản hồi tức thì cho nút bấm Callback Query
 * Xóa ngay biểu tượng đồng hồ xoay (spinner) trên giao diện Telegram (0ms delay)
 */
export async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string,
  showAlert = false
): Promise<boolean> {
  if (!callbackQueryId) return false;
  try {
    const res = await callTelegramApi(
      'answerCallbackQuery',
      {
        callback_query_id: callbackQueryId,
        text,
        show_alert: showAlert,
      },
      5000
    );
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Gửi hiệu ứng "Đang soạn tin nhắn..." (typing indicator)
 * Giúp người dùng nhận phản hồi tức thì khi thực hiện tác vụ nặng
 */
export function sendChatAction(
  chatId: string | number,
  action: 'typing' | 'upload_photo' | 'upload_document' = 'typing'
): void {
  callTelegramApi(
    'sendChatAction',
    {
      chat_id: chatId,
      action,
    },
    5000
  ).catch(() => {});
}
