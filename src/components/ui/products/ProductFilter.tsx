'use client';

import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

interface DynamicOption {
  label: string;
  value: string;
  hex?: string;
  id?: number;
}

interface DynamicCategory {
  id: number;
  parentId?: number | null;
  name: string;
  slug: string;
}

interface ProductFilterProps {
  filterParams: Record<string, string>;
  onFilterChange: (filters: Record<string, string>) => void;
}

const ProductFilter: React.FC<ProductFilterProps> = ({ filterParams, onFilterChange }) => {
  const { t } = useLanguage();
  const [dbCategories, setDbCategories] = useState<DynamicCategory[]>([]);
  const [brandOptions, setBrandOptions] = useState<DynamicOption[]>([]);
  const [colorOptions, setColorOptions] = useState<DynamicOption[]>([]);
  const [shoeSizes, setShoeSizes] = useState<string[]>([]);
  const [apparelSizes, setApparelSizes] = useState<string[]>([]);
  const [hatSizes, setHatSizes] = useState<string[]>([]);
  const [materialOptions, setMaterialOptions] = useState<DynamicOption[]>([]);
  const [technologyOptions, setTechnologyOptions] = useState<DynamicOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Load 100% real filter options from MySQL Database
  useEffect(() => {
    async function loadFilterOptions() {
      try {
        setLoading(true);
        const res = await fetch('/api/products/filters');
        const json = await res.json();

        if (res.ok && json.success && json.data) {
          const data = json.data;
          if (Array.isArray(data.categories)) setDbCategories(data.categories);
          if (Array.isArray(data.brands)) setBrandOptions(data.brands);
          if (Array.isArray(data.colors)) setColorOptions(data.colors);
          if (data.sizes) {
            setShoeSizes(
              data.sizes.shoes || ['38.5', '39', '40', '41', '42', '42.5', '43', '44', '45']
            );
            setApparelSizes(data.sizes.apparel || ['XS', 'S', 'M', 'L', 'XL', 'XXL']);
            setHatSizes(data.sizes.hats || ['S/M', 'M/L', 'L/XL', 'One Size']);
          }
          if (Array.isArray(data.materials)) setMaterialOptions(data.materials);
          if (Array.isArray(data.technologies)) setTechnologyOptions(data.technologies);
        }
      } catch (err) {
        console.warn('Failed to load dynamic filter options from CSDL:', err);
      } finally {
        setLoading(false);
      }
    }
    loadFilterOptions();
  }, []);

  const handleFilterChange = (key: string, value: string) => {
    if (filterParams[key] === value) {
      const newFilters = { ...filterParams };
      delete newFilters[key];
      onFilterChange(newFilters);
    } else {
      const newFilters = { ...filterParams, [key]: value };
      if (value === '' || value === 'all') {
        delete newFilters[key];
      }
      onFilterChange(newFilters);
    }
  };

  const clearFilters = () => {
    onFilterChange({});
  };

  const hasActiveFilters = Object.keys(filterParams).length > 0;

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-5 text-black dark:text-white shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-base font-black uppercase tracking-wider">{t.filters.title}</h3>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-xs font-bold text-red-600 hover:underline uppercase"
          >
            {t.filters.clear_all}
          </button>
        )}
      </div>

      <div className="space-y-6">
        {/* 1. Category Filter (From CSDL MySQL) */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">
              {t.filters.category || 'Danh mục'}
            </h4>
            {filterParams.category && (
              <button
                onClick={() => handleFilterChange('category', '')}
                className="text-[11px] text-gray-500 hover:text-black dark:hover:text-white underline"
              >
                {t.filters.clear}
              </button>
            )}
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            <label className="flex items-center cursor-pointer">
              <input
                type="radio"
                name="category"
                value=""
                checked={!filterParams.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                className="mr-2 cursor-pointer"
              />
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                {t.filters.all}
              </span>
            </label>

            {/* Top-Level Categories & Their Children */}
            {dbCategories
              .filter((cat) => !cat.parentId)
              .map((parent) => {
                const children = dbCategories.filter((c) => c.parentId === parent.id);
                return (
                  <div key={parent.id} className="space-y-1.5 pt-1">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name="category"
                        value={parent.slug}
                        checked={filterParams.category === parent.slug}
                        onChange={(e) => handleFilterChange('category', e.target.value)}
                        className="mr-2 cursor-pointer"
                      />
                      <span className="text-xs font-black uppercase tracking-wider text-black dark:text-white">
                        {parent.name}
                      </span>
                    </label>

                    {/* Children subcategories */}
                    {children.length > 0 && (
                      <div className="pl-4 space-y-1 border-l-2 border-zinc-100 dark:border-zinc-800 ml-1">
                        {children.map((child) => (
                          <label key={child.id} className="flex items-center cursor-pointer py-0.5">
                            <input
                              type="radio"
                              name="category"
                              value={child.slug}
                              checked={filterParams.category === child.slug}
                              onChange={(e) => handleFilterChange('category', e.target.value)}
                              className="mr-2 cursor-pointer"
                            />
                            <span className="text-xs text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white">
                              {child.name}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

            {/* Fallback for standalone categories if any */}
            {dbCategories
              .filter((cat) => cat.parentId && !dbCategories.some((p) => p.id === cat.parentId))
              .map((cat) => (
                <label key={cat.id} className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="category"
                    value={cat.slug}
                    checked={filterParams.category === cat.slug}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                    className="mr-2 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-zinc-300">
                    {cat.name}
                  </span>
                </label>
              ))}
          </div>
        </div>

        {/* 2. Brand Filter (From CSDL MySQL) */}
        {brandOptions.length > 0 && (
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">
                Thương hiệu (CSDL)
              </h4>
              {filterParams.brand && (
                <button
                  onClick={() => handleFilterChange('brand', '')}
                  className="text-[11px] text-gray-500 hover:text-black dark:hover:text-white underline"
                >
                  {t.filters.clear}
                </button>
              )}
            </div>
            <div className="space-y-2">
              <label className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="brand"
                  value=""
                  checked={!filterParams.brand}
                  onChange={(e) => handleFilterChange('brand', e.target.value)}
                  className="mr-2 cursor-pointer"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-zinc-300">Tất cả</span>
              </label>
              {brandOptions.map((brand) => (
                <label key={brand.value} className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="brand"
                    value={brand.value}
                    checked={filterParams.brand === brand.value}
                    onChange={(e) => handleFilterChange('brand', e.target.value)}
                    className="mr-2 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-zinc-300">
                    {brand.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* 3. Color Filter (From CSDL MySQL product_colors) */}
        {colorOptions.length > 0 && (
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">
                Màu sắc ({colorOptions.length})
              </h4>
              {filterParams.color && (
                <button
                  onClick={() => handleFilterChange('color', '')}
                  className="text-[11px] text-gray-500 hover:text-black dark:hover:text-white underline"
                >
                  {t.filters.clear}
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {colorOptions.map((color) => (
                <label
                  key={color.value}
                  className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                    filterParams.color === color.value
                      ? 'border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 shadow-sm'
                      : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="color"
                    value={color.value}
                    checked={filterParams.color === color.value}
                    onChange={(e) => handleFilterChange('color', e.target.value)}
                    className="hidden"
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0 shadow-inner"
                    style={{ backgroundColor: color.hex || '#000000' }}
                  />
                  <span className="truncate">{color.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* 4. Multi-Category Size Filter (From CSDL MySQL product_variants) */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">
              Kích cỡ Đa Ngành Hàng
            </h4>
            {filterParams.size && (
              <button
                onClick={() => handleFilterChange('size', '')}
                className="text-[11px] text-gray-500 hover:text-black dark:hover:text-white underline"
              >
                {t.filters.clear}
              </button>
            )}
          </div>

          {/* Giày */}
          {shoeSizes.length > 0 && (
            <div>
              <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block mb-1.5">
                Size Giày ({shoeSizes.length})
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {shoeSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => handleFilterChange('size', size)}
                    className={`rounded-lg border py-1.5 text-xs font-black transition-all ${
                      filterParams.size === size
                        ? 'border-black dark:border-white bg-black dark:bg-white text-white dark:text-black shadow-sm'
                        : 'border-gray-200 dark:border-zinc-800 text-gray-700 dark:text-zinc-300 hover:border-black'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quần Áo */}
          {apparelSizes.length > 0 && (
            <div>
              <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block mb-1.5">
                Size Quần Áo ({apparelSizes.length})
              </span>
              <div className="grid grid-cols-6 gap-1.5">
                {apparelSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => handleFilterChange('size', size)}
                    className={`rounded-lg border py-1.5 text-xs font-black transition-all ${
                      filterParams.size === size
                        ? 'border-black dark:border-white bg-black dark:bg-white text-white dark:text-black shadow-sm'
                        : 'border-gray-200 dark:border-zinc-800 text-gray-700 dark:text-zinc-300 hover:border-black'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mũ / Nón */}
          {hatSizes.length > 0 && (
            <div>
              <span className="text-[10px] font-extrabold text-zinc-400 uppercase tracking-widest block mb-1.5">
                Mũ & Nón ({hatSizes.length})
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {hatSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => handleFilterChange('size', size)}
                    className={`rounded-lg border py-1.5 px-2 text-[11px] font-black transition-all truncate ${
                      filterParams.size === size
                        ? 'border-black dark:border-white bg-black dark:bg-white text-white dark:text-black shadow-sm'
                        : 'border-gray-200 dark:border-zinc-800 text-gray-700 dark:text-zinc-300 hover:border-black'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 5. Price Filter */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">
              {t.filters.price}
            </h4>
            {filterParams.price && (
              <button
                onClick={() => handleFilterChange('price', '')}
                className="text-[11px] text-gray-500 hover:text-black dark:hover:text-white underline"
              >
                {t.filters.clear}
              </button>
            )}
          </div>
          <div className="space-y-2">
            <label className="flex items-center cursor-pointer">
              <input
                type="radio"
                name="price"
                value=""
                checked={!filterParams.price}
                onChange={(e) => handleFilterChange('price', e.target.value)}
                className="mr-2 cursor-pointer"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-zinc-300">
                {t.filters.all}
              </span>
            </label>
            {[
              { label: t.filters.under_1m, value: 'under-1000000' },
              { label: t.filters.from_1m_to_2m, value: '1000000-2000000' },
              { label: t.filters.from_2m_to_3m, value: '2000000-3000000' },
              { label: t.filters.over_3m, value: 'over-3000000' },
            ].map((price) => (
              <label key={price.value} className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="price"
                  value={price.value}
                  checked={filterParams.price === price.value}
                  onChange={(e) => handleFilterChange('price', e.target.value)}
                  className="mr-2 cursor-pointer"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-zinc-300">
                  {price.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* 6. Material Filter (From CSDL MySQL product_attribute_values) */}
        {materialOptions.length > 0 && (
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">
                Chất liệu (CSDL)
              </h4>
              {filterParams.material && (
                <button
                  onClick={() => handleFilterChange('material', '')}
                  className="text-[11px] text-gray-500 hover:text-black dark:hover:text-white underline"
                >
                  {t.filters.clear}
                </button>
              )}
            </div>
            <div className="space-y-2">
              <label className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="material"
                  value=""
                  checked={!filterParams.material}
                  onChange={(e) => handleFilterChange('material', e.target.value)}
                  className="mr-2 cursor-pointer"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-zinc-300">Tất cả</span>
              </label>
              {materialOptions.map((mat) => (
                <label key={mat.value} className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="material"
                    value={mat.value}
                    checked={filterParams.material === mat.value}
                    onChange={(e) => handleFilterChange('material', e.target.value)}
                    className="mr-2 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-zinc-300">
                    {mat.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductFilter;
