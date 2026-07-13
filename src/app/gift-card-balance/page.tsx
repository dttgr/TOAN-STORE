'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatDate, formatDateTime, formatCurrency } from '@/lib/utils/date-utils';

type GiftCardTransaction = {
  id: number;
  type: 'purchase' | 'redeem' | 'refund' | 'adjustment' | string;
  amount: number | string;
  balanceBefore: number | string;
  balanceAfter: number | string;
  description: string | null;
  orderId: number | null;
  createdAt: string;
};

export default function GiftCardBalancePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [cardNumber, setCardNumber] = useState('');
  const [pin, setPin] = useState('');
  const [balanceData, setBalanceData] = useState<{
    balance: number;
    expiresAt: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<GiftCardTransaction[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Clear form when user logs out
  useEffect(() => {
    if (!user) {
      setCardNumber('');
      setPin('');
      setBalanceData(null);
      setError('');
    }
  }, [user]);

  const handleCheckBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setBalanceData(null);
    setShowHistory(false);

    try {
      const response = await fetch('/api/gift-cards/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ cardNumber, pin }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        if (response.status === 429) {
          throw new Error(
            data.message || 'Bạn đã kiểm tra sai quá nhiều lần. Vui lòng thử lại sau 30 phút.'
          );
        } else if (response.status === 403) {
          throw new Error(
            data.message || 'Thẻ quà tặng này đã bị khóa do nhập sai mã PIN nhiều lần.'
          );
        }
        throw new Error(
          data.message || 'Không thể kiểm tra số dư. Vui lòng kiểm tra lại thông tin.'
        );
      }

      if (data.data?.balance !== undefined) {
        setBalanceData({
          balance: data.data.balance,
          expiresAt: data.data.expiresAt,
        });
      } else {
        throw new Error('Không tìm thấy thông tin thẻ quà tặng');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Đã xảy ra lỗi khi kiểm tra số dư';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    if (!cardNumber || !pin) return;

    setLoadingHistory(true);
    setError('');
    try {
      const response = await fetch('/api/gift-cards/history', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ cardNumber, pin }),
      });
      const data = await response.json();

      if (data.success && data.data?.transactions) {
        setHistory(data.data.transactions);
        setShowHistory(true);
      } else {
        throw new Error(data.message || 'Không thể tải lịch sử giao dịch.');
      }
    } catch (err) {
      console.error('Lỗi khi tải lịch sử:', err);
      const errorMessage =
        err instanceof Error ? err.message : 'Đã xảy ra lỗi khi tải lịch sử giao dịch';
      setError(errorMessage);
    } finally {
      setLoadingHistory(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-4xl font-bold mb-4">{t.giftCardBalance.title}</h1>
          <p className="text-gray-600 mb-8">{t.giftCardBalance.subtitle}</p>

          <div className="bg-white rounded-lg p-8 shadow-sm">
            <form onSubmit={handleCheckBalance} className="space-y-6">
              <div>
                <label htmlFor="cardNumber" className="block text-sm font-medium mb-2">
                  {t.giftCardBalance.cardNumberLabel}
                </label>
                <input
                  type="text"
                  id="cardNumber"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder={t.giftCardBalance.cardNumberPlaceholder}
                  required
                  autoComplete="off"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="pin" className="block text-sm font-medium mb-2">
                  {t.giftCardBalance.pinLabel}
                </label>
                <input
                  type="text"
                  id="pin"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder={t.giftCardBalance.pinPlaceholder}
                  required
                  maxLength={4}
                  autoComplete="off"
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>

              {error && (
                <div className="bg-rose-50 border border-rose-100 rounded-lg p-4">
                  <p className="text-rose-700 text-sm font-medium">{error}</p>
                </div>
              )}

              {balanceData !== null && (
                <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-6">
                  <h3 className="text-lg font-helvetica-medium mb-2">
                    {t.giftCardBalance.cardBalanceTitle}
                  </h3>
                  <p className="text-3xl font-bold text-zinc-800 mb-2">
                    {formatCurrency(balanceData.balance)}
                  </p>
                  {balanceData.expiresAt && (
                    <p className="text-sm text-gray-600 mb-4">
                      {t.giftCardBalance.expiresAt}:{' '}
                      <span className="font-medium">{formatDate(balanceData.expiresAt)}</span>
                    </p>
                  )}
                  <button
                    onClick={loadHistory}
                    disabled={loadingHistory}
                    className="text-sm text-zinc-600 hover:text-zinc-800 underline"
                  >
                    {loadingHistory
                      ? t.giftCardBalance.loadingHistory
                      : t.giftCardBalance.viewHistory}
                  </button>
                </div>
              )}

              {showHistory && (
                <div className="mt-6 border-t pt-6">
                  <h3 className="text-lg font-helvetica-medium mb-4">
                    {t.giftCardBalance.historyTitle}
                  </h3>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {history.length === 0 ? (
                      <p className="text-center py-4 text-gray-500 italic">
                        {t.giftCardBalance.emptyHistory}
                      </p>
                    ) : (
                      history.map((transaction) => (
                        <div key={transaction.id} className="bg-gray-50 rounded-lg p-4 border">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <p className="font-medium">
                                {transaction.type === 'purchase'
                                  ? t.giftCardBalance.typePurchase
                                  : transaction.type === 'redeem'
                                    ? t.giftCardBalance.typeRedeem
                                    : transaction.type === 'refund'
                                      ? t.giftCardBalance.typeRefund
                                      : transaction.type === 'adjustment'
                                        ? t.giftCardBalance.typeAdjustment
                                        : t.giftCardBalance.typeGeneric}
                              </p>
                              <p className="text-sm text-gray-600">
                                {transaction.description || t.giftCardBalance.noDescription}
                              </p>
                              {transaction.orderId && (
                                <p className="text-xs text-gray-500">
                                  {t.giftCardBalance.orderLabel}: #{transaction.orderId}
                                </p>
                              )}
                            </div>
                            <div className="text-right">
                              <p
                                className={`font-bold ${transaction.type === 'redeem' ? 'text-zinc-600' : 'text-zinc-600'}`}
                              >
                                {transaction.type === 'redeem' ? '-' : '+'}
                                {formatCurrency(Math.abs(Number(transaction.amount)))}
                              </p>
                              <p className="text-xs text-gray-500">
                                {formatDateTime(transaction.createdAt)}
                              </p>
                            </div>
                          </div>
                          <div className="text-xs text-gray-500 mt-2">
                            {t.giftCardBalance.balanceFlow}:{' '}
                            {formatCurrency(Number(transaction.balanceBefore))} →{' '}
                            {formatCurrency(Number(transaction.balanceAfter))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full px-6 py-3 bg-black text-white rounded-lg font-medium hover:bg-gray-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? t.giftCardBalance.checking : t.giftCardBalance.btnCheck}
              </button>
            </form>

            <div className="mt-8 pt-8 border-t border-gray-200">
              <h3 className="font-helvetica-medium mb-4">{t.giftCardBalance.infoTitle}</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                {t.giftCardBalance.infoList.map((info, idx) => (
                  <li key={idx}>• {info}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
