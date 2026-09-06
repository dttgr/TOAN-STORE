import { Queue } from 'bullmq';
import redisConfiguration, { getRedis } from '@/lib/redis/redis';

// Define Event Types
export type EventType =
  | 'order.created'
  | 'order.updated'
  | 'order.cancelled'
  | 'order.paid'
  | 'inventory.adjusted'
  | 'user.registered'
  | 'tier.upgraded';

export interface AppEvent<T = any> {
  type: EventType;
  payload: T;
  timestamp: number;
}

class EventBus {
  private queue: Queue | null = null;
  private static instance: EventBus;

  private constructor() {}

  private getQueue() {
    if (!this.queue) {
      this.queue = new Queue('app-events', {
        connection: redisConfiguration,
      });
    }

    return this.queue;
  }

  public async close() {
    if (this.queue) {
      await this.queue.close();
      this.queue = null;
    }
  }

  public static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus();
    }
    return EventBus.instance;
  }

  /**
   * Publish an event to the queue for background processing
   * AND to Redis Pub/Sub for immediate Socket.io broadcasting
   */
  public async publish<T>(type: EventType, payload: T) {
    try {
      const event: AppEvent<T> = {
        type,
        payload,
        timestamp: Date.now(),
      };

      // 1. Async Processing (BullMQ)
      await this.getQueue().add(type, event, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: true,
      });

      // 2. Real-time Broadcasting (Redis Pub/Sub)
      const redis = getRedis();
      if (type.startsWith('order.') || type === 'tier.upgraded') {
        const userId = (payload as any).userId;
        await redis.publish(
          'live-notifications',
          JSON.stringify({
            type,
            userId,
            message: this.getEventMessage(type, payload),
            data: payload,
          })
        );
      } else if (type === 'inventory.adjusted') {
        await redis.publish('stock-updates', JSON.stringify(payload));
      }

      console.log(`📡 Event Published & Broadcasted: ${type}`);
    } catch (error) {
      console.error(`❌ Failed to publish event ${type}:`, error);
    }
  }

  private getEventMessage(type: EventType, payload: any): string {
    const lang = (payload as any)?.language || (payload as any)?.lang || 'vi';

    if (lang === 'en') {
      const statusMapEn: Record<string, string> = {
        pending: 'Pending',
        pending_payment_confirmation: 'Pending Payment Confirmation',
        payment_received: 'Payment Received',
        confirmed: 'Confirmed',
        processing: 'Processing',
        shipped: 'Shipped',
        delivered: 'Delivered',
        cancelled: 'Cancelled',
        refunded: 'Refunded',
      };
      const tierMapEn: Record<string, string> = {
        bronze: 'Bronze',
        silver: 'Silver',
        gold: 'Gold',
        platinum: 'Platinum',
        diamond: 'Diamond',
      };

      switch (type) {
        case 'order.created':
          return `New order #${payload.orderNumber} has been placed successfully.`;
        case 'order.updated': {
          const rawStatus = String(payload.newStatus || '').toLowerCase();
          const st = statusMapEn[rawStatus] || payload.newStatus;
          return `Order #${payload.orderNumber} status has changed to ${st}.`;
        }
        case 'order.cancelled':
          return `Order #${payload.orderNumber} has been cancelled.`;
        case 'order.paid':
          return `Order #${payload.orderNumber} has been paid successfully.`;
        case 'tier.upgraded': {
          const rawTier = String(payload.newTier || '').toLowerCase();
          const tr = tierMapEn[rawTier] || payload.newTier;
          return `Congratulations! You have reached ${tr} tier.`;
        }
        default:
          return 'New system notification.';
      }
    }

    const statusMapVi: Record<string, string> = {
      pending: 'chờ xử lý',
      pending_payment_confirmation: 'chờ xác nhận thanh toán',
      payment_received: 'đã nhận thanh toán',
      confirmed: 'đã xác nhận',
      processing: 'đang xử lý và đóng gói',
      shipped: 'đang giao hàng',
      delivered: 'đã giao thành công',
      cancelled: 'đã hủy',
      refunded: 'đã hoàn tiền',
    };
    const tierMapVi: Record<string, string> = {
      bronze: 'Đồng',
      silver: 'Bạc',
      gold: 'Vàng',
      platinum: 'Bạch Kim',
      diamond: 'Kim Cương',
    };

    switch (type) {
      case 'order.created':
        return `Đơn hàng mới #${payload.orderNumber} đã được tạo thành công.`;
      case 'order.updated': {
        const rawStatus = String(payload.newStatus || '').toLowerCase();
        const st = statusMapVi[rawStatus] || payload.newStatus;
        return `Đơn hàng #${payload.orderNumber} đã chuyển sang trạng thái ${st}.`;
      }
      case 'order.cancelled':
        return `Đơn hàng #${payload.orderNumber} đã bị hủy.`;
      case 'order.paid':
        return `Đơn hàng #${payload.orderNumber} đã được thanh toán thành công.`;
      case 'tier.upgraded': {
        const rawTier = String(payload.newTier || '').toLowerCase();
        const tr = tierMapVi[rawTier] || payload.newTier;
        return `Chúc mừng! Bạn đã thăng hạng thành viên lên hạng ${tr}.`;
      }
      default:
        return 'Có thông báo mới từ hệ thống.';
    }
  }
}

export const eventBus = EventBus.getInstance();
