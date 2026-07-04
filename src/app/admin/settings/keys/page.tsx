'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { toast, Toaster } from 'react-hot-toast';
import {
  Key,
  Eye,
  EyeOff,
  Save,
  Trash2,
  ShieldAlert,
  Plus,
  Copy,
  Check,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import { HasPermission } from '@/contexts/AdminAuthContext';

interface SystemKey {
  key: string;
  isConfigured: boolean;
  source: 'database' | 'env';
  displayValue: string;
  isOverride: boolean;
}

interface ExternalKey {
  id: number;
  name: string;
  prefix: string;
  scopes: string[];
  status: 'active' | 'revoked';
  expiresAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

export default function ApiKeysPage() {
  const [activeTab, setActiveTab] = useState<'system' | 'external'>('system');
  const [systemKeys, setSystemKeys] = useState<SystemKey[]>([]);
  const [externalKeys, setExternalKeys] = useState<ExternalKey[]>([]);
  const [loading, setLoading] = useState(true);

  // System key states
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [savingKey, setSavingKey] = useState<string | null>(null);

  // Create key states
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [selectedScopes, setSelectedScopes] = useState<string[]>(['read:products']);
  const [newKeyExpiry, setNewKeyExpiry] = useState('');
  const [creatingKey, setCreatingKey] = useState(false);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<{ apiKey: string; name: string } | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  // Available scopes to select
  const AVAILABLE_SCOPES = [
    { name: 'read:products', desc: 'Xem danh sách & chi tiết sản phẩm' },
    { name: 'write:products', desc: 'Thêm mới/Cập nhật thông tin sản phẩm' },
    { name: 'read:orders', desc: 'Xem danh sách & chi tiết đơn hàng' },
    { name: 'write:orders', desc: 'Cập nhật trạng thái & thông tin giao hàng' },
    { name: 'read:inventory', desc: 'Tra cứu thông tin tồn kho' },
  ];

  const fetchKeys = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/settings/keys');
      const data = await res.json();
      if (data.success) {
        setSystemKeys(data.data.systemKeys || []);
        setExternalKeys(data.data.externalKeys || []);
      } else {
        toast.error(data.message || 'Lỗi tải danh sách API Keys');
      }
    } catch (err) {
      console.error(err);
      toast.error('Lỗi kết nối máy chủ');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKeys();
  }, []);

  const handleUpdateSystemKey = async (key: string, clear = false) => {
    setSavingKey(key);
    try {
      const res = await fetch('/api/admin/settings/keys', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key,
          value: clear ? '' : editValue,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(clear ? 'Đã gỡ bỏ ghi đè thành công' : 'Đã cập nhật cấu hình thành công');
        setEditingKey(null);
        setEditValue('');
        fetchKeys();
      } else {
        toast.error(data.message || 'Cập nhật thất bại');
      }
    } catch (err) {
      console.error(err);
      toast.error('Lỗi khi lưu cấu hình');
    } finally {
      setSavingKey(null);
    }
  };

  const handleCreateExternalKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) {
      toast.error('Vui lòng nhập tên API Key');
      return;
    }
    if (selectedScopes.length === 0) {
      toast.error('Vui lòng chọn ít nhất một scope');
      return;
    }

    setCreatingKey(true);
    try {
      const res = await fetch('/api/admin/settings/keys/external', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newKeyName,
          scopes: selectedScopes,
          expiresAt: newKeyExpiry ? new Date(newKeyExpiry).toISOString() : null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setNewlyCreatedKey(data.data);
        toast.success('Đã sinh API Key mới thành công!');
        fetchKeys();
        setNewKeyName('');
        setSelectedScopes(['read:products']);
        setNewKeyExpiry('');
      } else {
        toast.error(data.message || 'Tạo API Key thất bại');
      }
    } catch (err) {
      console.error(err);
      toast.error('Lỗi kết nối máy chủ');
    } finally {
      setCreatingKey(false);
    }
  };

  const handleRevokeKey = async (id: number) => {
    if (
      !confirm(
        'Bạn có chắc chắn muốn thu hồi (vô hiệu hóa) API Key này không? Hành động này không thể hoàn tác.'
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/settings/keys/external?id=${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Đã thu hồi API Key thành công');
        fetchKeys();
      } else {
        toast.error(data.message || 'Thu hồi thất bại');
      }
    } catch (err) {
      console.error(err);
      toast.error('Lỗi khi thu hồi API Key');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Đã sao chép vào bộ nhớ tạm!');
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleScope = (scopeName: string) => {
    if (selectedScopes.includes(scopeName)) {
      setSelectedScopes(selectedScopes.filter((s) => s !== scopeName));
    } else {
      setSelectedScopes([...selectedScopes, scopeName]);
    }
  };

  return (
    <AdminLayout>
      <Toaster position="top-right" />
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-end border-b border-zinc-200 pb-5">
          <div>
            <h1 className="text-3xl font-extrabold text-zinc-950 flex items-center gap-3">
              <Key className="w-8 h-8 text-black" />
              <span>Quản lý API Keys & Cấu hình Env</span>
            </h1>
            <p className="mt-2 text-sm text-zinc-500">
              Quản lý khóa tích hợp đối tác ngoại vi và ghi đè các API Key của bên thứ ba động
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-zinc-200">
          <button
            onClick={() => setActiveTab('system')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'system'
                ? 'border-black text-black'
                : 'border-transparent text-zinc-500 hover:text-black'
            }`}
          >
            API Keys Hệ thống (Overrides)
          </button>
          <button
            onClick={() => setActiveTab('external')}
            className={`py-3 px-6 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'external'
                ? 'border-black text-black'
                : 'border-transparent text-zinc-500 hover:text-black'
            }`}
          >
            API Tích hợp Đối tác (Third-party)
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-950"></div>
              <p className="mt-2 text-zinc-500">Đang tải cấu hình...</p>
            </div>
          </div>
        ) : activeTab === 'system' ? (
          /* SYSTEM TAB */
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-zinc-100 bg-zinc-50 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-zinc-900">Ghi đè biến môi trường (.env)</h3>
                <p className="text-xs text-zinc-500 mt-1">
                  Giá trị cấu hình lưu trong database sẽ ưu tiên chạy trước file .env tĩnh của
                  Server. Sẽ hữu dụng khi cần đổi Key nhanh mà không restart container docker.
                </p>
              </div>
              <ShieldAlert className="text-amber-500 w-5 h-5" />
            </div>

            <div className="divide-y divide-zinc-200">
              {systemKeys.map((item) => (
                <div
                  key={item.key}
                  className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <span className="text-sm font-mono font-bold text-zinc-800">{item.key}</span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          item.source === 'database'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-zinc-100 text-zinc-700'
                        }`}
                      >
                        Source: {item.source === 'database' ? 'Database override' : 'Default .env'}
                      </span>
                      {item.isConfigured ? (
                        <span className="text-xs text-emerald-600 font-medium">● Hoạt động</span>
                      ) : (
                        <span className="text-xs text-rose-500 font-medium">○ Chưa cấu hình</span>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 max-w-md">
                    {editingKey === item.key ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          placeholder="Nhập giá trị cấu hình mới..."
                          className="w-full text-xs font-mono px-3 py-2 border border-zinc-300 rounded-lg focus:ring-1 focus:ring-black focus:border-black outline-none"
                          autoFocus
                        />
                        <button
                          onClick={() => handleUpdateSystemKey(item.key)}
                          disabled={savingKey === item.key}
                          className="p-2 bg-black text-white rounded-lg hover:bg-zinc-800 disabled:opacity-50 transition-colors"
                          title="Lưu"
                        >
                          <Save size={16} />
                        </button>
                        <button
                          onClick={() => {
                            setEditingKey(null);
                            setEditValue('');
                          }}
                          className="p-2 border border-zinc-300 text-zinc-700 rounded-lg hover:bg-zinc-50 transition-colors"
                          title="Hủy"
                        >
                          <EyeOff size={16} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between bg-zinc-50 border border-zinc-200 px-3 py-2 rounded-lg text-xs font-mono text-zinc-600 w-full overflow-hidden">
                        <span className="break-all pr-2">{item.displayValue}</span>
                        <HasPermission do="write:settings">
                          <div className="flex items-center gap-1 shrink-0 ml-2">
                            <button
                              onClick={() => {
                                setEditingKey(item.key);
                                setEditValue('');
                              }}
                              className="px-2.5 py-1 bg-blue-50 text-blue-600 border border-blue-100 rounded-md hover:bg-blue-100 hover:text-blue-700 transition-colors font-semibold text-[11px] shadow-xs"
                            >
                              Chỉnh sửa
                            </button>
                            {item.isOverride && (
                              <button
                                onClick={() => handleUpdateSystemKey(item.key, true)}
                                disabled={savingKey === item.key}
                                className="p-1 bg-red-50 text-red-600 border border-red-100 rounded-md hover:bg-red-100 hover:text-red-700 transition-colors shadow-xs"
                                title="Xóa cấu hình ghi đè trong DB, quay lại mặc định .env"
                              >
                                <RotateCcw size={13} />
                              </button>
                            )}
                          </div>
                        </HasPermission>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* EXTERNAL THIRD-PARTY TAB */
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-zinc-200 shadow-sm">
              <div>
                <h3 className="text-lg font-bold text-zinc-950">API Keys Bên Thứ Ba</h3>
                <p className="text-xs text-zinc-500 mt-1">
                  Cấp quyền truy cập API an toàn cho hệ thống CRM, ERP, Đơn vị vận chuyển hoặc Đối
                  tác đồng bộ dữ liệu.
                </p>
              </div>
              <HasPermission do="write:settings">
                <button
                  onClick={() => setCreateModalOpen(true)}
                  className="flex items-center gap-2 bg-black hover:bg-zinc-800 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors shadow-sm"
                >
                  <Plus size={16} />
                  <span>Tạo API Key đối tác</span>
                </button>
              </HasPermission>
            </div>

            {/* List Table */}
            <div className="bg-white border border-zinc-200 rounded-xl shadow-sm overflow-hidden">
              {externalKeys.length === 0 ? (
                <div className="p-12 text-center text-zinc-500">
                  <Key className="w-12 h-12 mx-auto text-zinc-300 mb-3" />
                  <p className="font-medium text-sm">Chưa có API Key đối tác nào được sinh ra</p>
                  <p className="text-xs text-zinc-400 mt-1">
                    Nhấp vào nút Tạo API Key để khởi động kết nối mới
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-700 font-bold">
                        <th className="p-4">Tên Key / Đối tác</th>
                        <th className="p-4">Prefix hiển thị</th>
                        <th className="p-4">Scopes phân quyền</th>
                        <th className="p-4">Thời hạn</th>
                        <th className="p-4">Lần dùng cuối</th>
                        <th className="p-4">Trạng thái</th>
                        <th className="p-4 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-150">
                      {externalKeys.map((key) => (
                        <tr key={key.id} className="hover:bg-zinc-50/50 transition-colors">
                          <td className="p-4 font-semibold text-zinc-950">{key.name}</td>
                          <td className="p-4">
                            <code className="bg-zinc-100 text-zinc-800 px-2 py-1 rounded text-xs">
                              {key.prefix}
                            </code>
                          </td>
                          <td className="p-4">
                            <div className="flex flex-wrap gap-1">
                              {key.scopes.map((scope) => (
                                <span
                                  key={scope}
                                  className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200"
                                >
                                  {scope}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="p-4 text-xs text-zinc-600">
                            {key.expiresAt
                              ? new Date(key.expiresAt).toLocaleDateString('vi-VN')
                              : 'Vô thời hạn'}
                          </td>
                          <td className="p-4 text-xs text-zinc-600">
                            {key.lastUsedAt
                              ? new Date(key.lastUsedAt).toLocaleString('vi-VN')
                              : 'Chưa sử dụng'}
                          </td>
                          <td className="p-4">
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                key.status === 'active'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {key.status === 'active' ? 'Active' : 'Revoked'}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            {key.status === 'active' && (
                              <HasPermission do="write:settings">
                                <button
                                  onClick={() => handleRevokeKey(key.id)}
                                  className="px-3 py-1.5 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 hover:text-red-700 transition-colors text-xs font-semibold shadow-xs"
                                >
                                  Thu hồi (Revoke)
                                </button>
                              </HasPermission>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal: CREATE KEY */}
        {createModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white rounded-xl max-w-2xl w-full border border-zinc-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="p-6 border-b border-zinc-200 bg-zinc-50 flex justify-between items-center">
                <h3 className="text-lg font-bold text-zinc-950">Khởi tạo API Key Đối tác mới</h3>
                <button
                  onClick={() => {
                    setCreateModalOpen(false);
                    setNewlyCreatedKey(null);
                  }}
                  className="text-zinc-500 hover:text-black font-semibold text-xl leading-none"
                >
                  &times;
                </button>
              </div>

              {!newlyCreatedKey ? (
                /* FORM FORM */
                <form onSubmit={handleCreateExternalKey} className="p-6 space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-zinc-800 mb-1">
                      Tên định danh đối tác / mục đích sử dụng
                    </label>
                    <input
                      type="text"
                      value={newKeyName}
                      onChange={(e) => setNewKeyName(e.target.value)}
                      placeholder="Ví dụ: Đơn vị Giao Hàng Nhanh (GHN), Sync Meilisearch..."
                      className="w-full px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent outline-none text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-zinc-800 mb-2">
                      Phân quyền truy cập (Scopes)
                    </label>
                    <div className="space-y-2 border border-zinc-200 rounded-lg p-4 divide-y divide-zinc-100 max-h-56 overflow-y-auto">
                      {AVAILABLE_SCOPES.map((scope) => (
                        <div
                          key={scope.name}
                          onClick={() => toggleScope(scope.name)}
                          className="flex items-start gap-3 py-2 cursor-pointer select-none"
                        >
                          <input
                            type="checkbox"
                            checked={selectedScopes.includes(scope.name)}
                            onChange={() => {}} // handled by outer click
                            className="w-4 h-4 mt-0.5 accent-black cursor-pointer"
                          />
                          <div>
                            <span className="text-sm font-mono font-bold text-zinc-950 block">
                              {scope.name}
                            </span>
                            <span className="text-xs text-zinc-500">{scope.desc}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-zinc-800 mb-1">
                      Thời hạn hết hạn (Bỏ trống nếu vô hạn)
                    </label>
                    <input
                      type="date"
                      value={newKeyExpiry}
                      onChange={(e) => setNewKeyExpiry(e.target.value)}
                      className="px-4 py-2 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent outline-none text-sm"
                    />
                  </div>

                  <div className="flex gap-4 pt-4 border-t border-zinc-150 justify-end">
                    <button
                      type="button"
                      onClick={() => setCreateModalOpen(false)}
                      className="px-4 py-2 text-sm font-semibold border border-zinc-300 text-zinc-700 rounded-lg hover:bg-zinc-50 transition-colors"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="submit"
                      disabled={creatingKey}
                      className="px-5 py-2 text-sm font-bold bg-black text-white rounded-lg hover:bg-zinc-800 disabled:opacity-50 transition-colors shadow-sm"
                    >
                      {creatingKey ? 'Đang tạo key...' : 'Sinh API Key'}
                    </button>
                  </div>
                </form>
              ) : (
                /* RESULT RESULT DISPLAY KEY ONCE */
                <div className="p-6 space-y-6">
                  <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg flex items-start gap-3">
                    <AlertTriangle className="text-amber-500 w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-bold text-amber-800">
                        CẢNH BÁO AN TOÀN QUAN TRỌNG
                      </h4>
                      <p className="text-xs text-amber-700 mt-1">
                        Hãy sao chép và lưu trữ API Key này ngay lập tức. Vì lý do bảo mật,{' '}
                        <strong>bạn sẽ không thể xem lại khóa này một lần nào nữa</strong> sau khi
                        đóng cửa sổ này.
                      </p>
                    </div>
                  </div>

                  <div>
                    <span className="text-xs font-bold text-zinc-500 uppercase block mb-1">
                      API Key của {newlyCreatedKey.name}:
                    </span>
                    <div className="flex items-center gap-2 bg-zinc-900 text-zinc-50 p-4 rounded-lg font-mono text-sm break-all select-all relative overflow-hidden">
                      <span className="flex-1">{newlyCreatedKey.apiKey}</span>
                      <button
                        onClick={() => copyToClipboard(newlyCreatedKey.apiKey)}
                        className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded-md transition-colors text-zinc-300 hover:text-white"
                        title="Sao chép"
                      >
                        {copied ? (
                          <Check size={16} className="text-emerald-400" />
                        ) : (
                          <Copy size={16} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-zinc-150">
                    <button
                      type="button"
                      onClick={() => {
                        setCreateModalOpen(false);
                        setNewlyCreatedKey(null);
                      }}
                      className="px-6 py-2.5 bg-black hover:bg-zinc-800 text-white font-bold rounded-lg text-sm transition-colors shadow-sm"
                    >
                      Tôi đã sao chép khóa, Đóng lại
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
