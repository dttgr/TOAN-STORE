export interface OrderItemInput {
  productId: number;
  variantId?: number;
  size?: string;
  quantity: number;
  productName?: string;
  price?: number;
}

export interface CreateOrderDomainInput {
  userId?: number | null;
  items: OrderItemInput[];
  shippingAddress: {
    fullName: string;
    phone: string;
    address: string;
    city?: string;
    district?: string;
    ward?: string;
    email?: string;
  };
  phone: string;
  email: string;
  paymentMethod: 'cod' | 'vnpay' | 'momo' | 'sepay';
  notes?: string;
  shippingFee?: number;
  voucherCode?: string;
  voucherDiscount?: number;
  giftcardNumber?: string;
  giftcardDiscount?: number;
  has_gift_wrapping?: boolean;
  gift_wrap_cost?: number;
  idempotencyKey?: string;
}

export interface CreateOrderDomainOutput {
  orderId: number;
  orderNumber: string;
  total: number;
  subtotal: number;
  discount: number;
  shippingFee: number;
  paymentMethod: string;
  paymentUrl?: string | null;
  status: string;
}
