'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import PaymentQRCode from '@/components/checkout/PaymentQRCode';
import { Button } from '@/components/ui/Button';
import { formatDate, formatCurrency } from '@/lib/utils/date-utils';
import { Lock, Gift, MapPin, CreditCard, Eye, Check, ChevronRight, Ticket } from 'lucide-react';
import VoucherSelectorModal from '@/components/voucher/VoucherSelectorModal';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

type CheckoutPaymentMethod = 'cod' | 'bank' | 'momo' | 'vnpay';

const defaultPaymentAvailability: Record<CheckoutPaymentMethod, boolean> = {
  cod: true,
  bank: true,
  momo: false,
  vnpay: false,
};

type ApiResponse<T> = {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
};

type PaymentAvailabilityResponse = {
  cod?: boolean;
  bankTransfer?: boolean;
  momo?: boolean;
  vnpay?: boolean;
};

type PaymentCreateResponse = {
  paymentUrl?: string;
  payUrl?: string;
};

type CheckoutAddress = {
  id: number;
  recipientName?: string;
  recipient_name?: string;
  phone?: string;
  addressLine?: string;
  address_line?: string;
  city?: string;
  state?: string;
  district?: string;
  postalCode?: string;
  postal_code?: string;
  label?: string;
  is_default?: number;
};

type AppliedVoucher = {
  code?: string;
  discountAmount?: number;
  description?: string;
  expirationDate?: string | Date;
};

type AppliedGiftCard = {
  cardNumber: string;
  balance?: number;
  expiresAt?: string | Date;
};

type CartItemWithCategory = {
  categoryId?: number | null;
};

export default function CheckoutPage() {
  const { t } = useLanguage();
  const isVi = t.common.login === 'Đăng nhập';
  const { cartItems, clearCart } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<AppliedVoucher | null>(null);
  const [giftCardNumber, setGiftCardNumber] = useState('');
  const [giftCardPin, setGiftCardPin] = useState('');
  const [appliedGiftCard, setAppliedGiftCard] = useState<AppliedGiftCard | null>(null);

  // Step State (Multi-step checkout)
  const [currentStep, setCurrentStep] = useState(1);

  const handleNextToPayment = async () => {
    let isValid = false;
    if (!useNewAddress && selectedAddressId) {
      isValid = true;
    } else {
      isValid = await form.trigger(['fullName', 'phone', 'address', 'city', 'district', 'ward']);
    }

    if (isValid) {
      setCurrentStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      toast.error('Vui lòng điền đầy đủ và chính xác thông tin giao nhận');
    }
  };

  const handleNextToReview = async () => {
    const isValid = await form.trigger(['paymentMethod']);
    if (isValid) {
      setCurrentStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      toast.error('Vui lòng chọn phương thức thanh toán');
    }
  };

  // Gift Wrapping
  const [giftWrapping, setGiftWrapping] = useState(false);
  const [giftWrapFee, setGiftWrapFee] = useState(25000);
  const [showVoucherModal, setShowVoucherModal] = useState(false);

  // Payment State
  const [showQR, setShowQR] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [createdOrderNumber, setCreatedOrderNumber] = useState<string | null>(null);
  const [paymentAvailability, setPaymentAvailability] = useState<
    Record<CheckoutPaymentMethod, boolean>
  >(defaultPaymentAvailability);

  // Address state
  const [addresses, setAddresses] = useState<CheckoutAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [googleMapsLoaded, setGoogleMapsLoaded] = useState(false);
  const autocompleteRef = useRef<any>(null);

  // Form Schema
  const checkoutSchema = z.object({
    fullName: z.string().min(2, 'Họ tên phải có ít nhất 2 ký tự'),
    phone: z.string().regex(/^[0-9]{10,11}$/, 'Số điện thoại không hợp lệ'),
    email: z.string().email('Email không hợp lệ').optional().or(z.literal('')),
    address: z.string().min(5, 'Địa chỉ quá ngắn'),
    city: z.string().min(1, 'Vui lòng chọn Tỉnh/Thành phố'),
    district: z.string().min(1, 'Vui lòng nhập Quận/Huyện'),
    ward: z.string().min(1, 'Vui lòng nhập Phường/Xã'),
    paymentMethod: z.enum(['cod', 'bank', 'momo', 'vnpay']),
    note: z.string().optional(),
  });

  const form = useForm<z.infer<typeof checkoutSchema>>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : '',
      phone: '',
      email: user?.email || '',
      address: '',
      city: 'TP. Hồ Chí Minh',
      district: '',
      ward: '',
      paymentMethod: 'cod',
      note: '',
    },
  });

  // Watch selected address to conditionally show fields? Or just rely on state?
  // We keep `useNewAddress` state for visibility, but `form` handles data.

  const fillFormWithAddress = useCallback(
    (address: CheckoutAddress) => {
      // Map existing address fields to form values
      // Handles both camelCase (from backend/drizzle) and snake_case (Legacy/API)
      form.setValue(
        'fullName',
        address.recipientName || address.recipient_name || form.getValues('fullName')
      );
      form.setValue('phone', address.phone || form.getValues('phone'));
      form.setValue('address', address.addressLine || address.address_line || '');
      form.setValue('city', address.city || 'TP. Hồ Chí Minh');
      form.setValue('district', address.state || address.district || '');
      form.setValue('ward', address.postalCode || address.postal_code || '');
    },
    [form]
  );

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !(window as any).google ||
      (!useNewAddress && addresses.length > 0)
    )
      return;

    const inputElement = document.getElementById('checkout-address-input') as HTMLInputElement;
    if (!inputElement) return;

    // Tránh khởi tạo lại nếu đã có
    if (autocompleteRef.current) return;

    try {
      const autocomplete = new (window as any).google.maps.places.Autocomplete(inputElement, {
        componentRestrictions: { country: 'vn' },
        fields: ['address_components', 'formatted_address'],
        types: ['address'],
      });

      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace();
        if (!place.address_components) return;

        let streetNumber = '';
        let route = '';
        let ward = '';
        let district = '';
        let city = '';

        for (const component of place.address_components) {
          const types = component.types;
          if (types.includes('street_number')) {
            streetNumber = component.long_name;
          } else if (types.includes('route')) {
            route = component.long_name;
          } else if (
            types.includes('sublocality_level_1') ||
            types.includes('sublocality') ||
            types.includes('ward')
          ) {
            ward = component.long_name;
          } else if (types.includes('administrative_area_level_2') || types.includes('locality')) {
            district = component.long_name;
          } else if (types.includes('administrative_area_level_1')) {
            city = component.long_name;
          }
        }

        const addressLine = `${streetNumber} ${route}`.trim() || place.formatted_address || '';

        let formattedCity = city;
        if (city.includes('Hồ Chí Minh')) {
          formattedCity = 'TP. Hồ Chí Minh';
        } else if (city.includes('Hà Nội')) {
          formattedCity = 'Hà Nội';
        } else if (city.includes('Đà Nẵng')) {
          formattedCity = 'Đà Nẵng';
        } else if (city.includes('Cần Thơ')) {
          formattedCity = 'Cần Thơ';
        } else if (city.includes('Hải Phòng')) {
          formattedCity = 'Hải Phòng';
        }

        form.setValue('address', addressLine, { shouldValidate: true });
        if (ward) form.setValue('ward', ward, { shouldValidate: true });
        if (district) form.setValue('district', district, { shouldValidate: true });
        if (formattedCity) form.setValue('city', formattedCity, { shouldValidate: true });
      });

      autocompleteRef.current = autocomplete;
    } catch (err) {
      console.error('Lỗi khi khởi tạo Google Places Autocomplete:', err);
    }

    return () => {
      if ((window as any).google && autocompleteRef.current) {
        (window as any).google.maps.event.clearInstanceListeners(autocompleteRef.current);
        autocompleteRef.current = null;
      }
    };
  }, [useNewAddress, addresses, googleMapsLoaded, form]);

  const fetchSettings = useCallback(async () => {
    try {
      const response = await fetch('/api/settings');
      const res = await response.json();
      if (res.success && res.data) {
        setGiftWrapFee(res.data.gift_wrap_fee || 25000);
      }
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    }
  }, []);

  const fetchPaymentMethods = useCallback(async () => {
    try {
      const response = await fetch('/api/payment/methods', { cache: 'no-store' });
      const res = (await response.json()) as ApiResponse<PaymentAvailabilityResponse>;
      if (res.success && res.data) {
        const nextAvailability: Record<CheckoutPaymentMethod, boolean> = {
          cod: Boolean(res.data.cod),
          bank: Boolean(res.data.bankTransfer),
          momo: Boolean(res.data.momo),
          vnpay: Boolean(res.data.vnpay),
        };

        setPaymentAvailability(nextAvailability);

        const selectedMethod = form.getValues('paymentMethod') as CheckoutPaymentMethod;
        if (!nextAvailability[selectedMethod]) {
          form.setValue('paymentMethod', 'cod');
        }
      }
    } catch (error) {
      console.error('Failed to fetch payment methods:', error);
      setPaymentAvailability(defaultPaymentAvailability);
      form.setValue('paymentMethod', 'cod');
    }
  }, [form]);

  const loadAddresses = useCallback(async () => {
    if (!user) return;

    try {
      const response = await fetch(`/api/addresses?userId=${user.id}`);
      if (response.ok) {
        const res = (await response.json()) as ApiResponse<CheckoutAddress[]>;
        if (res.success && Array.isArray(res.data)) {
          const data = res.data;
          setAddresses(data);

          // Auto-select default address
          const defaultAddress = data.find((addr) => addr.is_default === 1);
          if (defaultAddress && data.length > 0) {
            setSelectedAddressId(defaultAddress.id);
            fillFormWithAddress(defaultAddress);
          } else if (data.length > 0) {
            // Select first address if no default
            setSelectedAddressId(data[0].id);
            fillFormWithAddress(data[0]);
          } else {
            // No addresses, use new address form
            setUseNewAddress(true);
          }
        }
      }
    } catch (error) {
      console.error('Lỗi khi tải địa chỉ:', error);
    }
  }, [fillFormWithAddress, user]);

  // Load addresses and settings on mount
  useEffect(() => {
    if (user) {
      loadAddresses();
      if (user.email && !form.getValues('email')) {
        form.setValue('email', user.email);
      }
    } else {
      // Clear all data when user logs out
      setAddresses([]);
      setSelectedAddressId(null);
      setVoucherCode('');
      setAppliedVoucher(null);
      setGiftCardNumber('');
      setGiftCardPin('');
      setAppliedGiftCard(null);
      form.reset({
        fullName: '',
        phone: '',
        email: '',
        address: '',
        city: 'TP. Hồ Chí Minh',
        district: '',
        ward: '',
        paymentMethod: 'cod',
        note: '',
      });
    }
    fetchSettings();
    fetchPaymentMethods();
  }, [fetchPaymentMethods, fetchSettings, form, loadAddresses, user]);

  useEffect(() => {
    try {
      const savedDraft = sessionStorage.getItem('toan_store_checkout_discount_draft');
      if (!savedDraft) return;

      const draft = JSON.parse(savedDraft) as {
        promoCode?: string;
        giftCardNumber?: string;
        giftWrapping?: boolean;
      };
      if (draft.promoCode) {
        setVoucherCode(draft.promoCode);
      }
      if (draft.giftCardNumber) {
        setGiftCardNumber(draft.giftCardNumber);
      }
      // Restore gift wrapping selection from cart page (#10 fix)
      if (draft.giftWrapping !== undefined) {
        setGiftWrapping(draft.giftWrapping);
      }
    } catch {
      // Checkout can continue normally if the cart draft is unavailable.
    }
  }, []);

  const handleAddressSelect = (addressId: number) => {
    setSelectedAddressId(addressId);
    setUseNewAddress(false);
    const address = addresses.find((addr) => addr.id === addressId);
    if (address) {
      fillFormWithAddress(address);
    }
  };

  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Membership Discount & Free Shipping Logic
  const tier = user?.membershipTier?.toLowerCase() || 'bronze';
  let membershipDiscountPercent = 0;
  let isFreeShippingByTier = false;

  if (tier === 'platinum') {
    membershipDiscountPercent = 0.15;
    isFreeShippingByTier = true;
  } else if (tier === 'gold') {
    membershipDiscountPercent = 0.1;
    isFreeShippingByTier = true;
  } else if (tier === 'silver') {
    membershipDiscountPercent = 0.05;
    isFreeShippingByTier = true;
  }

  const membershipDiscountAmount = Math.round(subtotal * membershipDiscountPercent);
  const shippingFee = subtotal >= 500000 || isFreeShippingByTier ? 0 : 30000;

  const tax = Math.round(subtotal * 0.1);
  const voucherDiscount = appliedVoucher?.discountAmount || 0;
  const giftWrapCost = giftWrapping ? giftWrapFee : 0;

  const giftCardDiscount = Math.min(
    appliedGiftCard?.balance || 0,
    subtotal + shippingFee + tax + giftWrapCost - voucherDiscount - membershipDiscountAmount
  );

  const total = Math.max(
    0,
    subtotal +
      shippingFee +
      tax +
      giftWrapCost -
      voucherDiscount -
      membershipDiscountAmount -
      giftCardDiscount
  );

  // handleInputChange removed as react-hook-form handles it

  const handleApplyVoucher = useCallback(
    async (codeToApply?: string, silent = false) => {
      const code = codeToApply || voucherCode;
      if (!code.trim()) {
        if (!silent) toast.error('Vui lòng nhập mã voucher');
        return;
      }

      try {
        const response = await fetch('/api/promo-codes/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: code,
            userId: user?.id || null,
            orderAmount: subtotal,
            items: cartItems.map((item) => ({
              productId: item.productId,
              categoryId: (item as CartItemWithCategory).categoryId,
            })),
          }),
        });
        const result = await response.json();

        if (result.success) {
          setAppliedVoucher(result.data);
          if (result.data?.code) {
            setVoucherCode(result.data.code);
          }
          if (!silent) {
            toast.success(
              `Áp dụng mã thành công! Giảm ${formatCurrency(result.data.discountAmount)}`
            );
          }
        } else {
          if (!silent) {
            toast.error(result.message || 'Mã voucher không hợp lệ');
          }
        }
      } catch {
        if (!silent) {
          toast.error('Lỗi khi kiểm tra voucher');
        }
      }
    },
    [voucherCode, user?.id, subtotal, cartItems]
  );

  const handleApplyGiftCard = useCallback(
    async (numToApply?: string, pinToApply?: string, silent = false) => {
      const num = numToApply || giftCardNumber;
      const pin = pinToApply || giftCardPin;
      if (!num.trim() || !pin.trim()) {
        if (!silent) toast.error('Vui lòng nhập đầy đủ số thẻ và mã PIN');
        return;
      }

      try {
        const response = await fetch('/api/gift-cards/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cardNumber: num, pin }),
        });
        const result = await response.json();

        if (result.success) {
          setAppliedGiftCard({
            ...result.data,
            cardNumber: num,
          });
          if (numToApply) setGiftCardNumber(numToApply);
          if (pinToApply) setGiftCardPin(pinToApply);
          if (!silent) {
            toast.success('Áp dụng thẻ quà tặng thành công!');
          }
        } else {
          if (!silent) {
            toast.error(result.message || 'Thẻ quà tặng không hợp lệ hoặc sai thông tin');
          }
        }
      } catch {
        if (!silent) {
          toast.error('Lỗi khi kiểm tra thẻ quà tặng');
        }
      }
    },
    [giftCardNumber, giftCardPin]
  );

  // Auto-apply promo code & gift card draft from sessionStorage once cart items are loaded
  useEffect(() => {
    if (cartItems.length > 0 && subtotal > 0) {
      try {
        const savedDraft = sessionStorage.getItem('toan_store_checkout_discount_draft');
        if (savedDraft) {
          const draft = JSON.parse(savedDraft);
          if (draft.promoCode && !appliedVoucher) {
            handleApplyVoucher(draft.promoCode, true);
          }
          if (draft.giftCardNumber && draft.giftCardPin && !appliedGiftCard) {
            handleApplyGiftCard(draft.giftCardNumber, draft.giftCardPin, true);
          }
        }
      } catch (e) {
        console.error('Error auto-applying discount draft:', e);
      }
    }
  }, [
    cartItems,
    subtotal,
    appliedVoucher,
    appliedGiftCard,
    handleApplyVoucher,
    handleApplyGiftCard,
  ]);

  const getOrderPaymentMethod = (method: string) => (method === 'bank' ? 'bank_transfer' : method);
  const isPaymentMethodAvailable = (method: CheckoutPaymentMethod) => paymentAvailability[method];
  const paymentOptionClass = (enabled: boolean) =>
    `flex items-center p-3 border rounded-lg ${
      enabled ? 'cursor-pointer hover:bg-gray-50' : 'cursor-not-allowed bg-gray-100 opacity-60'
    }`;

  const onSubmit = async (values: z.infer<typeof checkoutSchema>) => {
    if (loading) return;
    if (cartItems.length === 0) return toast.error('Giỏ hàng trống');
    if (!isPaymentMethodAvailable(values.paymentMethod as CheckoutPaymentMethod)) {
      form.setValue('paymentMethod', 'cod');
      return toast.error('Phương thức thanh toán này chưa được cấu hình.');
    }

    try {
      setLoading(true);

      // 1. Create Order FIRST for Bank Transfer to get Order Number for SePay
      if (values.paymentMethod === 'bank' && !isPaid && !createdOrderNumber) {
        const orderData = {
          userId: user ? user.id : null,
          items: cartItems.map((item) => ({
            productId: item.productId,
            productName: item.name,
            productImage: item.image,
            price: item.price,
            size: item.size,
            color: item.color,
            quantity: item.quantity,
          })),
          shippingAddress: {
            name: values.fullName,
            phone: values.phone,
            address: values.address,
            city: values.city,
            district: values.district,
            ward: values.ward,
          },
          phone: values.phone,
          email: values.email || user?.email || '',
          paymentMethod: getOrderPaymentMethod(values.paymentMethod),
          totalAmount: subtotal,
          shippingFee,
          tax,
          discount: voucherDiscount + giftCardDiscount + membershipDiscountAmount,
          membershipDiscount: membershipDiscountAmount,
          voucherCode: appliedVoucher?.code || null,
          voucherDiscount: voucherDiscount,
          giftcardNumber: appliedGiftCard?.cardNumber || null,
          giftcardPin: appliedGiftCard ? giftCardPin : null,
          giftcardDiscount: giftCardDiscount,
          notes: values.note,
          paymentStatus: 'pending',
          has_gift_wrapping: giftWrapping,
          gift_wrap_cost: giftWrapFee,
        };

        const response = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(orderData),
        });
        const result = await response.json();

        if (result.success) {
          const ordNum = result.data.orderNumber;
          setCreatedOrderNumber(ordNum);
          if (typeof window !== 'undefined') {
            sessionStorage.setItem(`guest_order_phone_${ordNum}`, values.phone);
            if (values.email) sessionStorage.setItem(`guest_order_email_${ordNum}`, values.email);
          }
          setShowQR(true);
          setLoading(false);
          return;
        } else {
          toast.error(result.error || result.message || 'Lỗi khi tạo đơn hàng');
          setLoading(false);
          return;
        }
      }

      // If already has order number but modal was closed
      if (values.paymentMethod === 'bank' && !isPaid && createdOrderNumber) {
        setShowQR(true);
        setLoading(false);
        return;
      }

      // Determine initial status
      let initialPaymentStatus = 'pending';
      if (values.paymentMethod === 'cod') initialPaymentStatus = 'pending';
      if (values.paymentMethod === 'bank' && isPaid) initialPaymentStatus = 'paid';
      if (values.paymentMethod === 'vnpay' || values.paymentMethod === 'momo')
        initialPaymentStatus = 'pending_payment';

      const orderData = {
        userId: user ? user.id : null,
        items: cartItems.map((item) => ({
          productId: item.productId,
          productName: item.name,
          productImage: item.image,
          price: item.price,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
        })),
        shippingAddress: {
          name: values.fullName,
          phone: values.phone,
          address: values.address,
          city: values.city,
          district: values.district,
          ward: values.ward,
        },
        phone: values.phone,
        email: values.email || user?.email || '',
        paymentMethod: getOrderPaymentMethod(values.paymentMethod),
        totalAmount: subtotal,
        shippingFee,
        tax,
        discount: voucherDiscount + giftCardDiscount + membershipDiscountAmount,
        membershipDiscount: membershipDiscountAmount,
        voucherCode: appliedVoucher?.code || null,
        voucherDiscount: voucherDiscount,
        giftcardNumber: appliedGiftCard?.cardNumber || null,
        giftcardPin: appliedGiftCard ? giftCardPin : null,
        giftcardDiscount: giftCardDiscount,
        notes: values.note,
        paymentStatus: initialPaymentStatus,
        has_gift_wrapping: giftWrapping,
        gift_wrap_cost: giftWrapFee,
      };

      // 1. Create Order (if not bank or if bank but already paid)
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      });
      const result = await response.json();

      if (!result.success) {
        toast.error(result.error || result.message || 'Lỗi khi đặt hàng');
        setLoading(false);
        return;
      }

      const orderId = result.data.orderId;
      const orderNumber = result.data.orderNumber;

      // 2. Clear Cart asynchronously (Fire and Forget) to avoid blocking the redirect
      clearCart().catch(console.error);

      // 3. Handle Payment Redirection
      if (values.paymentMethod === 'vnpay') {
        const paymentRes = await fetch('/api/payment/vnpay/create_url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId, amount: total, language: 'vn' }),
        });
        const paymentData = (await paymentRes.json()) as ApiResponse<PaymentCreateResponse> &
          PaymentCreateResponse;
        const paymentUrl = paymentData.data?.paymentUrl || paymentData.paymentUrl;
        if (paymentUrl) {
          window.location.href = paymentUrl;
          return;
        } else {
          toast.error(paymentData.error || paymentData.message || 'Lỗi tạo link thanh toán VNPay');
          router.push(`/order-success?orderNumber=${orderNumber}`);
        }
      } else if (values.paymentMethod === 'momo') {
        const paymentRes = await fetch('/api/payment/momo/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId, amount: total }),
        });
        const paymentData = (await paymentRes.json()) as ApiResponse<PaymentCreateResponse> &
          PaymentCreateResponse;
        const payUrl = paymentData.data?.payUrl || paymentData.payUrl;
        if (payUrl) {
          window.location.href = payUrl;
          return;
        } else {
          toast.error(paymentData.error || paymentData.message || 'Lỗi tạo link thanh toán Momo');
          router.push(`/order-success?orderNumber=${orderNumber}`);
        }
      } else {
        // COD or bank transfer order already waiting for SePay auto-confirmation.
        router.push(`/order-success?orderNumber=${orderNumber}`);
      }
    } catch (error) {
      console.error('Lỗi khi đặt hàng:', error);
      toast.error('Lỗi khi đặt hàng. Vui lòng thử lại.');
      setLoading(false);
    }
  };

  // Helper to finish the QR step. SePay confirms the transfer asynchronously via webhook.
  const handleQRPaymentConfirmed = () => {
    setIsPaid(true);
    setShowQR(false);

    // After SePay, we can just redirect to success page because the order is already created
    if (createdOrderNumber) {
      clearCart().catch(console.error);
      router.push(`/order-success?orderNumber=${createdOrderNumber}`);
      return;
    }
    // since we can't easily pass the event 'e' here, we construct a fake one or extract submit logic.
    // calls form submit programmatically or just reuse logic
    const values = form.getValues();
    submitOrderAfterPayment(values);
  };

  const handleCloseQRModal = () => {
    setShowQR(false);
    if (createdOrderNumber) {
      clearCart().catch(console.error);
      router.push(`/order-success?orderNumber=${createdOrderNumber}`);
    }
  };

  const submitOrderAfterPayment = async (values: z.infer<typeof checkoutSchema>) => {
    if (!user) return;
    try {
      setLoading(true);
      const orderData = {
        userId: user.id,
        items: cartItems.map((item) => ({
          productId: item.productId,
          productName: item.name,
          productImage: item.image,
          price: item.price,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
        })),
        shippingAddress: {
          name: values.fullName,
          phone: values.phone,
          address: values.address,
          city: values.city,
          district: values.district,
          ward: values.ward,
        },
        phone: values.phone,
        email: values.email || user?.email || '',
        paymentMethod: getOrderPaymentMethod(values.paymentMethod),
        totalAmount: subtotal,
        shippingFee,
        tax,
        discount: voucherDiscount + giftCardDiscount + membershipDiscountAmount,
        membershipDiscount: membershipDiscountAmount,
        voucherCode: appliedVoucher?.code || null,
        voucherDiscount: voucherDiscount,
        giftcardNumber: appliedGiftCard?.cardNumber || null,
        giftcardPin: appliedGiftCard ? giftCardPin : null,
        giftcardDiscount: giftCardDiscount,
        notes: `${values.note} [Đã thanh toán chuyển khoản]`,
        paymentStatus: 'paid',
        has_gift_wrapping: giftWrapping,
        gift_wrap_cost: giftWrapFee,
      };
      // 3. Create Order
      const orderResponse = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      });

      const orderResult = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(orderResult.error || orderResult.message || 'Đặt hàng thất bại');
      }

      // 4. Save address if valid and user wants to (logic to be added if needed, currently implicitly saved in order)
      // If we want to save to user_addresses table, we should have a checkbox "Save to address book"
      // For now, we rely on the order saving the address snapshot.
      // IF existing logic was here to save address, REMOVE it or wrap in if (saveAddress) check.

      // Clear cart asynchronously
      clearCart().catch(console.error);
      router.push(`/order-success?orderNumber=${orderResult.data.orderNumber}`);
    } catch (error) {
      console.error('Lỗi khi đặt hàng:', error);
      toast.error('Lỗi khi đặt hàng. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">{t.common.login}</h2>
          <p className="text-gray-600 mb-6">{t.auth.sign_in_title}</p>
          <Link href="/sign-in">
            <Button className="rounded-full">{t.common.login}</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">{t.cart.empty}</h2>
          <p className="text-gray-600 mb-6">{t.cart.empty_desc}</p>
          <Link href="/cart">
            <Button className="rounded-full">{t.cart.bag}</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="toan-container py-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold">{t.checkout.title}</h1>
            <Link href="/cart" className="text-zinc-600 hover:text-zinc-800">
              ← {t.orders.back_home || 'Back to Cart'}
            </Link>
          </div>
        </div>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit, (errors) => {
            console.error('Validation Errors:', errors);
            toast.error('Vui lòng kiểm tra và điền đầy đủ thông tin giao hàng');
          })}
          className="toan-container py-8"
          autoComplete="off"
        >
          {/* Progress Stepper */}
          <div className="mb-8">
            <div className="bg-white rounded-lg p-6 border shadow-sm max-w-4xl mx-auto">
              <div className="relative flex items-center justify-between">
                {/* Background Line */}
                <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-gray-200 z-0" />

                {/* Active progress indicator line */}
                <div
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-black transition-all duration-300 z-0"
                  style={{
                    width: currentStep === 1 ? '0%' : currentStep === 2 ? '50%' : '100%',
                  }}
                />

                {[
                  { id: 1, label: t.checkout.shipping_address || 'Vận chuyển', icon: MapPin },
                  { id: 2, label: t.checkout.payment || 'Thanh toán', icon: CreditCard },
                  { id: 3, label: t.cart.summary || 'Xác nhận', icon: Eye },
                ].map((step) => {
                  const Icon = step.icon;
                  const isCompleted = currentStep > step.id;
                  const isActive = currentStep === step.id;

                  return (
                    <div key={step.id} className="flex flex-col items-center flex-1 relative z-10">
                      <button
                        type="button"
                        onClick={async () => {
                          if (step.id < currentStep) {
                            setCurrentStep(step.id);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          } else if (step.id === 2 && currentStep === 1) {
                            await handleNextToPayment();
                          } else if (step.id === 3) {
                            if (currentStep === 1) {
                              let isValid1 = false;
                              if (!useNewAddress && selectedAddressId) {
                                isValid1 = true;
                              } else {
                                isValid1 = await form.trigger([
                                  'fullName',
                                  'phone',
                                  'address',
                                  'city',
                                  'district',
                                  'ward',
                                ]);
                              }
                              if (isValid1) {
                                const isValid2 = await form.trigger(['paymentMethod']);
                                if (isValid2) {
                                  setCurrentStep(3);
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                } else {
                                  setCurrentStep(2);
                                  toast.error('Vui lòng chọn phương thức thanh toán');
                                }
                              } else {
                                toast.error(
                                  'Vui lòng điền đầy đủ và chính xác thông tin giao nhận'
                                );
                              }
                            } else if (currentStep === 2) {
                              await handleNextToReview();
                            }
                          }
                        }}
                        className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                          isCompleted
                            ? 'bg-black border-black text-white hover:bg-zinc-800'
                            : isActive
                              ? 'bg-white border-black text-black ring-4 ring-black/10'
                              : 'bg-white border-gray-300 text-gray-400'
                        }`}
                      >
                        {isCompleted ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                      </button>
                      <span
                        className={`text-xs md:text-sm mt-2 font-medium transition-colors duration-300 ${
                          isActive ? 'text-black font-semibold' : 'text-gray-500'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {/* STEP 1: SHIPPING */}
              {currentStep === 1 && (
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <h2 className="text-xl font-helvetica-medium mb-6">
                    {t.checkout.shipping_address}
                  </h2>

                  {/* Address Selection */}
                  {addresses.length > 0 && (
                    <div className="mb-6">
                      <label className="block text-sm font-medium mb-3">
                        {t.checkout.delivery_options}
                      </label>
                      <div className="space-y-3">
                        {addresses.map((address) => (
                          <div
                            key={address.id}
                            className={`p-4 border-2 rounded-lg transition-colors ${
                              selectedAddressId === address.id && !useNewAddress
                                ? 'border-black bg-gray-50'
                                : 'border-gray-300 hover:border-gray-400'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <input
                                type="radio"
                                name="selectedAddress"
                                checked={selectedAddressId === address.id && !useNewAddress}
                                onChange={() => handleAddressSelect(address.id)}
                                onClick={() => handleAddressSelect(address.id)}
                                className="mt-1 cursor-pointer"
                              />
                              <div
                                className="flex-1 cursor-pointer"
                                onClick={() => handleAddressSelect(address.id)}
                              >
                                <div className="flex items-center gap-2 mb-1">
                                  <p className="font-semibold">{address.recipient_name}</p>
                                  {address.label && (
                                    <span className="px-2 py-0.5 bg-gray-200 text-xs rounded">
                                      {address.label}
                                    </span>
                                  )}
                                  {address.is_default === 1 && (
                                    <span className="px-2 py-0.5 bg-zinc-500 text-white text-xs rounded">
                                      {t.common.default}
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-gray-600">{address.phone}</p>
                                <p className="text-sm text-gray-600">
                                  {address.address_line}
                                  {address.state && `, ${address.state}`}
                                  {address.city && `, ${address.city}`}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(
                                    '/account/settings?tab=addresses&returnUrl=/checkout'
                                  );
                                }}
                                className="px-3 py-1 text-sm border border-gray-300 rounded-full hover:border-black transition-colors"
                              >
                                {t.common.edit}
                              </button>
                            </div>
                          </div>
                        ))}

                        {/* Use New Address Option */}
                        <div
                          onClick={() => setUseNewAddress(true)}
                          className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                            useNewAddress
                              ? 'border-black bg-gray-50'
                              : 'border-gray-300 hover:border-gray-400'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="radio"
                              name="selectedAddress"
                              checked={useNewAddress}
                              onChange={() => setUseNewAddress(true)}
                              className="mt-1"
                            />
                            <div>
                              <p className="font-semibold">+ {t.common.add_address}</p>
                              <p className="text-sm text-gray-600">{t.checkout.contact_info}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Show form if using new address or no addresses */}
                  {(useNewAddress || addresses.length === 0) && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="fullName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Họ và tên *</FormLabel>
                              <FormControl>
                                <Input placeholder="Nguyễn Văn A" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="phone"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Số điện thoại *</FormLabel>
                              <FormControl>
                                <Input placeholder="0901234567" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input placeholder="email@example.com" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="address"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Địa chỉ *</FormLabel>
                            <FormControl>
                              <Input
                                id="checkout-address-input"
                                placeholder="Số nhà, đường..."
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormField
                          control={form.control}
                          name="city"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Tỉnh / Thành phố *</FormLabel>
                              <FormControl>
                                <select
                                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 w-full"
                                  {...field}
                                >
                                  <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                                  <option value="Hà Nội">Hà Nội</option>
                                  <option value="Đà Nẵng">Đà Nẵng</option>
                                  <option value="Cần Thơ">Cần Thơ</option>
                                  <option value="Hải Phòng">Hải Phòng</option>
                                </select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="district"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Quận / Huyện *</FormLabel>
                              <FormControl>
                                <Input placeholder="Quận/Huyện" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="ward"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Phường / Xã *</FormLabel>
                              <FormControl>
                                <Input placeholder="Phường/Xã" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  )}

                  {/* Next Step Button for Shipping */}
                  <div className="mt-8 pt-6 border-t flex justify-end">
                    <Button
                      type="button"
                      onClick={handleNextToPayment}
                      className="rounded-full px-8 bg-black hover:bg-zinc-800 text-white font-medium flex items-center gap-2"
                    >
                      {isVi ? 'Tiếp tục thanh toán' : 'Continue to Payment'}
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* STEP 2: PAYMENT & OPTIONS */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div className="bg-white rounded-lg shadow-sm border p-6">
                    <h2 className="text-xl font-helvetica-medium mb-6">{t.checkout.payment}</h2>
                    <FormField
                      control={form.control}
                      name="paymentMethod"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormControl>
                            <div className="space-y-3">
                              <div className="space-y-3">
                                <label
                                  className={paymentOptionClass(isPaymentMethodAvailable('cod'))}
                                >
                                  <input
                                    type="radio"
                                    {...field}
                                    value="cod"
                                    checked={field.value === 'cod'}
                                    disabled={!isPaymentMethodAvailable('cod')}
                                    className="mr-3"
                                  />
                                  <div>
                                    <div className="font-medium">{t.checkout.cod}</div>
                                    <div className="text-sm text-gray-600">
                                      {t.checkout.cod_desc}
                                    </div>
                                  </div>
                                </label>
                                <label
                                  className={paymentOptionClass(isPaymentMethodAvailable('bank'))}
                                >
                                  <input
                                    type="radio"
                                    {...field}
                                    value="bank"
                                    checked={field.value === 'bank'}
                                    disabled={!isPaymentMethodAvailable('bank')}
                                    className="mr-3"
                                  />
                                  <div>
                                    <div className="font-medium">{t.checkout.bank_transfer}</div>
                                    <div className="text-sm text-gray-600">
                                      {t.checkout.bank_transfer_desc}
                                    </div>
                                  </div>
                                </label>
                                <label
                                  className={paymentOptionClass(isPaymentMethodAvailable('momo'))}
                                >
                                  <input
                                    type="radio"
                                    {...field}
                                    value="momo"
                                    checked={field.value === 'momo'}
                                    disabled={!isPaymentMethodAvailable('momo')}
                                    className="mr-3"
                                  />
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-medium">{t.checkout.momo}</span>
                                      {!isPaymentMethodAvailable('momo') && (
                                        <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-700">
                                          Chưa cấu hình
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-sm text-gray-600">
                                      {t.checkout.momo_desc}
                                    </div>
                                  </div>
                                </label>
                              </div>
                              <div className="space-y-3 mt-3">
                                <label
                                  className={paymentOptionClass(isPaymentMethodAvailable('vnpay'))}
                                >
                                  <input
                                    type="radio"
                                    {...field}
                                    value="vnpay"
                                    checked={field.value === 'vnpay'}
                                    disabled={!isPaymentMethodAvailable('vnpay')}
                                    className="mr-3"
                                  />
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-medium">
                                        {t.checkout.vnpay} / ATM / QR
                                      </span>
                                      {!isPaymentMethodAvailable('vnpay') && (
                                        <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-700">
                                          Chưa cấu hình
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-sm text-gray-600">
                                      {t.checkout.vnpay_desc}
                                    </div>
                                  </div>
                                </label>
                              </div>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="bg-white rounded-lg shadow-sm border p-6">
                    <h2 className="text-xl font-helvetica-medium mb-4">{t.checkout.order_note}</h2>
                    <FormField
                      control={form.control}
                      name="note"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <textarea
                              rows={3}
                              placeholder={t.checkout.note_placeholder}
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-black focus:border-transparent"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Gift Wrapping Option */}
                  <div className="bg-white rounded-lg shadow-sm border p-6">
                    <h2 className="text-xl font-helvetica-medium mb-4">{t.checkout.gift_wrap}</h2>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={giftWrapping}
                        onChange={(e) => setGiftWrapping(e.target.checked)}
                        className="mt-1 w-4 h-4"
                      />
                      <div>
                        <span className="font-medium flex items-center gap-2">
                          {t.checkout.gift_wrap_title} <Gift className="w-4 h-4 text-zinc-500" />
                        </span>
                        <p className="text-sm text-gray-600 mt-1">{t.checkout.gift_wrap_desc}</p>
                        <p className="text-sm font-medium text-black mt-1">
                          + {formatCurrency(giftWrapFee)}
                        </p>
                      </div>
                    </label>
                  </div>

                  {/* Navigation Buttons for Payment */}
                  <div className="mt-8 pt-6 border-t flex justify-between">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setCurrentStep(1);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="rounded-full px-6 border-zinc-300 hover:bg-zinc-50"
                    >
                      {isVi ? 'Quay lại' : 'Back'}
                    </Button>
                    <Button
                      type="button"
                      onClick={handleNextToReview}
                      className="rounded-full px-8 bg-black hover:bg-zinc-800 text-white font-medium flex items-center gap-2"
                    >
                      {isVi ? 'Xem lại đơn hàng' : 'Review Order'}
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* STEP 3: REVIEW & CONFIRM */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <div className="bg-white rounded-lg shadow-sm border p-6 space-y-6">
                    <h2 className="text-2xl font-bold border-b pb-3 text-zinc-900 flex items-center gap-2">
                      <Eye className="w-6 h-6" />
                      {isVi ? 'Xác nhận đơn hàng' : 'Review & Confirm'}
                    </h2>

                    {/* Shipping Summary */}
                    <div className="space-y-3">
                      <h3 className="font-semibold text-lg flex items-center gap-2 text-zinc-800">
                        <MapPin className="w-5 h-5 text-zinc-500" />
                        {t.checkout.shipping_address}
                      </h3>
                      <div className="bg-zinc-50 p-4 rounded-lg border border-zinc-200 text-sm md:text-base space-y-1">
                        <p className="font-semibold text-zinc-900">{form.getValues('fullName')}</p>
                        <p className="text-zinc-700">
                          {isVi ? 'SĐT' : 'Phone'}: {form.getValues('phone')}
                        </p>
                        {form.getValues('email') && (
                          <p className="text-zinc-700">Email: {form.getValues('email')}</p>
                        )}
                        <p className="text-zinc-700">
                          {form.getValues('address')}, {form.getValues('ward')},{' '}
                          {form.getValues('district')}, {form.getValues('city')}
                        </p>
                      </div>
                    </div>

                    {/* Payment Summary */}
                    <div className="space-y-3 pt-2">
                      <h3 className="font-semibold text-lg flex items-center gap-2 text-zinc-800">
                        <CreditCard className="w-5 h-5 text-zinc-500" />
                        {t.checkout.payment}
                      </h3>
                      <div className="bg-zinc-50 p-4 rounded-lg border border-zinc-200 text-sm md:text-base">
                        <p className="font-semibold text-zinc-900">
                          {form.getValues('paymentMethod') === 'cod' && t.checkout.cod}
                          {form.getValues('paymentMethod') === 'bank' && t.checkout.bank_transfer}
                          {form.getValues('paymentMethod') === 'momo' && t.checkout.momo}
                          {form.getValues('paymentMethod') === 'vnpay' && t.checkout.vnpay}
                        </p>
                        <p className="text-xs text-zinc-500 mt-1">
                          {form.getValues('paymentMethod') === 'cod' && t.checkout.cod_desc}
                          {form.getValues('paymentMethod') === 'bank' &&
                            t.checkout.bank_transfer_desc}
                          {form.getValues('paymentMethod') === 'momo' && t.checkout.momo_desc}
                          {form.getValues('paymentMethod') === 'vnpay' && t.checkout.vnpay_desc}
                        </p>
                      </div>
                    </div>

                    {/* Gift Wrapping & Note Summary */}
                    {(giftWrapping || form.getValues('note')) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        {giftWrapping && (
                          <div className="space-y-2">
                            <h3 className="font-semibold text-zinc-800 flex items-center gap-2">
                              <Gift className="w-5 h-5 text-zinc-500" />
                              {isVi ? 'Dịch vụ gói quà' : 'Gift Wrapping Service'}
                            </h3>
                            <div className="bg-zinc-50 p-4 rounded-lg border border-zinc-200 text-sm text-zinc-700">
                              {isVi ? 'Đã chọn gói quà' : 'Gift wrapping selected'} (+
                              {formatCurrency(giftWrapFee)})
                            </div>
                          </div>
                        )}
                        {form.getValues('note') && (
                          <div className="space-y-2">
                            <h3 className="font-semibold text-zinc-800">
                              {isVi ? 'Ghi chú đơn hàng' : 'Order Notes'}
                            </h3>
                            <div className="bg-zinc-50 p-4 rounded-lg border border-zinc-200 text-sm italic text-zinc-700">
                              "{form.getValues('note')}"
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Order Items List */}
                    <div className="space-y-3 pt-2">
                      <h3 className="font-semibold text-lg text-zinc-800">
                        {t.checkout.items_purchased ||
                          (isVi ? 'Sản phẩm đặt mua' : 'Purchased Items')}{' '}
                        ({cartItems.reduce((acc, item) => acc + item.quantity, 0)})
                      </h3>
                      <div className="border rounded-lg overflow-hidden divide-y bg-white">
                        {cartItems.map((item) => (
                          <div
                            key={`${item.productId}-${item.size || ''}-${item.color || ''}`}
                            className="p-4 flex gap-4 items-center"
                          >
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-16 h-16 object-cover rounded-md border"
                            />
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-zinc-900 truncate">{item.name}</h4>
                              <p className="text-sm text-zinc-500 mt-1">
                                {item.color && `${isVi ? 'Màu' : 'Color'}: ${item.color}`}
                                {item.color && item.size && ' | '}
                                {item.size && `Size: ${item.size}`}
                              </p>
                              <p className="text-sm text-zinc-500 mt-0.5">
                                {isVi ? 'Số lượng' : 'Quantity'}: {item.quantity}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold">
                                {formatCurrency(item.price * item.quantity)}
                              </p>
                              {item.quantity > 1 && (
                                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                                  {formatCurrency(item.price)} / {isVi ? 'sản phẩm' : 'item'}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Navigation Buttons for Review */}
                  <div className="mt-8 pt-6 border-t flex justify-start">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setCurrentStep(2);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="rounded-full px-6 border-zinc-300 hover:bg-zinc-50"
                    >
                      {isVi ? 'Quay lại' : 'Back'}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="bg-white rounded-lg shadow-sm border p-6 sticky top-4">
                <h2 className="text-xl font-helvetica-medium mb-6">{t.checkout.order_summary}</h2>

                {/* Voucher Section - visible at all Steps */}
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">{t.footer.vouchers}</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={voucherCode}
                      onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                      placeholder={t.checkout.voucher_placeholder}
                      className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                    <Button
                      type="button"
                      onClick={() => handleApplyVoucher()}
                      className="bg-black text-white hover:bg-gray-800"
                      size="sm"
                    >
                      {t.cart.apply || 'Áp dụng'}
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
                      {isVi ? 'Chọn từ Ví Voucher của bạn' : 'Select from your Voucher Wallet'}
                    </span>
                  </button>
                  {appliedVoucher && (
                    <div className="mt-2 p-2 bg-emerald-50 border border-emerald-200 rounded text-sm text-emerald-800">
                      <div className="flex justify-between items-center mb-1 font-semibold text-emerald-700">
                        <span>✓ {appliedVoucher.code}</span>
                        <span className="text-emerald-600 font-bold">
                          -{formatCurrency(appliedVoucher.discountAmount)}
                        </span>
                      </div>
                      <p className="opacity-90">{appliedVoucher.description}</p>
                      {appliedVoucher.expirationDate && (
                        <p className="text-[10px] uppercase mt-1 opacity-75">
                          Hạn dùng: {formatDate(appliedVoucher.expirationDate)}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Gift Card Section - visible at all Steps */}
                <div className="mb-4 pb-4 border-b">
                  <label className="block text-sm font-medium mb-2">{t.checkout.gift_card}</label>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={giftCardNumber}
                      onChange={(e) => setGiftCardNumber(e.target.value)}
                      placeholder={t.checkout.gift_card_number}
                      maxLength={16}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-black focus:border-transparent"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={giftCardPin}
                        onChange={(e) => setGiftCardPin(e.target.value)}
                        placeholder={t.checkout.gift_card_pin}
                        maxLength={4}
                        className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                      <Button
                        type="button"
                        onClick={() => handleApplyGiftCard()}
                        className="bg-black text-white hover:bg-gray-800"
                        size="sm"
                      >
                        {t.cart.apply || 'Áp dụng'}
                      </Button>
                    </div>
                    {appliedGiftCard && (
                      <div className="mt-2 p-2 bg-emerald-50 border border-emerald-200 rounded text-sm text-emerald-800">
                        <div className="flex justify-between items-center mb-1 font-semibold text-emerald-700">
                          <span>
                            ✓ Gift Card ({appliedGiftCard.cardNumber.slice(-4).padStart(16, '*')})
                          </span>
                          <span className="text-emerald-600 font-bold">
                            -{formatCurrency(giftCardDiscount)}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs opacity-90">
                          <span>Số dư còn lại:</span>
                          <span>{formatCurrency(appliedGiftCard.balance)}</span>
                        </div>
                        {appliedGiftCard.expiresAt && (
                          <p className="text-[10px] uppercase mt-1 opacity-75">
                            Hạn dùng: {formatDate(appliedGiftCard.expiresAt)}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-3 pt-4">
                  <div className="flex justify-between">
                    <span>{t.cart.subtotal}:</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.checkout.shipping_fee}:</span>
                    <span>
                      {shippingFee === 0 ? (
                        <span className="text-zinc-600">{t.checkout.free}</span>
                      ) : (
                        formatCurrency(shippingFee)
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.cart.tax}:</span>
                    <span>{formatCurrency(tax)}</span>
                  </div>
                  {voucherDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>{t.footer.vouchers}:</span>
                      <span>-{formatCurrency(voucherDiscount)}</span>
                    </div>
                  )}
                  {membershipDiscountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span className="flex items-center gap-1">
                        {isVi ? 'Chiết khấu' : 'Member Discount'}{' '}
                        {tier.charAt(0).toUpperCase() + tier.slice(1)}:
                      </span>
                      <span>-{formatCurrency(membershipDiscountAmount)}</span>
                    </div>
                  )}
                  {giftCardDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>{isVi ? 'Thẻ quà tặng' : 'Gift Card'}:</span>
                      <span>-{formatCurrency(giftCardDiscount)}</span>
                    </div>
                  )}
                  {giftWrapping && (
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-2">
                        <Gift className="w-4 h-4 text-zinc-500" />
                        {isVi ? 'Gói quà tặng' : 'Gift Wrapping'}:
                      </span>
                      <span>+{formatCurrency(giftWrapFee)}</span>
                    </div>
                  )}
                  <hr />
                  <div className="flex justify-between font-helvetica-medium text-lg">
                    <span>{t.cart.total}:</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>

                {/* Dynamic Sidebar Button based on Step */}
                {currentStep === 1 && (
                  <Button
                    type="button"
                    onClick={handleNextToPayment}
                    disabled={loading}
                    size="lg"
                    className="w-full mt-6 rounded-full font-medium transition-all bg-black hover:bg-zinc-800 text-white flex items-center justify-center gap-2"
                  >
                    {isVi ? 'Tiếp tục thanh toán' : 'Continue to Payment'}
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                )}
                {currentStep === 2 && (
                  <Button
                    type="button"
                    onClick={handleNextToReview}
                    disabled={loading}
                    size="lg"
                    className="w-full mt-6 rounded-full font-medium transition-all bg-black hover:bg-zinc-800 text-white flex items-center justify-center gap-2"
                  >
                    {isVi ? 'Xem lại đơn hàng' : 'Review Order'}
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                )}
                {currentStep === 3 && (
                  <Button
                    type="submit"
                    disabled={loading}
                    size="lg"
                    className="w-full mt-6 rounded-full font-medium transition-colors bg-black hover:bg-zinc-800 text-white"
                  >
                    {loading
                      ? t.checkout.processing
                      : `${t.checkout.place_order} • ${formatCurrency(total)}`}
                  </Button>
                )}

                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center text-sm text-gray-600">
                    <Lock className="w-4 h-4 mr-2" />
                    {t.common.security ||
                      (isVi ? 'Giao dịch an toàn & bảo mật' : 'Secure Transaction')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      </Form>

      {/* QR Code Modal */}
      {showQR && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-lg">
                {isVi ? 'Thanh toán chuyển khoản QR' : 'QR Payment'}
              </h3>
              <button onClick={handleCloseQRModal} className="text-gray-500 hover:text-black">
                ✕
              </button>
            </div>
            <PaymentQRCode
              amount={total}
              description={
                createdOrderNumber ? `${createdOrderNumber}` : `Thanh toan don hang ${user?.email}`
              }
            />
            <div className="mt-4 space-y-2">
              <Button
                onClick={handleQRPaymentConfirmed}
                disabled={loading}
                className="w-full bg-black text-white hover:bg-gray-800"
              >
                {loading
                  ? t.checkout.processing
                  : isVi
                    ? 'Hoàn tất, chờ SePay xác nhận'
                    : 'Done, waiting for SePay confirmation'}
              </Button>
              <Button
                onClick={handleCloseQRModal}
                variant="outline"
                className="w-full border-gray-300 hover:bg-gray-50"
              >
                {isVi ? 'Đóng, tôi sẽ chuyển khoản sau' : 'Close, I will pay later'}
              </Button>
            </div>
          </div>
        </div>
      )}
      {process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY && (
        <Script
          src={`https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}&libraries=places&language=vi`}
          strategy="afterInteractive"
          onLoad={() => {
            setGoogleMapsLoaded(true);
          }}
        />
      )}

      {/* Voucher Selector Modal */}
      <VoucherSelectorModal
        isOpen={showVoucherModal}
        onClose={() => setShowVoucherModal(false)}
        onSelectVoucher={(code) => handleApplyVoucher(code)}
        currentSubtotal={subtotal}
        appliedCode={appliedVoucher?.code}
      />
    </div>
  );
}
