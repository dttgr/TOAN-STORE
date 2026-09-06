'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Edit2,
  Check,
  Sparkles,
  SlidersHorizontal,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface AttributeItem {
  id?: number;
  name: string;
  nameEn?: string;
  type: 'select' | 'text';
  options?: string[];
  isCustom?: boolean;
}

interface CategoryAttributesModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryId: number;
  categoryName: string;
}

export default function CategoryAttributesModal({
  isOpen,
  onClose,
  categoryId,
  categoryName,
}: CategoryAttributesModalProps) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [attributes, setAttributes] = useState<AttributeItem[]>([]);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  // Form state for new / edit attribute
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<'select' | 'text'>('select');
  const [formOptionsStr, setFormOptionsStr] = useState('');

  const fetchAttributes = async () => {
    if (!categoryId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/categories/${categoryId}/attributes`);
      const data = await res.json();
      if (data.success && data.data) {
        const custom: AttributeItem[] = (data.data.customAttributes || []).map((a: any) => ({
          id: a.id,
          name: a.name,
          type: a.type || 'select',
          options: Array.isArray(a.options) ? a.options : [],
          isCustom: true,
        }));

        const presetAttrs: AttributeItem[] = (data.data.preset?.attributes || []).map((a: any) => ({
          name: a.name,
          nameEn: a.nameEn,
          type: a.type,
          options: a.options || [],
          isCustom: false,
        }));

        // Merge: If custom has items, show them, else show preset attributes
        if (custom.length > 0) {
          setAttributes(custom);
        } else {
          setAttributes(presetAttrs);
        }
      }
    } catch (error) {
      console.error('Failed to fetch category attributes:', error);
      toast.error(isEn ? 'Failed to load attributes' : 'Không thể tải thuộc tính danh mục');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchAttributes();
      resetForm();
    }
  }, [isOpen, categoryId]);

  const resetForm = () => {
    setEditingIndex(null);
    setFormName('');
    setFormType('select');
    setFormOptionsStr('');
  };

  const handleStartEdit = (index: number) => {
    const attr = attributes[index];
    setEditingIndex(index);
    setFormName(attr.name);
    setFormType(attr.type);
    setFormOptionsStr(attr.options ? attr.options.join(', ') : '');
  };

  const handleSaveAttribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error(isEn ? 'Attribute name is required' : 'Tên thuộc tính không được để trống');
      return;
    }

    const options =
      formType === 'select'
        ? formOptionsStr
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    setSaving(true);
    try {
      if (editingIndex !== null) {
        const target = attributes[editingIndex];
        if (target.id) {
          // Update in DB
          const res = await fetch(`/api/categories/${categoryId}/attributes/${target.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: formName.trim(),
              type: formType,
              options,
            }),
          });
          const resData = await res.json();
          if (!resData.success) throw new Error(resData.message);
        } else {
          // If was preset, save to DB as new
          const res = await fetch(`/api/categories/${categoryId}/attributes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: formName.trim(),
              type: formType,
              options,
            }),
          });
          const resData = await res.json();
          if (!resData.success) throw new Error(resData.message);
        }
        toast.success(isEn ? 'Attribute updated successfully' : 'Cập nhật thuộc tính thành công');
      } else {
        // Create new attribute in DB
        const res = await fetch(`/api/categories/${categoryId}/attributes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formName.trim(),
            type: formType,
            options,
          }),
        });
        const resData = await res.json();
        if (!resData.success) throw new Error(resData.message);
        toast.success(isEn ? 'Attribute created successfully' : 'Thêm thuộc tính thành công');
      }

      await fetchAttributes();
      resetForm();
    } catch (error: any) {
      console.error('Error saving attribute:', error);
      toast.error(error.message || (isEn ? 'Failed to save' : 'Lưu thuộc tính thất bại'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAttribute = async (index: number) => {
    const target = attributes[index];
    if (
      !window.confirm(
        isEn
          ? `Delete attribute "${target.name}"?`
          : `Bạn có chắc muốn xóa thuộc tính "${target.name}"?`
      )
    ) {
      return;
    }

    if (target.id) {
      try {
        const res = await fetch(`/api/categories/${categoryId}/attributes/${target.id}`, {
          method: 'DELETE',
        });
        const resData = await res.json();
        if (!resData.success) throw new Error(resData.message);
        toast.success(isEn ? 'Deleted successfully' : 'Đã xóa thuộc tính');
        fetchAttributes();
      } catch (error: any) {
        toast.error(error.message || (isEn ? 'Failed to delete' : 'Xóa thất bại'));
      }
    } else {
      // Local preset removal from list
      setAttributes(attributes.filter((_, i) => i !== index));
      toast.success(isEn ? 'Removed' : 'Đã ẩn thuộc tính mẫu');
    }
  };

  const handleSeedPresetsToDatabase = async () => {
    setSaving(true);
    try {
      for (const attr of attributes) {
        if (!attr.id) {
          await fetch(`/api/categories/${categoryId}/attributes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: attr.name,
              type: attr.type,
              options: attr.options || [],
            }),
          });
        }
      }
      toast.success(
        isEn ? 'Saved all presets to database' : 'Đã lưu tất cả thuộc tính mẫu vào CSDL MySQL'
      );
      await fetchAttributes();
    } catch (error) {
      console.error(error);
      toast.error(isEn ? 'Error saving presets' : 'Lỗi khi lưu thuộc tính mẫu');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-zinc-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-black text-white rounded-2xl shadow-sm">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-zinc-900 uppercase tracking-tight">
                {isEn ? 'Manage Category Attributes' : 'Quản Lý Thuộc Tính Danh Mục'}
              </h2>
              <p className="text-xs font-medium text-zinc-500">
                {isEn ? 'Category: ' : 'Danh mục: '}
                <span className="font-bold text-zinc-800">{categoryName}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Add / Edit Form */}
          <form
            onSubmit={handleSaveAttribute}
            className="p-5 bg-zinc-50 rounded-2xl border border-zinc-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-800 flex items-center gap-1.5">
                {editingIndex !== null ? (
                  <Edit2 className="w-3.5 h-3.5" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                {editingIndex !== null
                  ? isEn
                    ? 'Edit Attribute'
                    : 'Chỉnh sửa thuộc tính'
                  : isEn
                    ? 'Add New Attribute'
                    : 'Thêm thuộc tính mới'}
              </h3>
              {editingIndex !== null && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-zinc-500 hover:text-zinc-800 underline font-medium"
                >
                  {isEn ? 'Cancel Edit' : 'Hủy chỉnh sửa'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 mb-1">
                  {isEn
                    ? 'Attribute Name (e.g. Cushioning Tech, Upper Material)'
                    : 'Tên thuộc tính (vd: Công nghệ đệm, Chất liệu...)'}{' '}
                  *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder={isEn ? 'e.g. Cushioning Technology' : 'vd: Công nghệ đệm (Cushion)'}
                  className="w-full px-3.5 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-black"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 mb-1">
                  {isEn ? 'Input Type' : 'Kiểu nhập'}
                </label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as any)}
                  className="w-full px-3.5 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-black"
                >
                  <option value="select">
                    {isEn ? 'Dropdown (Select)' : 'Menu chọn (Dropdown)'}
                  </option>
                  <option value="text">{isEn ? 'Text Input' : 'Văn bản (Text)'}</option>
                </select>
              </div>
            </div>

            {formType === 'select' && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 mb-1">
                  {isEn ? 'Options (comma separated)' : 'Các tùy chọn (cách nhau bởi dấu phẩy ,)'}
                </label>
                <input
                  type="text"
                  value={formOptionsStr}
                  onChange={(e) => setFormOptionsStr(e.target.value)}
                  placeholder={
                    isEn
                      ? 'e.g. Nike Zoom Air, React Foam, Air Max, ZoomX'
                      : 'vd: Nike Zoom Air, React Foam, Air Max, ZoomX'
                  }
                  className="w-full px-3.5 py-2 bg-white border border-zinc-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-black"
                />
                <p className="text-[10px] text-zinc-400 mt-1">
                  {isEn
                    ? 'Separate options with commas. Example: Option A, Option B, Option C'
                    : 'Nhập các lựa chọn cách nhau bởi dấu phẩy. Ví dụ: TF (Sân cỏ nhân tạo), FG (Sân cỏ tự nhiên)'}
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-black text-white hover:bg-zinc-800 font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
              >
                {saving ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                {editingIndex !== null
                  ? isEn
                    ? 'Save Changes'
                    : 'Lưu Thay Đổi'
                  : isEn
                    ? 'Add Attribute'
                    : 'Thêm Thuộc Tính'}
              </button>
            </div>
          </form>

          {/* List of current attributes */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-800">
                {isEn
                  ? 'Current Attributes for this Category'
                  : 'Danh sách thuộc tính của danh mục'}{' '}
                ({attributes.length})
              </h3>
              {attributes.some((a) => !a.id) && (
                <button
                  type="button"
                  onClick={handleSeedPresetsToDatabase}
                  disabled={saving}
                  className="px-3 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-[11px] rounded-lg border border-emerald-200 transition-colors flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  {isEn ? 'Save Defaults to Database' : 'Lưu mẫu mặc định vào CSDL'}
                </button>
              )}
            </div>

            {loading ? (
              <div className="py-12 text-center text-zinc-400 text-xs">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-zinc-300" />
                {isEn ? 'Loading attributes...' : 'Đang tải thuộc tính...'}
              </div>
            ) : attributes.length === 0 ? (
              <div className="py-8 text-center bg-zinc-50 rounded-2xl border border-dashed border-zinc-200 text-xs text-zinc-500 font-medium">
                {isEn
                  ? 'No attributes defined yet. Add one above!'
                  : 'Chưa có thuộc tính nào. Hãy thêm ở form phía trên!'}
              </div>
            ) : (
              <div className="space-y-2.5">
                {attributes.map((attr, index) => (
                  <div
                    key={index}
                    className="p-4 bg-white rounded-2xl border border-zinc-200 hover:border-zinc-300 transition-all shadow-sm flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-zinc-900">{attr.name}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600 uppercase font-bold">
                          {attr.type === 'select'
                            ? isEn
                              ? 'Dropdown'
                              : 'Lựa chọn'
                            : isEn
                              ? 'Text'
                              : 'Văn bản'}
                        </span>
                        {attr.id ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium border border-emerald-200">
                            CSDL MySQL
                          </span>
                        ) : (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500 font-medium">
                            Gợi ý mẫu
                          </span>
                        )}
                      </div>

                      {attr.options && attr.options.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {attr.options.map((opt, optIdx) => (
                            <span
                              key={optIdx}
                              className="text-[11px] px-2.5 py-0.5 bg-zinc-50 text-zinc-700 rounded-lg border border-zinc-100 font-medium"
                            >
                              {opt}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(index)}
                        className="p-2 text-zinc-500 hover:text-black hover:bg-zinc-100 rounded-xl transition-colors"
                        title={isEn ? 'Edit' : 'Chỉnh sửa'}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAttribute(index)}
                        className="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                        title={isEn ? 'Delete' : 'Xóa thuộc tính'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-100 bg-zinc-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold uppercase tracking-wider text-zinc-700 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-colors shadow-sm"
          >
            {isEn ? 'Close' : 'Đóng'}
          </button>
        </div>
      </div>
    </div>
  );
}
