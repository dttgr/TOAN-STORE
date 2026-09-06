/**
 * Centralized Order State Machine
 * Defines valid transitions and business rules for order statuses.
 */

export type OrderStatus =
  | 'pending'
  | 'pending_payment_confirmation'
  | 'payment_received'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: [
    'pending_payment_confirmation',
    'payment_received',
    'confirmed',
    'processing',
    'cancelled',
  ],
  pending_payment_confirmation: ['payment_received', 'confirmed', 'cancelled'],
  payment_received: ['confirmed', 'processing', 'cancelled', 'refunded'],
  confirmed: ['processing', 'shipped', 'cancelled', 'refunded'],
  processing: ['shipped', 'cancelled', 'refunded'],
  shipped: ['delivered', 'cancelled', 'refunded'], // Can still cancel if delivery fails or refused
  delivered: ['refunded'], // Once delivered, only refund is a valid next "major" state
  cancelled: [], // Terminal state
  refunded: [], // Terminal state
};

/**
 * Validates if an order can move from currentStatus to nextStatus.
 */
export function isValidStatusTransition(current: string, next: string): boolean {
  const currentStatus = current as OrderStatus;
  const nextStatus = next as OrderStatus;

  if (!VALID_TRANSITIONS[currentStatus]) return false;
  return VALID_TRANSITIONS[currentStatus].includes(nextStatus);
}

/**
 * Business Rules for Stock Actions based on status change
 */
export function getStockAction(
  oldStatus: string,
  newStatus: string
): 'none' | 'finalize' | 'release_reservation' | 'restore_stock' {
  // 1. Initial order (not handled here, handled in createOrder)

  // 2. Cancellation before payment only releases reserved stock.
  if (
    newStatus === 'cancelled' &&
    ['pending', 'pending_payment_confirmation'].includes(oldStatus)
  ) {
    return 'release_reservation';
  }

  // 3. Cancellation after payment/fulfillment restores real stock.
  if (
    newStatus === 'cancelled' &&
    ['payment_received', 'confirmed', 'processing', 'shipped'].includes(oldStatus)
  ) {
    return 'restore_stock';
  }

  // 4. Finalizing (Paid/Processing means stock is officially deducted)
  if (
    ['payment_received', 'confirmed', 'processing'].includes(newStatus) &&
    ['pending', 'pending_payment_confirmation'].includes(oldStatus)
  ) {
    return 'finalize';
  }

  // 5. Refund/Return -> restore quantity
  if (
    newStatus === 'refunded' &&
    ['delivered', 'payment_received', 'confirmed', 'processing', 'shipped'].includes(oldStatus)
  ) {
    return 'restore_stock';
  }

  return 'none';
}
