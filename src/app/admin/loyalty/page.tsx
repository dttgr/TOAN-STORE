'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  Award,
  Plus,
  History,
  Coins,
  UserCheck,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface PointTx {
  id: number;
  userId: number;
  customerName?: string;
  customerEmail?: string;
  orderId?: number;
  points: number;
  type: 'earn' | 'redeem' | 'bonus' | 'adjust' | 'expire';
  description?: string;
  createdAt: string;
}

export default function LoyaltyPage() {
  const [list, setList] = useState<PointTx[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);

  // Audit Log state
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<{ id: number; name: string }>({ id: 0, name: '' });

  // Form
  const [userId, setUserId] = useState('');
  const [points, setPoints] = useState(100);
  const [type, setType] = useState<'bonus' | 'adjust'>('bonus');
  const [description, setDescription] = useState('Thưởng điểm tri ân khách hàng');

  useEffect(() => {
    fetchList();
  }, []);

  const fetchCustomers = async () => {
    try {
      const res = await fetch('/api/admin/loyalty?mode=users');
      const data = await res.json();
      if (data.success) setCustomers(data.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const openAdjustModal = () => {
    setUserId('');
    setPoints(100);
    setType('bonus');
    setDescription('Thưởng điểm tri ân khách hàng');
    setShowModal(true);
    fetchCustomers();
  };

  const fetchList = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/loyalty');
      const data = await res.json();
      if (data.success) setList(data.data || []);
    } catch (err) {
      toast.error('Lỗi tải danh sách điểm thưởng');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!userId || !points) {
      toast.error('Vui lòng chọn hoặc điền ID Khách hàng và Số điểm');
      return;
    }
    try {
      const res = await fetch('/api/admin/loyalty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, points, type, description }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Cập nhật điểm thưởng thành công!');
        setShowModal(false);
        fetchList();
      } else {
        toast.error(data.message || 'Lỗi cập nhật');
      }
    } catch (err) {
      toast.error('Lỗi máy chủ');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-zinc-100 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-500 text-white rounded-xl shadow-md shadow-amber-500/20">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-900">
                Chương Trình Tích Điểm & Hội Viên (Loyalty)
              </h1>
              <p className="text-xs text-zinc-500 mt-0.5">
                Quản lý lịch sử cộng/trừ điểm thưởng và hạng thành viên khách hàng
              </p>
            </div>
          </div>
          <button
            onClick={openAdjustModal}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl hover:bg-zinc-800 transition-all font-medium text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" /> Cộng / Trừ Điểm Thủ Công
          </button>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <Coins className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 font-bold uppercase">Quy Tắc Tích Điểm</p>
              <h3 className="text-lg font-black text-zinc-900 mt-0.5">100.000đ = 1 Điểm</h3>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 font-bold uppercase">Quy Đổi Tiêu Điểm</p>
              <h3 className="text-lg font-black text-zinc-900 mt-0.5">1 Điểm = 1.000đ</h3>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-zinc-100 shadow-sm flex items-center gap-4">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 font-bold uppercase">Hạng Hội Viên</p>
              <h3 className="text-sm font-bold text-zinc-800 mt-0.5">
                Bronze • Silver • Gold • Platinum
              </h3>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-zinc-100 bg-zinc-50/50 flex justify-between items-center">
            <h3 className="font-bold text-zinc-800 text-sm">
              Nhật ký biến động điểm thưởng gần đây
            </h3>
            <button
              onClick={fetchList}
              className="text-xs text-zinc-500 hover:text-black flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Làm mới
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center items-center h-48">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black" />
            </div>
          ) : list.length === 0 ? (
            <div className="text-center py-16 text-zinc-400 italic text-sm">
              Chưa có giao dịch điểm thưởng nào.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50 border-b border-zinc-100 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                  <tr>
                    <th className="p-4">Khách hàng</th>
                    <th className="p-4">Loại giao dịch</th>
                    <th className="p-4">Số điểm</th>
                    <th className="p-4">Nội dung / Ghi chú</th>
                    <th className="p-4 text-right">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {list.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50/60 transition-colors">
                      <td className="p-4">
                        <h4 className="font-bold text-zinc-900">
                          {item.customerName || `Khách hàng #${item.userId}`}
                        </h4>
                        <p className="text-xs text-zinc-400">
                          {item.customerEmail || `User ID: ${item.userId}`}
                        </p>
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                            item.points > 0
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : 'bg-rose-50 text-rose-700 border border-rose-100'
                          }`}
                        >
                          {item.points > 0 ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          )}
                          {item.type === 'earn'
                            ? 'Tích điểm đơn hàng'
                            : item.type === 'bonus'
                              ? 'Thưởng mốc hội viên'
                              : item.type === 'redeem'
                                ? 'Tiêu điểm đổi quà'
                                : 'Điều chỉnh admin'}
                        </span>
                      </td>
                      <td
                        className={`p-4 font-black text-base ${item.points > 0 ? 'text-emerald-600' : 'text-rose-600'}`}
                      >
                        {item.points > 0 ? `+${item.points}` : item.points} pts
                      </td>
                      <td className="p-4 text-xs text-zinc-600 font-medium">
                        {item.description || '—'}{' '}
                        {item.orderId && (
                          <span className="text-zinc-400 font-mono">(Đơn #{item.orderId})</span>
                        )}
                      </td>
                      <td className="p-4 text-right text-xs text-zinc-400 font-mono">
                        {new Date(item.createdAt).toLocaleString('vi-VN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Adjust Points */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
              <h2 className="text-lg font-bold text-zinc-900 border-b pb-3">
                Điều Chỉnh Điểm Thưởng Thủ Công
              </h2>

              <div>
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  Chọn Khách Hàng *
                </label>
                <select
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-medium"
                >
                  <option value="">-- Chọn khách hàng --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.id} - {c.fullName || 'Khách hàng'} ({c.email || c.phone || 'Không email'})
                      • {c.availablePoints || 0} điểm [{c.membershipTier || 'bronze'}]
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    Số điểm (+ / -) *
                  </label>
                  <input
                    type="number"
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10 font-bold text-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                    Loại lý do
                  </label>
                  <select
                    value={type}
                    onChange={(e: any) => setType(e.target.value)}
                    className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                  >
                    <option value="bonus">Thưởng sự kiện / Tri ân</option>
                    <option value="adjust">Điều chỉnh sai sót</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-zinc-600 mb-1">
                  Mô tả lý do
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full text-sm border border-zinc-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-black/10"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-zinc-200 rounded-xl text-xs font-medium hover:bg-zinc-50"
                >
                  Hủy
                </button>
                <button
                  onClick={handleSave}
                  className="px-5 py-2 bg-black text-white rounded-xl text-xs font-bold hover:bg-zinc-800"
                >
                  Xác Nhận Cập Nhật
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Audit Log Modal */}
        <AuditLogModal
          isOpen={auditOpen}
          onClose={() => setAuditOpen(false)}
          entityType="loyalty"
          entityId={auditTarget.id}
          title={auditTarget.name}
        />
      </div>
    </AdminLayout>
  );
}
