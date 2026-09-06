'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Sparkles, Plus, Check, ShoppingBag } from 'lucide-react';
import { formatCurrency } from '@/lib/utils/date-utils';
import { useCart } from '@/contexts/CartContext';
import { toast } from 'react-hot-toast';

interface OutfitItem {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
  size?: string;
}

interface ShopTheLookProps {
  currentProduct: {
    id: number;
    name: string;
    price: number;
    image: string;
    category: string;
  };
}

export default function ShopTheLook({ currentProduct }: ShopTheLookProps) {
  const { addToCart } = useCart();
  const [adding, setAdding] = useState(false);

  // Suggested outfit pairing items based on main product
  const outfitItems: OutfitItem[] = [
    {
      id: currentProduct.id,
      name: currentProduct.name,
      category: currentProduct.category || 'Giày',
      price: currentProduct.price,
      image: currentProduct.image || '/placeholder.png',
    },
    {
      id: 9901,
      name: 'Tất Thể Thao Nike Everyday Cushion (3 Đôi)',
      category: 'Tất & Phụ kiện',
      price: 350000,
      image:
        'https://static.nike.com/a/images/t_PDP_1728_v1/f_auto,q_auto:eco/e9fa4940-2015-4fa8-b21a-4dc3928a3f5c/everyday-cushion-crew-training-socks-3-pairs-VptZ3P.png',
      size: 'Free Size',
    },
    {
      id: 9902,
      name: 'Áo Hoodie Nike Sportswear Club Fleece',
      category: 'Áo khoác',
      price: 1450000,
      image:
        'https://static.nike.com/a/images/t_PDP_1728_v1/f_auto,q_auto:eco/a1cb1c98-1e4a-4d2c-9017-d2ee2180556d/sportswear-club-fleece-pullover-hoodie-l4q8kr.png',
      size: 'L',
    },
  ];

  const [selectedItemIds, setSelectedItemIds] = useState<number[]>(
    outfitItems.map((item) => item.id)
  );

  const toggleSelect = (id: number) => {
    if (id === currentProduct.id) return; // Always keep current product selected
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const selectedItems = outfitItems.filter((item) => selectedItemIds.includes(item.id));
  const rawTotal = selectedItems.reduce((sum, item) => sum + item.price, 0);
  const bundleDiscount = selectedItems.length >= 2 ? Math.round(rawTotal * 0.1) : 0; // 10% discount for 2+ items
  const finalTotal = rawTotal - bundleDiscount;

  const handleAddBundleToCart = async () => {
    setAdding(true);
    try {
      for (const item of selectedItems) {
        await addToCart(item.id, 1, item.size);
      }
      toast.success(`Đã thêm trọn bộ ${selectedItems.length} món vào giỏ hàng (-10% combo)!`);
    } catch {
      toast.error('Có lỗi xảy ra khi thêm combo');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-zinc-900 via-zinc-900 to-black text-white rounded-3xl p-6 sm:p-8 shadow-xl my-10">
      <div className="flex items-center gap-2 mb-2 text-amber-400 font-extrabold text-xs tracking-wider uppercase">
        <Sparkles className="w-4 h-4 animate-spin" />
        <span>Gợi Ý Phối Đồ — Shop The Look</span>
      </div>

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-2xl font-black tracking-tight text-white">
            Hoàn Thiện Outfit Của Bạn
          </h3>
          <p className="text-sm text-zinc-400 mt-1">
            Phối cùng phụ kiện & trang phục chuẩn phong cách. Mua từ 2 món nhận ngay{' '}
            <strong className="text-amber-400">GIẢM 10% COMBO</strong>.
          </p>
        </div>

        {bundleDiscount > 0 && (
          <div className="bg-amber-400 text-black font-extrabold px-3.5 py-1.5 rounded-full text-xs shadow-md">
            Đã giảm {formatCurrency(bundleDiscount)} (Combo 10%)
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {outfitItems.map((item, idx) => {
          const isSelected = selectedItemIds.includes(item.id);
          const isMain = item.id === currentProduct.id;

          return (
            <div
              key={item.id}
              onClick={() => toggleSelect(item.id)}
              className={`relative rounded-2xl border p-4 transition-all duration-200 cursor-pointer flex items-center gap-3 ${
                isSelected
                  ? 'bg-zinc-800/90 border-amber-400/60 shadow-lg shadow-amber-400/5'
                  : 'bg-zinc-900/50 border-zinc-800 opacity-60 hover:opacity-100'
              }`}
            >
              {/* Checkbox */}
              <div
                className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all ${
                  isSelected ? 'bg-amber-400 border-amber-400 text-black' : 'border-zinc-600'
                }`}
              >
                {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
              </div>

              {/* Product Thumbnail */}
              <div className="w-16 h-16 relative rounded-xl overflow-hidden bg-zinc-800 flex-shrink-0 border border-zinc-700">
                <Image src={item.image} alt={item.name} fill className="object-cover" />
              </div>

              {/* Product Info */}
              <div className="flex-1 min-w-0">
                <span className="text-[10px] text-zinc-400 uppercase font-semibold tracking-wider">
                  {isMain ? 'Đang xem' : item.category}
                </span>
                <h4 className="text-xs font-bold text-white truncate">{item.name}</h4>
                <p className="text-xs font-extrabold text-amber-400 mt-0.5">
                  {formatCurrency(item.price)}
                </p>
              </div>

              {idx < outfitItems.length - 1 && (
                <div className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-zinc-800 border border-zinc-700 items-center justify-center text-zinc-400">
                  <Plus className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Summary Footer */}
      <div className="border-t border-zinc-800 pt-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="text-sm">
            <span className="text-zinc-400">Tổng bộ ({selectedItems.length} món): </span>
            {bundleDiscount > 0 && (
              <span className="line-through text-zinc-500 text-xs mr-2">
                {formatCurrency(rawTotal)}
              </span>
            )}
            <strong className="text-xl font-black text-amber-400">
              {formatCurrency(finalTotal)}
            </strong>
          </div>
        </div>

        <button
          onClick={handleAddBundleToCart}
          disabled={adding || selectedItems.length === 0}
          className="w-full sm:w-auto px-7 py-3.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-black font-extrabold rounded-full transition-all duration-200 shadow-lg shadow-amber-400/20 active:scale-[0.98] flex items-center justify-center gap-2 text-sm disabled:opacity-50"
        >
          <ShoppingBag className="w-4 h-4 fill-current" />
          {adding ? 'Đang thêm combo...' : `Thêm bộ outfit này vào giỏ`}
        </button>
      </div>
    </div>
  );
}
