'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Sparkles, X, Check, Shirt, Dumbbell } from 'lucide-react';

interface AISizeRecommenderModalProps {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  category: string;
}

export default function AISizeRecommenderModal({
  isOpen,
  onClose,
  productName,
  category,
}: AISizeRecommenderModalProps) {
  const [height, setHeight] = useState('170');
  const [weight, setWeight] = useState('65');
  const [bodyType, setBodyType] = useState('cân đối');
  const [gender, setGender] = useState('Nam');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch('/api/ai/size-recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          height,
          weight,
          bodyType,
          gender,
          productName,
          category,
        }),
      });

      const json = await response.json();
      if (json.success) {
        setResult(json.data);
      } else {
        alert(json.error || 'Có lỗi xảy ra khi lấy gợi ý');
      }
    } catch (err) {
      console.error('Error fetching AI size recommendation:', err);
      alert('Không thể kết nối với dịch vụ tư vấn AI lúc này.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-zinc-100 relative">
        {/* Header */}
        <div className="bg-gradient-to-r from-zinc-900 via-zinc-800 to-zinc-900 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white rounded-full hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-widest mb-1">
            <Sparkles className="w-4 h-4" /> AI Styling Assistant
          </div>
          <h2 className="text-xl font-bold">Tư Vấn Chọn Size & Outfit chuẩn Nike</h2>
          <p className="text-xs text-zinc-400 mt-1 line-clamp-1">Sản phẩm: {productName}</p>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {!result ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Giới tính</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full p-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Unisex">Unisex</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Dáng người</label>
                  <select
                    value={bodyType}
                    onChange={(e) => setBodyType(e.target.value)}
                    className="w-full p-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  >
                    <option value="thon gọn">Thon gọn / Mảnh khảnh</option>
                    <option value="cân đối">Cân đối / Tiêu chuẩn</option>
                    <option value="cơ bắp">Cơ bắp / Thể thao</option>
                    <option value="mập">Đầy đặn / Mập</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Chiều cao (cm)
                  </label>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    required
                    min={100}
                    max={230}
                    className="w-full p-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Cân nặng (kg)
                  </label>
                  <input
                    type="number"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    required
                    min={30}
                    max={180}
                    className="w-full p-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-black text-white rounded-full font-medium flex items-center justify-center gap-2 mt-4 hover:bg-zinc-800 transition"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>AI đang phân tích vóc dáng...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Phân tích & Tư vấn ngay</span>
                  </>
                )}
              </Button>
            </form>
          ) : (
            <div className="space-y-6 animate-fade-in">
              {/* Size Result Box */}
              <div className="bg-zinc-50 border-2 border-zinc-900 rounded-2xl p-5 text-center relative overflow-hidden">
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider block mb-1">
                  Size gợi ý chuẩn nhất
                </span>
                <div className="text-4xl font-black text-zinc-900 my-2 tracking-tight">
                  SIZE {result.recommendedSize}
                </div>
                <p className="text-xs text-zinc-600 max-w-sm mx-auto italic">
                  "{result.fitAdvice}"
                </p>
              </div>

              {/* Outfit Recommendations */}
              {result.outfitSuggestions && result.outfitSuggestions.length > 0 && (
                <div>
                  <h4 className="text-sm font-bold text-zinc-900 flex items-center gap-2 mb-3">
                    <Shirt className="w-4 h-4 text-amber-500" /> Gợi ý Outfit phối kèm (Mix & Match)
                  </h4>
                  <div className="space-y-2.5">
                    {result.outfitSuggestions.map((item: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-3 border border-zinc-200 rounded-xl bg-white flex items-start gap-3 hover:border-zinc-400 transition"
                      >
                        <div className="w-7 h-7 rounded-full bg-zinc-100 flex items-center justify-center text-xs font-bold text-zinc-700 shrink-0">
                          {idx + 1}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-zinc-800">{item.item}</p>
                          <p className="text-xs text-zinc-500">{item.reason}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setResult(null)}
                  className="flex-1 rounded-full text-xs"
                >
                  Tư vấn lại
                </Button>
                <Button
                  onClick={onClose}
                  className="flex-1 rounded-full text-xs bg-black text-white"
                >
                  Hoàn tất
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
