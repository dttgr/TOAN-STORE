import { db } from '@/lib/db/drizzle';
import { siteSettings } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export interface TelegramQuickButton {
  id: string;
  label: string;
  command: string;
  enabled: boolean;
}

export interface TelegramBotConfig {
  enabled: boolean;
  botToken: string;
  authorizedChatIds: string[];
  notifications: {
    newOrder: boolean;
    minOrderValueAlert: number;
    paymentReceived: boolean;
    lowStock: boolean;
    lowStockThreshold: number;
    returnExchange: boolean;
    refundRequest: boolean;
    negativeReview: boolean;
    securityAlert: boolean;
    dailyReport: boolean;
    dailyReportTime: string;
  };
  quickButtons: TelegramQuickButton[];
}

export const DEFAULT_QUICK_BUTTONS: TelegramQuickButton[] = [
  { id: 'revenue', label: '📊 Doanh Thu', command: '/baocao', enabled: true },
  { id: 'orders_recent', label: '🛒 5 Đơn Mới', command: '/order list', enabled: true },
  { id: 'inventory', label: '📦 Kho Hàng', command: '/kho', enabled: true },
  { id: 'stores', label: '🏪 Cửa Hàng', command: '/stores', enabled: true },
  { id: 'orders_pending', label: '⏳ Chờ Duyệt', command: '/order pending', enabled: true },
  { id: 'rma', label: '🔄 Đổi Trả RMA', command: '/rma', enabled: true },
  { id: 'top_users', label: '👥 Khách VIP', command: '/user top', enabled: true },
  { id: 'vouchers', label: '🎟️ Voucher', command: '/voucher', enabled: true },
  { id: 'support', label: '💬 Live Chat CSKH', command: '/support', enabled: true },
  { id: 'broadcast', label: '📢 Phát Broadcast', command: '/broadcast', enabled: true },
  { id: 'omni_47', label: '📚 47 Phân Hệ', command: '/pages', enabled: true },
  { id: 'menu', label: '🎛️ Menu Lệnh', command: '/menu', enabled: true },
];

export const DEFAULT_TELEGRAM_CONFIG: TelegramBotConfig = {
  enabled: true,
  botToken: process.env.TELEGRAM_BOT_TOKEN || '',
  authorizedChatIds: [process.env.TELEGRAM_CHAT_ID || ''].filter(Boolean),
  notifications: {
    newOrder: true,
    minOrderValueAlert: 0,
    paymentReceived: true,
    lowStock: true,
    lowStockThreshold: 5,
    returnExchange: true,
    refundRequest: true,
    negativeReview: true,
    securityAlert: true,
    dailyReport: true,
    dailyReportTime: '22:00',
  },
  quickButtons: DEFAULT_QUICK_BUTTONS,
};

const SETTING_KEY = 'telegram_bot_config';
let cachedConfig: TelegramBotConfig | null = null;
let cacheExpiry = 0;

/**
 * Lấy cấu hình Telegram Bot từ CSDL (kèm cache in-memory 15s)
 */
export async function getTelegramConfig(): Promise<TelegramBotConfig> {
  const now = Date.now();
  if (cachedConfig && now < cacheExpiry) {
    return cachedConfig;
  }

  try {
    const [row] = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, SETTING_KEY))
      .limit(1);

    if (row && row.value) {
      let parsed: any = row.value;
      if (typeof parsed === 'string') {
        try {
          parsed = JSON.parse(parsed);
          if (typeof parsed === 'string') {
            parsed = JSON.parse(parsed);
          }
        } catch {
          // ignore
        }
      }
      if (typeof parsed !== 'object' || parsed === null) {
        parsed = {};
      }

      const merged: TelegramBotConfig = {
        ...DEFAULT_TELEGRAM_CONFIG,
        ...parsed,
        botToken: parsed.botToken || process.env.TELEGRAM_BOT_TOKEN || '',
        authorizedChatIds:
          Array.isArray(parsed.authorizedChatIds) && parsed.authorizedChatIds.length > 0
            ? parsed.authorizedChatIds
            : [process.env.TELEGRAM_CHAT_ID || ''].filter(Boolean),
        notifications: {
          ...DEFAULT_TELEGRAM_CONFIG.notifications,
          ...(parsed.notifications || {}),
        },
        quickButtons:
          Array.isArray(parsed.quickButtons) && parsed.quickButtons.length > 0
            ? parsed.quickButtons
            : DEFAULT_QUICK_BUTTONS,
      };

      cachedConfig = merged;
      cacheExpiry = now + 15000;
      return merged;
    }
  } catch (err) {
    console.error('[Telegram Config] Error reading config from DB, fallback to default:', err);
  }

  cachedConfig = DEFAULT_TELEGRAM_CONFIG;
  cacheExpiry = now + 15000;
  return DEFAULT_TELEGRAM_CONFIG;
}

/**
 * Lưu cấu hình Telegram Bot vào CSDL
 */
export async function saveTelegramConfig(
  config: Partial<TelegramBotConfig>
): Promise<TelegramBotConfig> {
  const current = await getTelegramConfig();
  const updated: TelegramBotConfig = {
    ...current,
    ...config,
    notifications: {
      ...current.notifications,
      ...(config.notifications || {}),
    },
    quickButtons: config.quickButtons || current.quickButtons,
  };

  const [existing] = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, SETTING_KEY))
    .limit(1);

  if (existing) {
    await db
      .update(siteSettings)
      .set({
        value: updated as any,
        valueType: 'json',
        description: 'Cấu hình tích hợp và điều hành Telegram Bot',
        updatedAt: new Date(),
      })
      .where(eq(siteSettings.key, SETTING_KEY));
  } else {
    await db.insert(siteSettings).values({
      key: SETTING_KEY,
      value: updated as any,
      valueType: 'json',
      description: 'Cấu hình tích hợp và điều hành Telegram Bot',
    });
  }

  cachedConfig = updated;
  cacheExpiry = Date.now() + 15000;
  return updated;
}

/**
 * Hàm che giấu Token nhạy cảm khi trả về client
 */
export function maskToken(token?: string): string {
  if (!token) return '';
  if (token.length <= 10) return '******';
  return `${token.slice(0, 6)}...${token.slice(-4)}`;
}
