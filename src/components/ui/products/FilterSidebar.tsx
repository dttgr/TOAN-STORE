'use client';
import { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';

interface FilterOption {
  label: string;
  value: string;
  count?: number;
}

interface FilterSection {
  title: string;
  key: string;
  options: FilterOption[];
  type: 'checkbox' | 'radio';
}

interface FilterSidebarProps {
  onFilterChange: (filters: Record<string, string[]>) => void;
  activeFilters: Record<string, string[]>;
}

export default function FilterSidebar({ onFilterChange, activeFilters }: FilterSidebarProps) {
  const [expandedSections, setExpandedSections] = useState<string[]>([
    'price',
    'category',
    'color',
    'size',
  ]);
  const [filterSections, setFilterSections] = useState<FilterSection[]>([
    {
      title: 'Giá',
      key: 'price',
      type: 'radio',
      options: [
        { label: 'Dưới 1 triệu', value: '0-1000000' },
        { label: '1 - 2 triệu', value: '1000000-2000000' },
        { label: '2 - 3 triệu', value: '2000000-3000000' },
        { label: '3 - 5 triệu', value: '3000000-5000000' },
        { label: 'Trên 5 triệu', value: '5000000-999999999' },
      ],
    },
    {
      title: 'Danh mục',
      key: 'category',
      type: 'checkbox',
      options: [],
    },
    {
      title: 'Màu sắc',
      key: 'color',
      type: 'checkbox',
      options: [],
    },
    {
      title: 'Kích cỡ',
      key: 'size',
      type: 'checkbox',
      options: [],
    },
  ]);

  // Fetch real filter options from CSDL MySQL
  useEffect(() => {
    async function loadFilters() {
      try {
        const res = await fetch('/api/products/filters');
        const json = await res.json();
        if (res.ok && json.success && json.data) {
          const data = json.data;
          const dynamicSections: FilterSection[] = [
            {
              title: 'Giá',
              key: 'price',
              type: 'radio',
              options: [
                { label: 'Dưới 1 triệu', value: '0-1000000' },
                { label: '1 - 2 triệu', value: '1000000-2000000' },
                { label: '2 - 3 triệu', value: '2000000-3000000' },
                { label: '3 - 5 triệu', value: '3000000-5000000' },
                { label: 'Trên 5 triệu', value: '5000000-999999999' },
              ],
            },
            {
              title: 'Danh mục (CSDL)',
              key: 'category',
              type: 'checkbox',
              options: Array.isArray(data.categories)
                ? data.categories.map((c: any) => ({ label: c.name, value: c.slug }))
                : [],
            },
            {
              title: 'Màu sắc (CSDL)',
              key: 'color',
              type: 'checkbox',
              options: Array.isArray(data.colors)
                ? data.colors.map((c: any) => ({ label: c.label, value: c.value }))
                : [],
            },
            {
              title: 'Kích cỡ (CSDL)',
              key: 'size',
              type: 'checkbox',
              options: Array.isArray(data.sizes?.all)
                ? data.sizes.all.map((s: string) => ({ label: s, value: s }))
                : [],
            },
          ];
          setFilterSections(dynamicSections);
        }
      } catch (e) {
        console.warn('Failed to load filter sections from CSDL:', e);
      }
    }
    loadFilters();
  }, []);

  const toggleSection = (key: string) => {
    setExpandedSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleFilterChange = (sectionKey: string, value: string, type: 'checkbox' | 'radio') => {
    const currentFilters = { ...activeFilters };

    if (type === 'radio') {
      currentFilters[sectionKey] = [value];
    } else {
      if (!currentFilters[sectionKey]) {
        currentFilters[sectionKey] = [];
      }

      if (currentFilters[sectionKey].includes(value)) {
        currentFilters[sectionKey] = currentFilters[sectionKey].filter((v) => v !== value);
        if (currentFilters[sectionKey].length === 0) {
          delete currentFilters[sectionKey];
        }
      } else {
        currentFilters[sectionKey] = [...currentFilters[sectionKey], value];
      }
    }

    onFilterChange(currentFilters);
  };

  const clearAllFilters = () => {
    onFilterChange({});
  };

  const hasActiveFilters = Object.keys(activeFilters).length > 0;

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <div className="flex items-center justify-between mb-6 pb-4 border-b">
        <h3 className="font-helvetica-medium text-lg">Bộ lọc</h3>
        {hasActiveFilters && (
          <button
            onClick={clearAllFilters}
            className="text-sm text-red-600 hover:text-red-700 flex items-center gap-1"
          >
            <X className="w-4 h-4" />
            Xóa tất cả
          </button>
        )}
      </div>

      <div className="space-y-6">
        {filterSections.map((section) => (
          <div key={section.key} className="border-b pb-4 last:border-b-0">
            <button
              onClick={() => toggleSection(section.key)}
              className="flex items-center justify-between w-full text-left font-medium py-2 hover:text-gray-600 transition-colors"
            >
              <span>{section.title}</span>
              {expandedSections.includes(section.key) ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {expandedSections.includes(section.key) && (
              <div className="mt-3 space-y-2 max-h-60 overflow-y-auto pr-1">
                {section.options.map((option) => (
                  <label
                    key={option.value}
                    className="flex items-center space-x-3 text-sm cursor-pointer hover:bg-gray-50 p-1.5 rounded"
                  >
                    <input
                      type={section.type}
                      name={section.key}
                      checked={activeFilters[section.key]?.includes(option.value) || false}
                      onChange={() => handleFilterChange(section.key, option.value, section.type)}
                      className="rounded border-gray-300 text-black focus:ring-black"
                    />
                    <span className="flex-1">{option.label}</span>
                    {option.count !== undefined && (
                      <span className="text-xs text-gray-400">({option.count})</span>
                    )}
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
