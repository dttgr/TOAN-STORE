'use client';

import React, { useState, useEffect } from 'react';
import { X, Ruler, Shirt, Footprints, HardHat } from 'lucide-react';

interface SizeGuideProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'shoes' | 'apparel' | 'hats';
}

const defaultShoeSizeData = [
  { us: '6', uk: '5.5', eu: '38.5', cm: '24' },
  { us: '6.5', uk: '6', eu: '39', cm: '24.5' },
  { us: '7', uk: '6', eu: '40', cm: '25' },
  { us: '7.5', uk: '6.5', eu: '40.5', cm: '25.5' },
  { us: '8', uk: '7', eu: '41', cm: '26' },
  { us: '8.5', uk: '7.5', eu: '42', cm: '26.5' },
  { us: '9', uk: '8', eu: '42.5', cm: '27' },
  { us: '9.5', uk: '8.5', eu: '43', cm: '27.5' },
  { us: '10', uk: '9', eu: '44', cm: '28' },
  { us: '11', uk: '10', eu: '45', cm: '29' },
  { us: '12', uk: '11', eu: '46', cm: '30' },
];

const defaultApparelSizeData = [
  {
    size: 'XS',
    chest: '80 - 88 cm',
    waist: '65 - 73 cm',
    height: '155 - 165 cm',
    weight: '45 - 55 kg',
  },
  {
    size: 'S',
    chest: '88 - 96 cm',
    waist: '73 - 81 cm',
    height: '160 - 170 cm',
    weight: '55 - 65 kg',
  },
  {
    size: 'M',
    chest: '96 - 104 cm',
    waist: '81 - 89 cm',
    height: '168 - 178 cm',
    weight: '65 - 75 kg',
  },
  {
    size: 'L',
    chest: '104 - 112 cm',
    waist: '89 - 97 cm',
    height: '175 - 185 cm',
    weight: '75 - 85 kg',
  },
  {
    size: 'XL',
    chest: '112 - 124 cm',
    waist: '97 - 109 cm',
    height: '180 - 190 cm',
    weight: '85 - 95 kg',
  },
  {
    size: 'XXL',
    chest: '124 - 136 cm',
    waist: '109 - 121 cm',
    height: '185 - 195 cm',
    weight: '95 - 110 kg',
  },
];

const defaultHatSizeData = [
  { size: 'S/M', headCircumference: '54 - 57 cm', fit: 'Vừa vặn đầu nhỏ đến trung bình' },
  { size: 'M/L', headCircumference: '57 - 60 cm', fit: 'Chuẩn kích cỡ người trưởng thành' },
  { size: 'L/XL', headCircumference: '60 - 63 cm', fit: 'Đầu to / Tóc dày' },
  {
    size: 'One Size (Freesize)',
    headCircumference: '55 - 61 cm',
    fit: 'Có quai điều chỉnh phía sau',
  },
];

export default function SizeGuide({ isOpen, onClose, defaultTab = 'shoes' }: SizeGuideProps) {
  const [activeTab, setActiveTab] = useState<'shoes' | 'apparel' | 'hats'>(defaultTab);

  // Dynamic Data from Admin API
  const [shoeSizeData, setShoeSizeData] = useState(defaultShoeSizeData);
  const [apparelSizeData, setApparelSizeData] = useState(defaultApparelSizeData);
  const [hatSizeData, setHatSizeData] = useState(defaultHatSizeData);

  // Foot calculation
  const [footLength, setFootLength] = useState<string>('');
  const [suggestedShoeSize, setSuggestedShoeSize] = useState<string | null>(null);

  // Apparel calculation
  const [bodyWeight, setBodyWeight] = useState<string>('');
  const [bodyHeight, setBodyHeight] = useState<string>('');
  const [suggestedApparelSize, setSuggestedApparelSize] = useState<string | null>(null);

  // Fetch dynamic Admin size charts
  useEffect(() => {
    if (!isOpen) return;

    async function loadSizeCharts() {
      try {
        const res = await fetch('/api/size-charts');
        const result = await res.json();
        if (result.success && Array.isArray(result.data)) {
          const shoes = result.data.find((item: any) => item.category === 'shoes');
          if (shoes && Array.isArray(shoes.chartData) && shoes.chartData.length > 0) {
            setShoeSizeData(shoes.chartData);
          }

          const apparel = result.data.find((item: any) => item.category === 'apparel');
          if (apparel && Array.isArray(apparel.chartData) && apparel.chartData.length > 0) {
            setApparelSizeData(apparel.chartData);
          }

          const hats = result.data.find(
            (item: any) => item.category === 'hats' || item.category === 'accessories'
          );
          if (hats && Array.isArray(hats.chartData) && hats.chartData.length > 0) {
            setHatSizeData(hats.chartData);
          }
        }
      } catch (err) {
        console.error('Failed to load dynamic size charts from admin:', err);
      }
    }

    loadSizeCharts();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCalculateShoe = (e: React.FormEvent) => {
    e.preventDefault();
    const length = parseFloat(footLength);
    if (isNaN(length)) return;

    const suggestion = shoeSizeData.find((s) => parseFloat(s.cm) >= length);
    if (suggestion) {
      setSuggestedShoeSize(`EU ${suggestion.eu} (US ${suggestion.us})`);
    } else {
      setSuggestedShoeSize('Ngoài khoảng hỗ trợ');
    }
  };

  const handleCalculateApparel = (e: React.FormEvent) => {
    e.preventDefault();
    const weight = parseFloat(bodyWeight);
    const height = parseFloat(bodyHeight);
    if (isNaN(weight) || isNaN(height)) return;

    if (weight < 55 && height < 165) setSuggestedApparelSize('Size XS');
    else if (weight <= 65 && height <= 170) setSuggestedApparelSize('Size S');
    else if (weight <= 75 && height <= 178) setSuggestedApparelSize('Size M (Khuyên dùng)');
    else if (weight <= 85 && height <= 185) setSuggestedApparelSize('Size L');
    else if (weight <= 95 && height <= 190) setSuggestedApparelSize('Size XL');
    else setSuggestedApparelSize('Size XXL');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-3xl relative shadow-2xl animate-in fade-in zoom-in duration-300 max-h-[90vh] flex flex-col overflow-hidden border border-zinc-200">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-100">
          <div>
            <h2 className="text-xl font-black uppercase tracking-tight text-zinc-900">
              Bảng Quy Đổi Kích Cỡ TOAN Store
            </h2>
            <p className="text-xs text-zinc-500 font-medium mt-0.5">
              Dữ liệu được cập nhật trực tiếp từ Ban Quản Trị TOAN Store
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 hover:bg-zinc-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-zinc-600" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-zinc-100 bg-zinc-50/50 p-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('shoes')}
            className={`flex-1 py-3 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
              activeTab === 'shoes'
                ? 'bg-black text-white shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
            }`}
          >
            <Footprints className="w-4 h-4" />
            Size Giày Dép (Shoes)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('apparel')}
            className={`flex-1 py-3 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
              activeTab === 'apparel'
                ? 'bg-black text-white shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
            }`}
          >
            <Shirt className="w-4 h-4" />
            Size Quần Áo (Apparel)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('hats')}
            className={`flex-1 py-3 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
              activeTab === 'hats'
                ? 'bg-black text-white shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
            }`}
          >
            <HardHat className="w-4 h-4" />
            Size Mũ Nón & Phụ Kiện
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* TAB 1: SHOES */}
          {activeTab === 'shoes' && (
            <div className="space-y-6">
              {/* Measurement Tool */}
              <div className="bg-zinc-50 p-6 rounded-2xl border border-zinc-200/80">
                <div className="flex items-center gap-2 mb-3">
                  <Ruler className="w-5 h-5 text-black" />
                  <h3 className="font-bold text-sm text-zinc-900 uppercase">
                    Tính Size Theo Chiều Dài Bàn Chân (cm)
                  </h3>
                </div>
                <form
                  onSubmit={handleCalculateShoe}
                  className="flex flex-col sm:flex-row gap-3 items-end"
                >
                  <div className="flex-1 w-full space-y-1">
                    <label className="text-xs font-medium text-zinc-500">
                      Chiều dài bàn chân (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={footLength}
                      onChange={(e) => setFootLength(e.target.value)}
                      placeholder="Ví dụ: 26.5"
                      className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:border-black outline-none transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-6 py-2.5 bg-black text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-zinc-800 transition-all"
                  >
                    Tính toán
                  </button>
                </form>
                {suggestedShoeSize && (
                  <div className="mt-4 p-4 bg-zinc-900 text-white rounded-xl flex items-center justify-between animate-in slide-in-from-top-2 duration-300">
                    <span className="text-xs font-medium">Size gợi ý tối ưu của bạn:</span>
                    <span className="text-lg font-black text-amber-400">{suggestedShoeSize}</span>
                  </div>
                )}
              </div>

              {/* Table */}
              <div className="border border-zinc-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[320px]">
                  <thead className="bg-zinc-50 border-b border-zinc-200">
                    <tr>
                      <th className="px-4 py-3 font-bold text-xs uppercase text-zinc-700">EU</th>
                      <th className="px-4 py-3 font-bold text-xs uppercase text-zinc-700">
                        US (Men)
                      </th>
                      <th className="px-4 py-3 font-bold text-xs uppercase text-zinc-700">UK</th>
                      <th className="px-4 py-3 font-bold text-xs uppercase text-zinc-700">CM</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-xs">
                    {shoeSizeData.map((item, index) => (
                      <tr key={index} className="hover:bg-zinc-50/80 transition-colors">
                        <td className="px-4 py-2.5 font-bold text-zinc-900">{item.eu}</td>
                        <td className="px-4 py-2.5 text-zinc-700">{item.us}</td>
                        <td className="px-4 py-2.5 text-zinc-500">{item.uk}</td>
                        <td className="px-4 py-2.5 font-mono text-zinc-900">{item.cm} cm</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: APPAREL */}
          {activeTab === 'apparel' && (
            <div className="space-y-6">
              {/* Measurement Tool */}
              <div className="bg-zinc-50 p-6 rounded-2xl border border-zinc-200/80">
                <div className="flex items-center gap-2 mb-3">
                  <Shirt className="w-5 h-5 text-black" />
                  <h3 className="font-bold text-sm text-zinc-900 uppercase">
                    Tính Size Quần Áo Theo Chiều Cao & Cân Nặng
                  </h3>
                </div>
                <form
                  onSubmit={handleCalculateApparel}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
                >
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-500">Chiều cao (cm)</label>
                    <input
                      type="number"
                      value={bodyHeight}
                      onChange={(e) => setBodyHeight(e.target.value)}
                      placeholder="Ví dụ: 172"
                      className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:border-black outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-500">Cân nặng (kg)</label>
                    <input
                      type="number"
                      value={bodyWeight}
                      onChange={(e) => setBodyWeight(e.target.value)}
                      placeholder="Ví dụ: 68"
                      className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:border-black outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-black text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-zinc-800 transition-all h-[42px]"
                  >
                    Gợi ý Size
                  </button>
                </form>
                {suggestedApparelSize && (
                  <div className="mt-4 p-4 bg-zinc-900 text-white rounded-xl flex items-center justify-between animate-in slide-in-from-top-2 duration-300">
                    <span className="text-xs font-medium">Size quần áo đề xuất:</span>
                    <span className="text-lg font-black text-amber-400">
                      {suggestedApparelSize}
                    </span>
                  </div>
                )}
              </div>

              {/* Table */}
              <div className="border border-zinc-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[400px]">
                  <thead className="bg-zinc-50 border-b border-zinc-200">
                    <tr>
                      <th className="px-4 py-3 font-bold text-xs uppercase text-zinc-700">Size</th>
                      <th className="px-4 py-3 font-bold text-xs uppercase text-zinc-700">
                        Vòng Ngực
                      </th>
                      <th className="px-4 py-3 font-bold text-xs uppercase text-zinc-700">
                        Vòng Eo
                      </th>
                      <th className="px-4 py-3 font-bold text-xs uppercase text-zinc-700">
                        Chiều Cao
                      </th>
                      <th className="px-4 py-3 font-bold text-xs uppercase text-zinc-700">
                        Cân Nặng
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-xs">
                    {apparelSizeData.map((item, index) => (
                      <tr key={index} className="hover:bg-zinc-50/80 transition-colors">
                        <td className="px-4 py-2.5 font-black text-zinc-900">{item.size}</td>
                        <td className="px-4 py-2.5 text-zinc-700">{item.chest}</td>
                        <td className="px-4 py-2.5 text-zinc-700">{item.waist}</td>
                        <td className="px-4 py-2.5 text-zinc-600">{item.height}</td>
                        <td className="px-4 py-2.5 font-bold text-zinc-900">{item.weight}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: HATS */}
          {activeTab === 'hats' && (
            <div className="space-y-6">
              <div className="border border-zinc-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[320px]">
                  <thead className="bg-zinc-50 border-b border-zinc-200">
                    <tr>
                      <th className="px-4 py-3 font-bold text-xs uppercase text-zinc-700">
                        Size Nón
                      </th>
                      <th className="px-4 py-3 font-bold text-xs uppercase text-zinc-700">
                        Vòng Đầu (cm)
                      </th>
                      <th className="px-4 py-3 font-bold text-xs uppercase text-zinc-700">
                        Gợi Ý Vừa Vặn
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-xs">
                    {hatSizeData.map((item, index) => (
                      <tr key={index} className="hover:bg-zinc-50/80 transition-colors">
                        <td className="px-4 py-3 font-black text-zinc-900">{item.size}</td>
                        <td className="px-4 py-3 font-mono font-bold text-zinc-700">
                          {item.headCircumference}
                        </td>
                        <td className="px-4 py-3 text-zinc-600">{item.fit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-zinc-100 bg-zinc-50/80 flex justify-end">
          <button
            onClick={onClose}
            className="px-8 py-3 bg-black text-white rounded-full text-xs font-black uppercase tracking-widest hover:bg-zinc-800 transition-all shadow-sm active:scale-95"
          >
            Đã Hiểu
          </button>
        </div>
      </div>
    </div>
  );
}
