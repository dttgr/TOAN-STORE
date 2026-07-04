'use client';

import React, { useState } from 'react';

import { useLanguage } from '@/contexts/LanguageContext';

interface ProductFilterProps {
  filterParams: Record<string, string>;
  onFilterChange: (filters: Record<string, string>) => void;
}

const ProductFilter: React.FC<ProductFilterProps> = ({ filterParams, onFilterChange }) => {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  const handleFilterChange = (key: string, value: string) => {
    // If clicking the same value, unselect it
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
  const brandOptions = [
    { label: 'Nike', value: 'nike' },
    { label: 'Jordan', value: 'jordan' },
    { label: 'Adidas', value: 'adidas' },
    { label: 'Puma', value: 'puma' },
  ];
  const colorOptions = [
    { label: 'Đen', value: 'black' },
    { label: 'Trắng', value: 'white' },
    { label: 'Đỏ', value: 'red' },
    { label: 'Xanh', value: 'blue' },
    { label: 'Xám', value: 'gray' },
  ];
  const sizeOptions = ['38', '39', '40', '41', '42', '43', '44', '45'];
  const materialOptions = [
    { label: 'Da', value: 'leather' },
    { label: 'Vải lưới', value: 'mesh' },
    { label: 'Flyknit', value: 'flyknit' },
    { label: 'Canvas', value: 'canvas' },
  ];
  const technologyOptions = [
    { label: 'Air Max', value: 'air max' },
    { label: 'Zoom Air', value: 'zoom air' },
    { label: 'React', value: 'react' },
    { label: 'Boost', value: 'boost' },
  ];

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-lg border border-gray-200 dark:border-zinc-800 p-4 text-black dark:text-white">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">{t.filters.title}</h3>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-sm text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white underline"
          >
            {t.filters.clear_all}
          </button>
        )}
      </div>

      <div className="space-y-6">
        {/* Category Filter */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-sm">{t.filters.category}</h4>
            {filterParams.category && (
              <button
                onClick={() => handleFilterChange('category', '')}
                className="text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white underline"
              >
                {t.filters.clear}
              </button>
            )}
          </div>
          <div className="space-y-2">
            <label className="flex items-center cursor-pointer">
              <input
                type="radio"
                name="category"
                value=""
                checked={!filterParams.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                className="mr-2 cursor-pointer"
              />
              <span className="text-sm text-gray-700 dark:text-zinc-300">{t.filters.all}</span>
            </label>
            {['Lifestyle', 'Running', 'Basketball', 'Training', 'Skate'].map((category) => (
              <label key={category} className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="category"
                  value={category.toLowerCase()}
                  checked={filterParams.category === category.toLowerCase()}
                  onChange={(e) => handleFilterChange('category', e.target.value)}
                  className="mr-2 cursor-pointer"
                />
                <span className="text-sm text-gray-700 dark:text-zinc-300">
                  {t.filters[category.toLowerCase() as keyof typeof t.filters] || category}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Sport Filter */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-sm">{t.filters.sport}</h4>
            {filterParams.sport && (
              <button
                onClick={() => handleFilterChange('sport', '')}
                className="text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white underline"
              >
                {t.filters.clear}
              </button>
            )}
          </div>
          <div className="space-y-2">
            <label className="flex items-center cursor-pointer">
              <input
                type="radio"
                name="sport"
                value=""
                checked={!filterParams.sport}
                onChange={(e) => handleFilterChange('sport', e.target.value)}
                className="mr-2 cursor-pointer"
              />
              <span className="text-sm text-gray-700 dark:text-zinc-300">{t.filters.all}</span>
            </label>
            {['Running', 'Basketball', 'Training', 'Tennis', 'Golf'].map((sport) => (
              <label key={sport} className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="sport"
                  value={sport.toLowerCase()}
                  checked={filterParams.sport === sport.toLowerCase()}
                  onChange={(e) => handleFilterChange('sport', e.target.value)}
                  className="mr-2 cursor-pointer"
                />
                <span className="text-sm text-gray-700 dark:text-zinc-300">
                  {t.filters[sport.toLowerCase() as keyof typeof t.filters] || sport}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Price Filter */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-sm">{t.filters.price}</h4>
            {filterParams.price && (
              <button
                onClick={() => handleFilterChange('price', '')}
                className="text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white underline"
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
              <span className="text-sm text-gray-700 dark:text-zinc-300">{t.filters.all}</span>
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
                <span className="text-sm text-gray-700 dark:text-zinc-300">{price.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Brand Filter */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-sm">Thương hiệu</h4>
            {filterParams.brand && (
              <button
                onClick={() => handleFilterChange('brand', '')}
                className="text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white underline"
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
              <span className="text-sm text-gray-700 dark:text-zinc-300">{t.filters.all}</span>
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
                <span className="text-sm text-gray-700 dark:text-zinc-300">{brand.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Color Filter */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-sm">Màu sắc</h4>
            {filterParams.color && (
              <button
                onClick={() => handleFilterChange('color', '')}
                className="text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white underline"
              >
                {t.filters.clear}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {colorOptions.map((color) => (
              <label key={color.value} className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="color"
                  value={color.value}
                  checked={filterParams.color === color.value}
                  onChange={(e) => handleFilterChange('color', e.target.value)}
                  className="mr-2 cursor-pointer"
                />
                <span className="text-sm text-gray-700 dark:text-zinc-300">{color.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Size Filter */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-sm">Kích cỡ</h4>
            {filterParams.size && (
              <button
                onClick={() => handleFilterChange('size', '')}
                className="text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white underline"
              >
                {t.filters.clear}
              </button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {sizeOptions.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => handleFilterChange('size', size)}
                className={`rounded border px-2 py-2 text-sm font-medium transition-colors ${
                  filterParams.size === size
                    ? 'border-black dark:border-white bg-black dark:bg-white text-white dark:text-black'
                    : 'border-gray-200 dark:border-zinc-800 text-gray-700 dark:text-zinc-300 hover:border-black dark:hover:border-white'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        {/* Availability & Sale Filters */}
        <div>
          <h4 className="font-medium text-sm mb-3">Tình trạng</h4>
          <div className="space-y-2">
            <label className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={filterParams.inStock === 'true'}
                onChange={(e) => handleFilterChange('inStock', e.target.checked ? 'true' : '')}
                className="mr-2 cursor-pointer"
              />
              <span className="text-sm text-gray-700 dark:text-zinc-300">Còn hàng</span>
            </label>
            <label className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={filterParams.onSale === 'true'}
                onChange={(e) => handleFilterChange('onSale', e.target.checked ? 'true' : '')}
                className="mr-2 cursor-pointer"
              />
              <span className="text-sm text-gray-700 dark:text-zinc-300">Đang giảm giá</span>
            </label>
          </div>
        </div>

        {/* Material Filter */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-sm">Chất liệu</h4>
            {filterParams.material && (
              <button
                onClick={() => handleFilterChange('material', '')}
                className="text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white underline"
              >
                {t.filters.clear}
              </button>
            )}
          </div>
          <div className="space-y-2">
            {materialOptions.map((material) => (
              <label key={material.value} className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="material"
                  value={material.value}
                  checked={filterParams.material === material.value}
                  onChange={(e) => handleFilterChange('material', e.target.value)}
                  className="mr-2 cursor-pointer"
                />
                <span className="text-sm text-gray-700 dark:text-zinc-300">{material.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Technology Filter */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-sm">Công nghệ</h4>
            {filterParams.technology && (
              <button
                onClick={() => handleFilterChange('technology', '')}
                className="text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white underline"
              >
                {t.filters.clear}
              </button>
            )}
          </div>
          <div className="space-y-2">
            {technologyOptions.map((technology) => (
              <label key={technology.value} className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="technology"
                  value={technology.value}
                  checked={filterParams.technology === technology.value}
                  onChange={(e) => handleFilterChange('technology', e.target.value)}
                  className="mr-2 cursor-pointer"
                />
                <span className="text-sm text-gray-700 dark:text-zinc-300">{technology.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Gender Filter */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-sm">{t.filters.gender}</h4>
            {filterParams.gender && (
              <button
                onClick={() => handleFilterChange('gender', '')}
                className="text-xs text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white underline"
              >
                {t.filters.clear}
              </button>
            )}
          </div>
          <div className="space-y-2">
            <label className="flex items-center cursor-pointer">
              <input
                type="radio"
                name="gender"
                value=""
                checked={!filterParams.gender}
                onChange={(e) => handleFilterChange('gender', e.target.value)}
                className="mr-2 cursor-pointer"
              />
              <span className="text-sm text-gray-700 dark:text-zinc-300">{t.filters.all}</span>
            </label>
            {[
              { label: t.nav.men, value: 'men' },
              { label: t.nav.women, value: 'women' },
              { label: t.nav.kids, value: 'kids' },
            ].map((gender) => (
              <label key={gender.value} className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="gender"
                  value={gender.value}
                  checked={filterParams.gender === gender.value}
                  onChange={(e) => handleFilterChange('gender', e.target.value)}
                  className="mr-2 cursor-pointer"
                />
                <span className="text-sm text-gray-700 dark:text-zinc-300">{gender.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductFilter;
