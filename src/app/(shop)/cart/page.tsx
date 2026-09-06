'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useModal } from '@/contexts/ModalContext';
import { Button } from '@/components/ui/Button';
import {
  ShoppingCart,
  Truck,
  ShieldCheck,
  PartyPopper,
  Lightbulb,
  Heart,
  Bookmark,
  Gift,
  Tag,
  Clock,
  Ticket,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils/date-utils';
import toast from 'react-hot-toast';
import VoucherSelectorModal from '@/components/voucher/VoucherSelectorModal';

type CartItemSnapshot = {
  productId: number;
  slug?: string;
  name: string;
  image: string;
  price: number;
  sale_price?: number;
  size?: string;
  color?: string;
  quantity: number;
  stock: number;
  savedAt: string;
};

type AppliedPromo = {
  code: string;
  description?: string;
  discountAmount: number;
};

type AppliedGiftCard = {
  cardNumber: string;
  balance: number;
  expiresAt?: string | Date;
};

export default function CartPage() {
  const { t, language } = useLanguage();
  const isEn = language === 'en';
  const { cartItems, loading, addToCart, updateQuantity, removeItem, clearCart } = useCart();
  const { addToWishlist } = useWishlist();
  const { showAlert } = useModal();
  const { user, loading: authLoading } = useAuth();
  const [updating, setUpdating] = useState<number | string | null>(null);
  const [savedForLater, setSavedForLater] = useState<CartItemSnapshot[]>([]);
  const [promoCode, setPromoCode] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const [giftCardNumber, setGiftCardNumber] = useState('');
  const [giftCardPin, setGiftCardPin] = useState('');
  const [giftCardLoading, setGiftCardLoading] = useState(false);
  const [appliedGiftCard, setAppliedGiftCard] = useState<AppliedGiftCard | null>(null);
  const [giftWrapping, setGiftWrapping] = useState(false);
  const [giftMessage, setGiftMessage] = useState('');
  const [showVoucherModal, setShowVoucherModal] = useState(false);

  const savedForLaterKey = user ? `toan_store_save_for_later_${user.id}` : null;

  useEffect(() => {
    if (!savedForLaterKey) {
      setSavedForLater([]);
      return;
    }

    try {
      const saved = localStorage.getItem(savedForLaterKey);
      setSavedForLater(saved ? JSON.parse(saved) : []);
    } catch {
      setSavedForLater([]);
    }
  }, [savedForLaterKey]);

  const persistSavedForLater = (items: CartItemSnapshot[]) => {
    setSavedForLater(items);
    if (savedForLaterKey) {
      localStorage.setItem(savedForLaterKey, JSON.stringify(items));
    }
  };

  const saveCheckoutDraft = (draft: {
    promoCode?: string;
    giftCardNumber?: string;
    giftCardPin?: string;
    giftWrapping?: boolean;
    giftMessage?: string;
  }) => {
    try {
      const nextDraft = {
        promoCode: draft.promoCode !== undefined ? draft.promoCode : appliedPromo?.code || '',
        giftCardNumber:
          draft.giftCardNumber !== undefined
            ? draft.giftCardNumber
            : appliedGiftCard?.cardNumber || '',
        giftCardPin: draft.giftCardPin !== undefined ? draft.giftCardPin : giftCardPin || '',
        giftWrapping: draft.giftWrapping !== undefined ? draft.giftWrapping : giftWrapping,
        giftMessage: draft.giftMessage !== undefined ? draft.giftMessage : giftMessage,
      };
      sessionStorage.setItem('toan_store_checkout_discount_draft', JSON.stringify(nextDraft));
    } catch {
      // Session storage is only a convenience for prefilling checkout.
    }
  };

  const MAX_CART_TOTAL = 5;
  const totalCartItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleUpdateQuantity = async (itemId: number, newQuantity: number) => {
    if (newQuantity < 1) return;

    const item = cartItems.find((item) => item.id === itemId);
    if (!item) return;

    // Kiểm tra tồn kho
    if (newQuantity > item.stock) return;

    // Kiểm tra giới hạn tổng giỏ hàng
    const updatingKey = `qty-${itemId}`;
    setUpdating(updatingKey);
    await updateQuantity(itemId, newQuantity);
    setUpdating(null);
  };

  const handleRemoveItem = async (itemId: number) => {
    const updatingKey = `remove-${itemId}`;
    setUpdating(updatingKey);
    const success = await removeItem(itemId);
    setUpdating(null);
    if (!success) {
      // Error được handle trong context
    }
  };

  const handleMoveToWishlist = async (itemId: number) => {
    const item = cartItems.find((cartItem) => cartItem.id === itemId);
    if (!item) return;

    const updatingKey = `move-${itemId}`;
    setUpdating(updatingKey);
    const added = await addToWishlist({
      id: item.productId,
      slug: item.slug,
      name: item.name,
      category: '',
      price: item.price,
      image_url: item.image || '/placeholder.png',
    });

    if (added) {
      await removeItem(item.id);
    }
    setUpdating(null);
  };

  const handleSavedToWishlist = async (item: CartItemSnapshot) => {
    const added = await addToWishlist({
      id: item.productId,
      slug: item.slug || String(item.productId),
      name: item.name,
      category: '',
      price: item.price,
      image_url: item.image || '/placeholder.png',
    });
    if (added) {
      handleRemoveSavedItem(item);
      toast.success(isEn ? 'Added to wishlist' : 'Đã thêm vào danh sách yêu thích');
    }
  };

  const handleSaveForLater = async (itemId: number) => {
    const item = cartItems.find((cartItem) => cartItem.id === itemId);
    if (!item) return;

    const updatingKey = `save-${itemId}`;
    setUpdating(updatingKey);
    const removed = await removeItem(item.id);

    if (removed) {
      const snapshot: CartItemSnapshot = {
        productId: item.productId,
        slug: item.slug,
        name: item.name,
        image: item.image || '/placeholder.png',
        price: item.price,
        sale_price: item.sale_price,
        size: item.size,
        color: item.color,
        quantity: item.quantity,
        stock: item.stock,
        savedAt: new Date().toISOString(),
      };
      const keyOf = (savedItem: CartItemSnapshot) =>
        `${savedItem.productId}-${savedItem.size || ''}-${savedItem.color || ''}`;
      const nextItems = [
        snapshot,
        ...savedForLater.filter((savedItem) => keyOf(savedItem) !== keyOf(snapshot)),
      ];
      persistSavedForLater(nextItems);
      toast.success(isEn ? 'Product saved for later' : 'Đã lưu sản phẩm để mua sau');
    }

    setUpdating(null);
  };

  const handleMoveSavedToCart = async (item: CartItemSnapshot) => {
    const updatingKey = `restore-${item.productId}-${item.size || ''}-${item.color || ''}`;
    setUpdating(updatingKey);
    const added = await addToCart(item.productId, item.quantity, item.size, item.color);
    if (added) {
      persistSavedForLater(
        savedForLater.filter(
          (savedItem) =>
            !(
              savedItem.productId === item.productId &&
              savedItem.size === item.size &&
              savedItem.color === item.color
            )
        )
      );
      toast.success(isEn ? 'Moved back to shopping cart' : 'Đã chuyển lại vào giỏ hàng');
    }
    setUpdating(null);
  };

  const handleRemoveSavedItem = (item: CartItemSnapshot) => {
    persistSavedForLater(
      savedForLater.filter(
        (savedItem) =>
          !(
            savedItem.productId === item.productId &&
            savedItem.size === item.size &&
            savedItem.color === item.color
          )
      )
    );
  };

  const handleClearCart = async () => {
    showAlert({
      title: t.cart.clear_cart_confirm_title,
      message: t.cart.clear_cart_confirm_msg,
      confirmText: t.cart.clear_cart,
      cancelText: t.common.cancel,
      onConfirm: async () => {
        const success = await clearCart();
        if (!success) {
          // Error được handle trong context
        }
      },
    });
  };

  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = subtotal > 1000000 ? 0 : 30000; // Miễn phí ship cho đơn > 1 triệu
  const freeShippingThreshold = 1000000;
  const freeShippingRemaining = Math.max(freeShippingThreshold - subtotal, 0);
  const freeShippingProgress = Math.min((subtotal / freeShippingThreshold) * 100, 100);
  const tax = Math.round(subtotal * 0.1); // VAT 10%
  const giftFee = giftWrapping ? 30000 : 0;
  const promoDiscount = Math.min(
    appliedPromo?.discountAmount || 0,
    subtotal + shippingFee + tax + giftFee
  );
  const giftCardDiscount = Math.min(
    appliedGiftCard?.balance || 0,
    Math.max(subtotal + shippingFee + tax + giftFee - promoDiscount, 0)
  );
  const total = Math.max(
    subtotal + shippingFee + tax + giftFee - promoDiscount - giftCardDiscount,
    0
  );

  const handleApplyPromo = async (overrideCode?: string) => {
    const code = (overrideCode || promoCode).trim().toUpperCase();
    if (!code) {
      toast.error('Vui lòng nhập mã giảm giá');
      return;
    }

    try {
      setPromoLoading(true);
      const response = await fetch('/api/promo-codes/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          orderAmount: subtotal + shippingFee + tax,
          items: cartItems.map((item) => ({ productId: item.productId })),
        }),
      });
      const result = await response.json();

      if (result.success) {
        const nextPromo: AppliedPromo = {
          code: result.data.code || code,
          description: result.data.description,
          discountAmount: Number(result.data.discountAmount || 0),
        };
        setAppliedPromo(nextPromo);
        setPromoCode(nextPromo.code);
        saveCheckoutDraft({ promoCode: nextPromo.code });
        toast.success(`Đã áp dụng mã giảm ${formatCurrency(nextPromo.discountAmount)}`);
      } else {
        toast.error(result.message || result.error || 'Mã giảm giá không hợp lệ');
      }
    } catch {
      toast.error('Không thể kiểm tra mã giảm giá');
    } finally {
      setPromoLoading(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    saveCheckoutDraft({ promoCode: '' });
  };

  const handleApplyGiftCard = async () => {
    const cardNumber = giftCardNumber.trim();
    const pin = giftCardPin.trim();
    if (!cardNumber || !pin) {
      toast.error('Vui lòng nhập số thẻ và mã PIN');
      return;
    }

    try {
      setGiftCardLoading(true);
      const response = await fetch('/api/gift-cards/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardNumber, pin }),
      });
      const result = await response.json();

      if (result.success) {
        const nextGiftCard: AppliedGiftCard = {
          cardNumber,
          balance: Number(result.data.balance || 0),
          expiresAt: result.data.expiresAt,
        };
        setAppliedGiftCard(nextGiftCard);
        saveCheckoutDraft({ giftCardNumber: cardNumber, giftCardPin: pin });
        toast.success('Đã áp dụng thẻ quà tặng trong giỏ hàng');
      } else {
        toast.error(result.message || result.error || 'Thẻ quà tặng không hợp lệ');
      }
    } catch {
      toast.error('Không thể kiểm tra thẻ quà tặng');
    } finally {
      setGiftCardLoading(false);
    }
  };

  const handleRemoveGiftCard = () => {
    setAppliedGiftCard(null);
    setGiftCardPin('');
    saveCheckoutDraft({ giftCardNumber: '', giftCardPin: '' });
  };

  // ⚠️ QUAN TRỌNG: Kiểm tra authLoading TRƯỚC, tránh flash màn hình "Đăng nhập" khi refresh
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-gray-600">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">{t.common.login}</h2>
          <p className="text-gray-600 mb-6">{t.auth.sign_in_title}</p>
          <Link href="/sign-in">
            <Button className="rounded-full px-6 py-6">{t.common.login}</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="toan-container py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">{t.cart.bag}</h1>
              <p className="text-gray-600 flex items-center gap-2">
                {cartItems.length > 0 ? `${cartItems.length} ${t.orders.items}` : t.cart.empty}
                {cartItems.length > 0 && (
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${totalCartItems >= MAX_CART_TOTAL ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-500'}`}
                  >
                    {totalCartItems}/{MAX_CART_TOTAL} {isEn ? 'items' : 'sản phẩm'}
                  </span>
                )}
              </p>
            </div>
            <Link href="/" className="text-zinc-600 hover:text-zinc-800">
              ← {t.common.product || 'Shop'}
            </Link>
          </div>
        </div>
      </div>

      <div className="toan-container py-8">
        {cartItems.length === 0 ? (
          // Empty Cart
          <div className="text-center py-16">
            <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
              <ShoppingCart className="w-12 h-12 text-gray-400" />
            </div>
            <h2 className="text-2xl font-helvetica-medium mb-4">{t.cart.empty}</h2>
            <p className="text-gray-600 mb-8">{t.cart.empty_desc}</p>
            <div className="space-y-4">
              <Link href="/men">
                <Button className="rounded-full px-6 py-6 mr-4">{t.cart.shop_men}</Button>
              </Link>
              <Link href="/women">
                <Button className="rounded-full px-6 py-6">{t.cart.shop_women}</Button>
              </Link>
            </div>
          </div>
        ) : (
          // Cart with Items
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Free Shipping Progress Banner */}
            <div className="lg:col-span-3 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-blue-500/10 border border-emerald-500/20 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
                  <Truck className="w-5 h-5 animate-bounce text-emerald-600" />
                  {freeShippingRemaining > 0 ? (
                    <span>
                      {isEn ? 'Add ' : 'Mua thêm '}
                      <strong className="text-emerald-800 font-bold">
                        {formatCurrency(freeShippingRemaining)}
                      </strong>{' '}
                      {isEn ? 'more to get ' : 'để được '}
                      <span className="bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full text-xs font-extrabold uppercase">
                        {isEn ? 'FREE SHIPPING' : 'MIỄN PHÍ VẬN CHUYỂN'}
                      </span>
                      !
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-emerald-700 font-bold">
                      {isEn ? "You've unlocked " : 'Bạn đã đạt đủ điều kiện '}
                      <span className="bg-emerald-600 text-white px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase shadow-sm">
                        {isEn ? 'FREE SHIPPING' : 'MIỄN PHÍ VẬN CHUYỂN'}
                      </span>
                      !
                    </span>
                  )}
                </div>
                <span className="text-xs font-bold text-emerald-700">
                  {Math.round(freeShippingProgress)}%
                </span>
              </div>
              <div className="w-full bg-emerald-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 h-2.5 rounded-full transition-all duration-500 ease-out shadow-sm"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>

            {/* 15-Min FOMO Flash Discount Banner */}
            <div className="lg:col-span-3 bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white rounded-2xl p-4 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/20 rounded-xl backdrop-blur-md">
                  <Clock className="w-6 h-6 text-yellow-300 animate-spin" />
                </div>
                <div>
                  <span className="bg-yellow-400 text-black text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider">
                    {isEn ? 'SPECIAL EXCLUSIVE OFFER' : 'ƯU ĐÃI ĐẶC BIỆT DÀNH RIÊNG CHO BẠN'}
                  </span>
                  <h3 className="font-extrabold text-sm sm:text-base mt-0.5">
                    {isEn
                      ? 'Complete checkout within 15 minutes to get EXTRA 5% OFF YOUR ORDER!'
                      : 'Hoàn tất thanh toán trong 15 phút tới để được GIẢM THÊM 5% ĐƠN HÀNG!'}
                  </h3>
                </div>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-xl font-black bg-black/40 px-4 py-2 rounded-xl border border-white/20 shadow-inner">
                <span className="text-yellow-300">14</span>:
                <span className="text-yellow-300">59</span>
              </div>
            </div>

            {/* Cart Items */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow-sm border">
                <div className="p-6 border-b">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-helvetica-medium">{t.cart.bag}</h2>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearCart}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 rounded-full font-medium"
                    >
                      {t.filters.clear_all}
                    </Button>
                  </div>
                </div>
                <div className="divide-y">
                  {cartItems.map((item) => (
                    <div key={item.id} className="p-6 cart-item">
                      <div className="flex items-start space-x-4">
                        {/* Product Image */}
                        <Link href={`/products/${item.slug || item.productId}`}>
                          <Image
                            src={item.image || '/placeholder.png'}
                            alt={item.name}
                            width={96}
                            height={96}
                            className="w-24 h-24 object-cover rounded-lg hover:opacity-80 transition-opacity cursor-pointer"
                          />
                        </Link>

                        {/* Product Info */}
                        <div className="flex-1">
                          <Link href={`/products/${item.slug || item.productId}`}>
                            <h3 className="font-helvetica-medium text-lg hover:text-zinc-600 cursor-pointer">
                              {item.name}
                            </h3>
                          </Link>

                          <div className="text-sm text-gray-600 space-y-1 mt-1">
                            {item.size && (
                              <p>
                                {t.cart.size}: {item.size}
                              </p>
                            )}
                            {item.color && (
                              <p>
                                {t.common.color || 'Color'}: {item.color}
                              </p>
                            )}
                            <p>
                              {t.product.left_in_stock}: {item.stock}
                            </p>
                          </div>

                          <div className="flex items-center justify-between mt-4">
                            {/* Quantity Controls */}
                            <div className="flex items-center border rounded-lg bg-gray-50/50">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                                disabled={item.quantity <= 1}
                                className="h-8 w-8 p-0 rounded-none hover:bg-gray-200 transition-colors"
                              >
                                -
                              </Button>
                              <span className="px-4 py-2 min-w-[50px] text-center font-medium tabular-nums border-x">
                                {item.quantity}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                                disabled={
                                  item.quantity >= item.stock || totalCartItems >= MAX_CART_TOTAL
                                }
                                className="h-8 w-8 p-0 rounded-none hover:bg-gray-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                title={
                                  totalCartItems >= MAX_CART_TOTAL
                                    ? `Giỏ hàng tối đa ${MAX_CART_TOTAL} sản phẩm`
                                    : undefined
                                }
                              >
                                +
                              </Button>
                            </div>

                            {/* Price */}
                            <div className="text-right">
                              <p className="font-helvetica-medium text-lg">
                                {formatCurrency(item.price * item.quantity)}
                              </p>
                              {item.quantity > 1 && (
                                <p className="text-sm text-gray-600">
                                  {formatCurrency(item.price)} x {item.quantity}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                            <Button
                              variant="link"
                              size="sm"
                              onClick={() => handleMoveToWishlist(item.id)}
                              disabled={updating === item.id || updating === `move-${item.id}`}
                              className="p-0 h-auto font-normal text-gray-700 hover:text-black inline-flex items-center gap-1.5"
                            >
                              <Heart className="h-4 w-4" />
                              {updating === `move-${item.id}`
                                ? t.common.loading
                                : t.cart.move_to_wishlist}
                            </Button>
                            <Button
                              variant="link"
                              size="sm"
                              onClick={() => handleSaveForLater(item.id)}
                              disabled={
                                updating === item.id ||
                                updating === `move-${item.id}` ||
                                updating === `save-${item.id}`
                              }
                              className="p-0 h-auto font-normal text-gray-700 hover:text-black inline-flex items-center gap-1.5"
                            >
                              <Bookmark className="h-4 w-4" />
                              {updating === `save-${item.id}`
                                ? t.common.loading
                                : t.cart.save_for_later}
                            </Button>
                            <Button
                              variant="link"
                              size="sm"
                              onClick={() => handleRemoveItem(item.id)}
                              disabled={updating === item.id || updating === `move-${item.id}`}
                              className="text-red-600 hover:text-red-700 p-0 h-auto font-normal"
                            >
                              {updating === item.id ? t.common.loading : t.cart.remove}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {savedForLater.length > 0 && (
                <div className="mt-6 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  {/* Header */}
                  <div className="px-6 py-4 bg-gray-50 border-b flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bookmark className="w-5 h-5 text-gray-700" />
                      <h2 className="text-base font-bold text-gray-900">
                        {isEn ? 'Saved For Later' : 'Lưu mua sau'}
                      </h2>
                      <span className="bg-gray-200 text-gray-700 text-xs font-bold px-2 py-0.5 rounded-full">
                        {savedForLater.length}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 hidden sm:block">
                      {isEn
                        ? 'Saved on this device · Move to bag when ready'
                        : 'Lưu trên thiết bị này · Chuyển vào giỏ khi sẵn sàng'}
                    </p>
                  </div>

                  <div className="divide-y divide-gray-100">
                    {savedForLater.map((item) => {
                      const updatingKey = `restore-${item.productId}-${item.size || ''}-${item.color || ''}`;
                      const effectivePrice =
                        item.sale_price && item.sale_price < item.price
                          ? item.sale_price
                          : item.price;
                      const hasDiscount = item.sale_price && item.sale_price < item.price;
                      const discountPct = hasDiscount
                        ? Math.round(((item.price - item.sale_price!) / item.price) * 100)
                        : 0;

                      // Tính thời gian đã lưu
                      const savedMs = Date.now() - new Date(item.savedAt).getTime();
                      const savedMins = Math.floor(savedMs / 60000);
                      const savedHours = Math.floor(savedMins / 60);
                      const savedDays = Math.floor(savedHours / 24);
                      const savedLabel =
                        savedDays > 0
                          ? isEn
                            ? `${savedDays}d ago`
                            : `${savedDays} ngày trước`
                          : savedHours > 0
                            ? isEn
                              ? `${savedHours}h ago`
                              : `${savedHours} giờ trước`
                            : savedMins > 0
                              ? isEn
                                ? `${savedMins}m ago`
                                : `${savedMins} phút trước`
                              : isEn
                                ? 'Just now'
                                : 'Vừa lưu';

                      return (
                        <div
                          key={`${item.productId}-${item.size || ''}-${item.color || ''}`}
                          className="p-4 sm:p-6 hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex items-start gap-4">
                            {/* Ảnh sản phẩm */}
                            <Link
                              href={`/products/${item.slug || item.productId}`}
                              className="relative shrink-0"
                            >
                              <Image
                                src={item.image || '/placeholder.png'}
                                alt={item.name}
                                width={88}
                                height={88}
                                className="h-20 w-20 sm:h-24 sm:w-24 rounded-xl object-cover border border-gray-100"
                              />
                              {/* Badge số lượng */}
                              {item.quantity > 1 && (
                                <span className="absolute -top-1.5 -right-1.5 bg-gray-800 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                                  {item.quantity}
                                </span>
                              )}
                              {/* Badge giảm giá */}
                              {hasDiscount && (
                                <span className="absolute -bottom-1.5 -left-1.5 bg-red-600 text-white text-[10px] font-black rounded-full px-1.5 py-0.5">
                                  -{discountPct}%
                                </span>
                              )}
                            </Link>

                            {/* Thông tin sản phẩm */}
                            <div className="flex-1 min-w-0">
                              <Link href={`/products/${item.slug || item.productId}`}>
                                <h3 className="font-semibold text-gray-900 hover:text-gray-600 transition-colors line-clamp-2 text-sm sm:text-base">
                                  {item.name}
                                </h3>
                              </Link>

                              {/* Thuộc tính (size/color) */}
                              {(item.size || item.color) && (
                                <div className="mt-1 flex flex-wrap gap-2">
                                  {item.size && (
                                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                                      {t.cart.size}:{' '}
                                      <span className="font-semibold text-gray-700">
                                        {item.size}
                                      </span>
                                    </span>
                                  )}
                                  {item.color && (
                                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                                      {isEn ? 'Color:' : 'Màu:'}{' '}
                                      <span className="font-semibold text-gray-700">
                                        {item.color}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Giá */}
                              <div className="mt-2 flex items-baseline gap-2">
                                <span className="font-bold text-gray-900">
                                  {formatCurrency(effectivePrice)}
                                </span>
                                {hasDiscount && (
                                  <span className="text-xs text-gray-500 line-through">
                                    {formatCurrency(item.price)}
                                  </span>
                                )}
                              </div>

                              {/* Số lượng & thời gian */}
                              <div className="mt-1 flex items-center gap-3 text-xs text-gray-500 dark:text-zinc-400">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {savedLabel}
                                </span>
                                {item.quantity > 1 && (
                                  <span>
                                    {isEn ? 'Qty:' : 'Số lượng:'} {item.quantity}
                                  </span>
                                )}
                              </div>

                              {/* Nút hành động */}
                              <div className="mt-3 flex flex-wrap gap-3">
                                <Button
                                  variant="link"
                                  size="sm"
                                  onClick={() => handleMoveSavedToCart(item)}
                                  disabled={updating === updatingKey}
                                  className="p-0 h-auto text-sm font-semibold text-black hover:text-gray-600 flex items-center gap-1"
                                >
                                  <ShoppingCart className="w-3.5 h-3.5" />
                                  {updating === updatingKey
                                    ? t.common.loading
                                    : t.common.add_to_bag || (isEn ? 'Add to bag' : 'Thêm vào giỏ')}
                                </Button>
                                <span className="text-gray-200">|</span>
                                <Button
                                  variant="link"
                                  size="sm"
                                  onClick={() => handleSavedToWishlist(item)}
                                  className="p-0 h-auto text-sm font-normal text-gray-500 hover:text-red-500 flex items-center gap-1"
                                >
                                  <Heart className="w-3.5 h-3.5" />
                                  {t.cart.move_to_wishlist}
                                </Button>
                                <span className="text-gray-200">|</span>
                                <Button
                                  variant="link"
                                  size="sm"
                                  onClick={() => handleRemoveSavedItem(item)}
                                  className="p-0 h-auto text-sm font-normal text-red-600 hover:text-red-700"
                                >
                                  {t.cart.remove}
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Order Summary */}
            <div className="space-y-6">
              <div className="bg-white rounded-lg shadow-sm border p-6 sticky top-4">
                <h2 className="text-xl font-helvetica-medium mb-6">{t.cart.summary}</h2>

                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span>
                      {t.cart.subtotal} ({cartItems.length} {t.orders.items}):
                    </span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>

                  <div className="flex justify-between">
                    <span>{t.cart.shipping}:</span>
                    <span>
                      {shippingFee === 0 ? (
                        <span className="text-zinc-600">{t.checkout.free}</span>
                      ) : (
                        formatCurrency(shippingFee)
                      )}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-4 text-sm text-gray-600">
                    <span className="inline-flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      {t.cart.delivery_estimate}
                    </span>
                    <span className="text-right text-gray-900">{t.cart.business_days}</span>
                  </div>

                  <div className="flex justify-between">
                    <span>{t.cart.estimated_tax} (10%):</span>
                    <span>{formatCurrency(tax)}</span>
                  </div>

                  {shippingFee === 0 && subtotal < 1000000 && (
                    <div className="text-sm text-zinc-600 bg-zinc-50 p-3 rounded flex items-center">
                      <PartyPopper className="w-4 h-4 mr-2" />
                      {t.cart.free_shipping_msg}
                    </div>
                  )}

                  {shippingFee > 0 && (
                    <div className="space-y-3 text-sm text-zinc-700 bg-zinc-50 p-3 rounded">
                      <div className="flex items-center">
                        <Lightbulb className="w-4 h-4 mr-2" />
                        <span>
                          {isEn
                            ? `Add ${formatCurrency(freeShippingRemaining)} more to get free shipping.`
                            : `Mua thêm ${formatCurrency(freeShippingRemaining)} để được miễn phí vận chuyển.`}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${freeShippingProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Gift Wrapping & Messaging Option */}
                  <div className="rounded-xl border border-pink-200 bg-pink-50/50 p-4 space-y-3">
                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-sm text-pink-900">
                      <input
                        type="checkbox"
                        checked={giftWrapping}
                        onChange={(e) => setGiftWrapping(e.target.checked)}
                        className="w-4 h-4 accent-pink-600 rounded"
                      />
                      <Gift className="w-4 h-4 text-pink-600" />
                      <span>
                        {isEn
                          ? 'Gift Wrapping & Greeting Card (+30,000 ₫)'
                          : 'Gói quà tặng & Thiệp chúc mừng (+30.000 ₫)'}
                      </span>
                    </label>

                    {giftWrapping && (
                      <div className="pt-2 space-y-2">
                        <textarea
                          value={giftMessage}
                          onChange={(e) => setGiftMessage(e.target.value)}
                          placeholder={
                            isEn
                              ? 'Enter your greeting message for your loved ones...'
                              : 'Nhập lời chúc muốn in lên thiệp tặng người thân...'
                          }
                          rows={2}
                          maxLength={200}
                          className="w-full text-xs p-2.5 rounded-lg border border-pink-200 focus:ring-1 focus:ring-pink-500 focus:outline-none bg-white"
                        />
                        <p className="text-[10px] text-pink-600 text-right">
                          {giftMessage.length}/200 {isEn ? 'chars' : 'ký tự'}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-lg border border-gray-200 p-4 space-y-4">
                    <div>
                      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-900">
                        <Tag className="h-4 w-4" />
                        {t.cart.voucher_code}
                      </label>
                      <div className="flex gap-2">
                        <input
                          value={promoCode}
                          onChange={(event) => setPromoCode(event.target.value)}
                          placeholder={t.cart.enter_code}
                          className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleApplyPromo()}
                          disabled={promoLoading || subtotal <= 0}
                          className="shrink-0"
                        >
                          {promoLoading ? t.common.loading : t.cart.apply}
                        </Button>
                      </div>

                      {/* Voucher Wallet Selector Trigger */}
                      <button
                        type="button"
                        onClick={() => setShowVoucherModal(true)}
                        className="mt-2.5 text-xs font-bold text-zinc-900 hover:text-zinc-600 flex items-center gap-1.5 underline decoration-zinc-300 underline-offset-4 transition-colors"
                      >
                        <Ticket className="w-4 h-4 text-black" />
                        <span>
                          {isEn ? 'Select from your Voucher Wallet' : 'Chọn từ Ví Voucher của bạn'}
                        </span>
                      </button>
                      {appliedPromo && (
                        <div className="mt-2 flex items-center justify-between gap-3 rounded bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-800">
                          <span>
                            {appliedPromo.code}:{' '}
                            <span className="text-emerald-700 font-semibold">
                              -{formatCurrency(appliedPromo.discountAmount)}
                            </span>
                          </span>
                          <button
                            onClick={handleRemovePromo}
                            className="font-medium underline text-emerald-700 hover:text-emerald-800"
                          >
                            {isEn ? 'Remove' : 'Gỡ'}
                          </button>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-900">
                        <Gift className="h-4 w-4" />
                        {t.cart.gift_card}
                      </label>
                      <div className="space-y-2">
                        <input
                          value={giftCardNumber}
                          onChange={(event) => setGiftCardNumber(event.target.value)}
                          placeholder={t.cart.card_number_16}
                          inputMode="numeric"
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
                        />
                        <div className="flex gap-2">
                          <input
                            value={giftCardPin}
                            onChange={(event) => setGiftCardPin(event.target.value)}
                            placeholder={t.cart.pin}
                            type="password"
                            inputMode="numeric"
                            className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleApplyGiftCard}
                            disabled={giftCardLoading || subtotal <= 0}
                            className="shrink-0"
                          >
                            {giftCardLoading ? t.common.loading : t.cart.apply}
                          </Button>
                        </div>
                      </div>
                      {appliedGiftCard && (
                        <div className="mt-2 flex items-center justify-between gap-3 rounded bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-800">
                          <span>
                            {isEn ? 'Balance:' : 'Số dư:'}{' '}
                            <span className="text-emerald-700 font-semibold">
                              {formatCurrency(appliedGiftCard.balance)}
                            </span>
                          </span>
                          <button
                            onClick={handleRemoveGiftCard}
                            className="font-medium underline text-emerald-700 hover:text-emerald-800"
                          >
                            {isEn ? 'Remove' : 'Gỡ'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {promoDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>{isEn ? 'Discount:' : 'Giảm giá:'}</span>
                      <span>-{formatCurrency(promoDiscount)}</span>
                    </div>
                  )}

                  {giftCardDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>{isEn ? 'Gift Card:' : 'Thẻ quà tặng:'}</span>
                      <span>-{formatCurrency(giftCardDiscount)}</span>
                    </div>
                  )}

                  <hr />

                  <div className="flex justify-between font-helvetica-medium text-lg">
                    <span>{t.cart.total}:</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>

                <div className="mt-8 space-y-3">
                  <Link href="/checkout">
                    <Button className="w-full text-lg py-6 rounded-full" size="lg">
                      {t.cart.checkout}
                    </Button>
                  </Link>

                  <Link href="/">
                    <Button
                      variant="outline"
                      className="w-full text-lg py-6 rounded-full border-gray-300 text-gray-700 hover:bg-gray-50"
                      size="lg"
                    >
                      {t.orders.shop_now}
                    </Button>
                  </Link>
                </div>

                <div className="mt-6 pt-6 border-t">
                  <div className="grid grid-cols-2 gap-4 text-center text-sm text-gray-600">
                    <div>
                      <div className="mb-2 flex justify-center">
                        <Truck className="w-6 h-6" />
                      </div>
                      <p>{t.cart.shipping_delivery}</p>
                    </div>
                    <div>
                      <div className="mb-2 flex justify-center">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                      <p>{t.cart.security_cart}</p>
                    </div>
                    {/* ... other icons ... */}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Voucher Selector Modal */}
      <VoucherSelectorModal
        isOpen={showVoucherModal}
        onClose={() => setShowVoucherModal(false)}
        onSelectVoucher={(code) => handleApplyPromo(code)}
        currentSubtotal={subtotal}
        appliedCode={appliedPromo?.code}
      />
    </div>
  );
}
