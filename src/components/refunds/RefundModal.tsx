'use client';

import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';
import ReviewMediaUpload from '../reviews/ReviewMediaUpload';
import { useLanguage } from '@/contexts/LanguageContext';

interface RefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: number;
  orderNumber: string;
  items: any[];
  orderTotal?: number;
  onSuccess: () => void;
}

export default function RefundModal({
  isOpen,
  onClose,
  orderId,
  orderNumber,
  items,
  orderTotal,
  onSuccess,
}: RefundModalProps) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [requestType, setRequestType] = useState<
    'refund' | 'exchange_size' | 'exchange_color' | 'warranty'
  >('refund');
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [selectedItems, setSelectedItems] = useState<
    Record<string, { checked: boolean; quantity: number }>
  >({});
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Calculate max refundable amount based on actual order total / items subtotal
  const itemsSubtotal = items.reduce((sum, item) => sum + (item.total_price || 0), 0);
  const maxAmount =
    orderTotal !== undefined && orderTotal > 0
      ? Math.min(itemsSubtotal, orderTotal)
      : itemsSubtotal;

  // Set default amount and initialize item selections
  React.useEffect(() => {
    if (isOpen) {
      setAmount(maxAmount);
      const initialSelection: Record<string, { checked: boolean; quantity: number }> = {};
      items.forEach((item) => {
        initialSelection[item.id] = { checked: false, quantity: 1 };
      });
      setSelectedItems(initialSelection);
    }
  }, [isOpen, maxAmount, items]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!reason.trim()) {
      toast.error(isEn ? 'Please enter a reason for your request' : 'Vui lòng nhập lý do yêu cầu');
      return;
    }

    if (requestType === 'refund') {
      if (amount <= 0) {
        toast.error(isEn ? 'Refund amount must be greater than 0' : 'Số tiền hoàn phải lớn hơn 0');
        return;
      }
      if (amount > maxAmount) {
        toast.error(
          isEn
            ? `Refund amount cannot exceed ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(maxAmount)}`
            : `Số tiền hoàn không được vượt quá ${new Intl.NumberFormat('vi-VN', {
                style: 'currency',
                currency: 'VND',
              }).format(maxAmount)}`
        );
        return;
      }
    } else {
      // Validate that at least one item is checked for exchange/warranty
      const checkedIds = Object.keys(selectedItems).filter((id) => selectedItems[id].checked);
      if (checkedIds.length === 0) {
        toast.error(
          isEn
            ? 'Please select at least one item to proceed'
            : 'Vui lòng chọn ít nhất một sản phẩm để thực hiện yêu cầu'
        );
        return;
      }
    }

    try {
      setSubmitting(true);
      const uploadedMedia: { url: string; type: 'image' | 'video' }[] = [];

      // 1. Upload media if any
      if (mediaFiles.length > 0) {
        const uploadPromises = mediaFiles.map(async (file) => {
          const formData = new FormData();
          formData.append('file', file);

          const res = await fetch('/api/reviews/upload', {
            method: 'POST',
            body: formData,
          });

          const data = await res.json();
          if (data.success && data.data?.url) {
            uploadedMedia.push({
              url: data.data.url,
              type: file.type.startsWith('video/') ? 'video' : 'image',
            });
          }
        });

        await Promise.all(uploadPromises);
      }

      // 2. Submit Request depending on type
      if (requestType === 'refund') {
        const res = await fetch('/api/refunds', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId,
            amount,
            reason,
            images: uploadedMedia.map((m) => m.url),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(
            data.error || data.message || (isEn ? 'An error occurred' : 'Có lỗi xảy ra')
          );
        }

        toast.success(
          isEn ? 'Refund request submitted successfully!' : 'Gửi yêu cầu hoàn tiền thành công!'
        );
      } else {
        // Collect checked items
        const rmaItems = items
          .filter((item) => selectedItems[item.id]?.checked)
          .map((item) => ({
            originalVariantId: item.productVariantId || item.product_id, // fallback to product_id if variant_id is missing
            quantity: selectedItems[item.id]?.quantity || 1,
          }));

        const res = await fetch('/api/returns-exchanges', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId,
            type: requestType,
            reason,
            items: rmaItems,
            images: uploadedMedia.map((m) => m.url),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(
            data.error ||
              data.message ||
              (isEn ? 'Failed to submit exchange/warranty request' : 'Lỗi khi gửi yêu cầu đổi trả')
          );
        }

        toast.success(
          isEn
            ? 'Exchange / Warranty request submitted successfully!'
            : 'Gửi yêu cầu đổi trả / bảo hành thành công!'
        );
      }

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || (isEn ? 'An error occurred' : 'Có lỗi xảy ra'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50 animate-fade-in" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-xl shadow-lg p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto z-50 animate-slide-up">
          <div className="flex justify-between items-center mb-4">
            <Dialog.Title className="text-xl font-bold">
              {isEn ? 'Return / Exchange / Refund Request' : 'Yêu cầu Đổi / Trả / Hoàn tiền'}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                className="text-gray-400 hover:text-black"
                aria-label={isEn ? 'Close' : 'Đóng'}
              >
                <X className="w-6 h-6" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="bg-gray-50 p-3 rounded-lg text-sm">
              <p className="font-medium">
                {isEn ? 'Order:' : 'Đơn hàng:'} #{orderNumber}
              </p>
              <p className="text-gray-600">
                {isEn ? `Products: ${items.length} items` : `Sản phẩm: ${items.length} món`}
              </p>
            </div>

            {/* Request Type Selector */}
            <div>
              <label className="block text-sm font-medium mb-1">
                {isEn ? 'Request Type *' : 'Loại yêu cầu *'}
              </label>
              <select
                value={requestType}
                onChange={(e) => setRequestType(e.target.value as any)}
                className="w-full border rounded-lg p-2 bg-white text-sm"
              >
                <option value="refund">{isEn ? 'Return & Refund' : 'Trả hàng & Hoàn tiền'}</option>
                <option value="exchange_size">
                  {isEn ? 'Exchange Size' : 'Đổi size sản phẩm'}
                </option>
                <option value="exchange_color">
                  {isEn ? 'Exchange Color' : 'Đổi màu sản phẩm'}
                </option>
                <option value="warranty">{isEn ? 'Warranty Request' : 'Yêu cầu bảo hành'}</option>
              </select>
            </div>

            {/* If Refund, show refund amount input */}
            {requestType === 'refund' ? (
              <div>
                <label className="block text-sm font-medium mb-1">
                  {isEn
                    ? `Desired Refund Amount (Max: ${new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND',
                      }).format(maxAmount)})`
                    : `Số tiền muốn hoàn (tối đa: ${new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND',
                      }).format(maxAmount)})`}
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full border rounded-lg p-2"
                  max={maxAmount}
                  min={0}
                />
              </div>
            ) : (
              /* If Exchange or Warranty, show checklist of items to select */
              <div className="space-y-2">
                <label className="block text-sm font-medium mb-1">
                  {isEn ? 'Select Items for Exchange/Warranty *' : 'Chọn sản phẩm đổi trả *'}
                </label>
                <div className="border rounded-lg p-3 max-h-40 overflow-y-auto space-y-3 bg-gray-50">
                  {items.map((item) => {
                    const selection = selectedItems[item.id] || { checked: false, quantity: 1 };
                    return (
                      <div key={item.id} className="flex items-start gap-3 text-xs">
                        <input
                          type="checkbox"
                          checked={selection.checked}
                          onChange={(e) =>
                            setSelectedItems((prev) => ({
                              ...prev,
                              [item.id]: { ...selection, checked: e.target.checked },
                            }))
                          }
                          className="mt-1"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold truncate">{item.name}</p>
                          <p className="text-gray-500">
                            Size: {item.size} • {isEn ? 'Color:' : 'Màu:'} {item.color}
                          </p>
                        </div>
                        {selection.checked && (
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <span className="text-[10px] text-gray-500">
                              {isEn ? 'Qty:' : 'SL:'}
                            </span>
                            <select
                              value={selection.quantity}
                              onChange={(e) =>
                                setSelectedItems((prev) => ({
                                  ...prev,
                                  [item.id]: { ...selection, quantity: Number(e.target.value) },
                                }))
                              }
                              className="border rounded px-1 py-0.5"
                            >
                              {Array.from({ length: item.quantity }, (_, idx) => idx + 1).map(
                                (qty) => (
                                  <option key={qty} value={qty}>
                                    {qty}
                                  </option>
                                )
                              )}
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">
                {isEn ? 'Reason *' : 'Lý do *'}
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full border rounded-lg p-2 h-20"
                placeholder={
                  requestType === 'refund'
                    ? isEn
                      ? 'Describe your reason for refund (e.g. damaged, defect...)'
                      : 'Mô tả lý do hoàn tiền (ví dụ: sản phẩm hỏng, lỗi...)'
                    : isEn
                      ? 'Describe your reason for exchange/warranty (e.g. change to size XL...)'
                      : 'Mô tả lý do đổi trả/bảo hành (ví dụ: muốn đổi sang size XL...)'
                }
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {isEn ? 'Proof Images / Videos' : 'Hình ảnh minh chứng'}
              </label>
              <ReviewMediaUpload onMediaChange={setMediaFiles} maxImages={3} maxVideos={1} />
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                {isEn ? 'Cancel' : 'Hủy bỏ'}
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-black text-white hover:bg-gray-800"
              >
                {submitting
                  ? isEn
                    ? 'Submitting...'
                    : 'Đang gửi...'
                  : isEn
                    ? 'Submit Request'
                    : 'Gửi yêu cầu'}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
