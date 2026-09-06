'use client';

import React, { useState } from 'react';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useModal } from '@/contexts/ModalContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRouter } from 'next/navigation';
import { ShoppingCart } from 'lucide-react';

import toast from 'react-hot-toast';

interface AddToCartButtonProps {
  productId: number;
  size?: string;
  color?: string;
  quantity?: number;
  disabled?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export default function AddToCartButton({
  productId,
  size,
  color,
  quantity = 1,
  disabled = false,
  className = '',
  children,
}: AddToCartButtonProps) {
  const [loading, setLoading] = useState(false);
  const { addToCart } = useCart();
  const { user } = useAuth();
  const { showAlert } = useModal();
  const { language } = useLanguage();
  const isEn = language === 'en';
  const router = useRouter();

  const handleAddToCart = async () => {
    if (!user) {
      showAlert({
        title: isEn ? 'Sign In Required' : 'Xác nhận thông tin',
        message: isEn
          ? 'Please sign in to add products to your cart.'
          : 'Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.',
        type: 'auth',
        onConfirm: () => router.push('/sign-in'),
      });
      return;
    }

    setLoading(true);
    const success = await addToCart(productId, quantity, size, color);
    setLoading(false);

    if (success) {
      toast.success(isEn ? 'Added product to cart!' : 'Đã thêm sản phẩm vào giỏ hàng!');
    }
  };

  return (
    <button
      onClick={handleAddToCart}
      disabled={disabled || loading}
      className={`
        relative overflow-hidden
        bg-black text-white font-medium
        px-6 py-4 rounded-full
        transition-all duration-300
        ${
          disabled || loading
            ? 'opacity-50 cursor-not-allowed bg-gray-400'
            : 'hover:bg-gray-800 active:bg-black hover:scale-[1.02]'
        }
        ${className}
      `}
    >
      {loading ? (
        <div className="flex items-center justify-center space-x-2">
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
          <span>Đang thêm...</span>
        </div>
      ) : (
        children || (
          <div className="flex items-center justify-center space-x-2">
            <ShoppingCart size={20} />
            <span>Thêm vào giỏ hàng</span>
          </div>
        )
      )}
    </button>
  );
}
