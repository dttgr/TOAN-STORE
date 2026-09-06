'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Bell, X, Check } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface BackInStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId: number;
  productName: string;
  size?: string;
}

export default function BackInStockModal({
  isOpen,
  onClose,
  productId,
  productName,
  size,
}: BackInStockModalProps) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);

    try {
      const res = await fetch('/api/products/back-in-stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, size, email }),
      });
      const json = await res.json();
      if (json.success) {
        setSubmitted(true);
      } else {
        toast.error(json.error || (isEn ? 'Subscription failed' : 'Đăng ký thất bại'));
      }
    } catch (err) {
      console.error('Back in stock submit error:', err);
      toast.error(isEn ? 'An error occurred, please try again' : 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-zinc-100 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-black rounded-full transition"
          aria-label={isEn ? 'Close' : 'Đóng'}
        >
          <X className="w-5 h-5" />
        </button>

        {!submitted ? (
          <div>
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mb-4">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-zinc-900 mb-1">
              {isEn ? 'Back In Stock Notification' : 'Thông Báo Khi Có Hàng'}
            </h3>
            <p className="text-xs text-zinc-500 mb-4">
              {isEn ? (
                <>
                  Product <strong className="text-zinc-800">{productName}</strong>{' '}
                  {size ? `(Size ${size})` : ''} is currently out of stock. Enter your email to get
                  notified as soon as it is back!
                </>
              ) : (
                <>
                  Sản phẩm <strong className="text-zinc-800">{productName}</strong>{' '}
                  {size ? `(Size ${size})` : ''} hiện đang hết hàng. Nhập email của bạn để nhận
                  thông báo ngay khi kho hàng được cập nhật!
                </>
              )}
            </p>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  {isEn ? 'Notification Email' : 'Email nhận thông báo'}
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-2.5 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-black text-white rounded-full font-medium"
              >
                {loading
                  ? isEn
                    ? 'Subscribing...'
                    : 'Đang đăng ký...'
                  : isEn
                    ? 'Notify Me'
                    : 'Nhận thông báo'}
              </Button>
            </form>
          </div>
        ) : (
          <div className="text-center py-4">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <Check className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-zinc-900 mb-1">
              {isEn ? 'Subscription Successful!' : 'Đăng Ký Thành Công!'}
            </h3>
            <p className="text-xs text-zinc-500 mb-6">
              {isEn ? (
                <>
                  We will automatically email <strong>{email}</strong> once this item is back in
                  stock.
                </>
              ) : (
                <>
                  Hệ thống sẽ tự động gửi email cho <strong>{email}</strong> ngay khi sản phẩm có
                  hàng lại.
                </>
              )}
            </p>
            <Button onClick={onClose} className="w-full rounded-full bg-black text-white">
              {isEn ? 'Close' : 'Đóng'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
