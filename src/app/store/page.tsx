'use client';

import React, { useState, useEffect } from 'react';
import { MapPin, Phone, Clock, Navigation } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface Store {
  id: number;
  name: string;
  address: string;
  city: string;
  state?: string;
  phone?: string;
  email?: string;
  hours?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
}

export default function StorePage() {
  const { t, language } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStores();
  }, []);

  const fetchStores = async (city?: string) => {
    try {
      setLoading(true);
      const url = city ? `/api/stores?city=${encodeURIComponent(city)}` : '/api/stores';

      const response = await fetch(url);
      const data = await response.json();

      if (data.success) {
        setStores(data.data);
      } else {
        setError(t.store?.not_found || 'Không thể tải danh sách cửa hàng');
      }
    } catch (err) {
      setError(t.common?.error || 'Đã xảy ra lỗi khi tải dữ liệu');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      fetchStores(searchQuery);
    } else {
      fetchStores();
    }
  };

  const filteredStores = stores.filter(
    (store) =>
      store.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      store.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      store.city.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-4">{t.store?.title || 'Tìm Cửa Hàng'}</h1>
          <p className="text-gray-600 mb-8">
            {t.store?.subtitle ||
              'Tìm cửa hàng TOAN Store gần nhất để trải nghiệm sản phẩm trực tiếp'}
          </p>

          <div className="bg-white rounded-lg p-6 shadow-sm mb-8">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder={
                    t.store?.placeholder || 'Tìm kiếm theo tên cửa hàng, địa chỉ hoặc thành phố...'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-black focus:border-transparent"
                />
              </div>
              <button
                onClick={handleSearch}
                className="px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition font-medium"
              >
                {t.store?.search_btn || 'Tìm Kiếm'}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-500">
                {t.store?.loading || 'Đang tải danh sách cửa hàng...'}
              </p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-zinc-500">{error}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredStores.length > 0 ? (
                filteredStores.map((store) => (
                  <div key={store.id} className="bg-white rounded-lg p-6 shadow-sm">
                    <h3 className="text-xl font-helvetica-medium mb-3">{store.name}</h3>
                    <div className="space-y-2 text-gray-700 mb-4">
                      <div className="flex items-start">
                        <MapPin className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0 text-gray-400" />
                        <p>
                          {store.address}, {store.city}
                        </p>
                      </div>
                      {store.phone && (
                        <div className="flex items-center">
                          <Phone className="w-4 h-4 mr-2 flex-shrink-0 text-gray-400" />
                          <a href={`tel:${store.phone}`} className="text-black hover:underline">
                            {store.phone}
                          </a>
                        </div>
                      )}
                      {store.hours && (
                        <div className="flex items-start">
                          <Clock className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0 text-gray-400" />
                          <div className="text-sm">
                            <p className="font-medium mb-1">{t.store?.hours || 'Giờ mở cửa:'}</p>
                            <p className="text-gray-600 whitespace-pre-line">
                              {store.hours.replace(/ \| /g, '\n')}
                            </p>
                          </div>
                        </div>
                      )}
                      {store.description && (
                        <p className="text-sm text-gray-600 mt-2">{store.description}</p>
                      )}
                    </div>
                    {(() => {
                      const mapQuery =
                        store.latitude && store.longitude
                          ? `${store.latitude},${store.longitude}`
                          : `${store.address}, ${store.city}`;
                      return (
                        <div className="mt-4 flex flex-col gap-3">
                          <div className="w-full h-64 rounded-2xl overflow-hidden border border-zinc-200 shadow-xs relative group">
                            <iframe
                              width="100%"
                              height="100%"
                              frameBorder="0"
                              style={{ border: 0, pointerEvents: 'auto' }}
                              src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&hl=${language === 'en' ? 'en' : 'vi'}&z=16&output=embed`}
                              allowFullScreen
                              loading="lazy"
                              referrerPolicy="no-referrer-when-downgrade"
                              title={`Bản đồ ${store.name}`}
                              className="w-full h-full"
                            ></iframe>
                          </div>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-bold rounded-lg transition-colors inline-flex items-center justify-center gap-2"
                          >
                            <Navigation className="w-4 h-4 text-zinc-500" />
                            {t.store?.open_app || 'Mở ứng dụng Google Maps'}
                          </a>
                        </div>
                      );
                    })()}
                  </div>
                ))
              ) : (
                <div className="col-span-2 text-center py-12">
                  <p className="text-gray-500">
                    {t.store?.not_found || 'Không tìm thấy cửa hàng nào.'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
