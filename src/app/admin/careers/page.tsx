'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import AuditLogModal from '@/components/admin/AuditLogModal';
import {
  Briefcase,
  Plus,
  Search,
  Building2,
  MapPin,
  CheckCircle2,
  XCircle,
  Trash2,
  Users,
  FileText,
  Loader2,
  Eye,
  Edit3,
  Award,
  Download,
  Mail,
  Phone,
  Paperclip,
  Cloud,
  History,
  MessageSquare,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface JobPosition {
  id: number;
  title: string;
  department: string;
  location: string;
  type: 'Full-time' | 'Part-time' | 'Remote' | 'Hybrid';
  status: 'active' | 'closed';
  description?: string;
  requirements?: string;
  applicantsCount: number;
  createdAt: string;
}

interface JobApplication {
  id: number;
  jobId: number | null;
  fullName: string;
  email: string;
  phone: string;
  resumeUrl: string;
  coverLetter: string;
  status: 'pending' | 'reviewed' | 'interviewed' | 'accepted' | 'rejected';
  createdAt: string;
}

export default function AdminCareersPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [jobs, setJobs] = useState<JobPosition[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({ activeCount: 0, totalApplicants: 0, departmentsCount: 0 });
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingJob, setEditingJob] = useState<JobPosition | null>(null);
  const [viewingJob, setViewingJob] = useState<JobPosition | null>(null);
  const [viewingApplicantsJob, setViewingApplicantsJob] = useState<JobPosition | null>(null);
  const [applicants, setApplicants] = useState<JobApplication[]>([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Audit Log State
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<{ id: number; name: string }>({ id: 0, name: '' });
  const [formData, setFormData] = useState({
    title: '',
    department: 'Công Nghệ',
    location: 'TP. Hồ Chí Minh',
    type: 'Full-time' as 'Full-time' | 'Part-time' | 'Remote' | 'Hybrid',
    description: '',
    requirements: '',
  });

  const fetchCareers = async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      const res = await fetch(`/api/admin/careers?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && data.data) {
        setJobs(data.data.jobs || []);
        setStats(data.data.stats || { activeCount: 0, totalApplicants: 0, departmentsCount: 0 });
      }
    } catch (err) {
      console.error('Lỗi tải danh sách tuyển dụng:', err);
      toast.error('Không thể tải danh sách tuyển dụng');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCareers();
  }, []);

  const handleFetchApplicants = async (job: JobPosition) => {
    try {
      setViewingApplicantsJob(job);
      setLoadingApplicants(true);
      const res = await fetch(`/api/admin/careers/applicants?jobId=${job.id}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setApplicants(data.data);
      } else {
        setApplicants([]);
      }
    } catch (err) {
      console.error('Lỗi tải ứng viên:', err);
      toast.error('Không thể tải danh sách ứng viên');
    } finally {
      setLoadingApplicants(false);
    }
  };

  const handleUpdateAppStatus = async (appId: number, nextStatus: string) => {
    try {
      const res = await fetch('/api/admin/careers/applicants', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: appId, status: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Đã cập nhật trạng thái hồ sơ!');
        if (viewingApplicantsJob) handleFetchApplicants(viewingApplicantsJob);
      } else {
        toast.error(data.message || 'Lỗi khi cập nhật');
      }
    } catch (err) {
      toast.error('Lỗi kết nối máy chủ');
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'closed' : 'active';
    try {
      const res = await fetch('/api/admin/careers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Đã cập nhật trạng thái tuyển dụng!');
        fetchCareers();
      } else {
        toast.error(data.message || 'Lỗi khi cập nhật');
      }
    } catch (err) {
      toast.error('Lỗi kết nối máy chủ');
    }
  };

  const handleDelete = async (id: number) => {
    if (
      !confirm(
        'Bạn có chắc chắn muốn xóa vị trí tuyển dụng này? Toàn bộ hồ sơ ứng tuyển liên quan sẽ tự động dọn dẹp.'
      )
    )
      return;
    try {
      const res = await fetch(`/api/admin/careers?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        toast.success('Đã xóa vị trí tuyển dụng.');
        fetchCareers();
      } else {
        toast.error(data.message || 'Lỗi khi xóa');
      }
    } catch (err) {
      toast.error('Lỗi kết nối máy chủ');
    }
  };

  const handleOpenEdit = (job: JobPosition) => {
    setEditingJob(job);
    setFormData({
      title: job.title,
      department: job.department,
      location: job.location,
      type: job.type,
      description: job.description || '',
      requirements: job.requirements || '',
    });
    setShowModal(true);
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('Vui lòng nhập tên vị trí tuyển dụng!');
      return;
    }

    try {
      setSubmitting(true);
      const isEdit = !!editingJob;
      const method = isEdit ? 'PUT' : 'POST';
      const payload = isEdit ? { id: editingJob.id, ...formData } : formData;

      const res = await fetch('/api/admin/careers', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(
          isEdit
            ? 'Cập nhật vị trí công việc thành công!'
            : 'Đăng vị trí tuyển dụng mới thành công!'
        );
        setShowModal(false);
        setEditingJob(null);
        setFormData({
          title: '',
          department: 'Công Nghệ',
          location: 'TP. Hồ Chí Minh',
          type: 'Full-time',
          description: '',
          requirements: '',
        });
        fetchCareers();
      } else {
        toast.error(data.message || 'Không thể lưu thông tin');
      }
    } catch (err) {
      toast.error('Lỗi kết nối máy chủ');
    } finally {
      setSubmitting(false);
    }
  };

  const getCvLink = (url: string) => {
    if (!url) return '#';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    if (url.startsWith('/api/uploads/')) return url;
    if (url.startsWith('careers/')) return `/api/uploads/${url}`;
    return `/api/uploads/careers/${url}`;
  };

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      job.title.toLowerCase().includes(search.toLowerCase()) ||
      job.location.toLowerCase().includes(search.toLowerCase());
    const matchesDept = selectedDept === 'all' || job.department === selectedDept;
    return matchesSearch && matchesDept;
  });

  return (
    <AdminLayout>
      <div className="p-6 max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-black text-white rounded-xl">
                <Briefcase className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {isEn ? 'Careers Management' : 'Quản Lý Tuyển Dụng'}
                </h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  {isEn
                    ? 'Post real vacancies, manage job details, and review candidate CV files (Cloudinary/Server) in MySQL'
                    : 'Đăng tin tuyển dụng thực tế, quản lý chi tiết công việc, xem file CV đính kèm (Cloudinary/Server) trong MySQL'}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchCareers}
              disabled={refreshing}
              className="px-4 py-3 bg-white text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all font-semibold text-sm flex items-center gap-2 shadow-sm disabled:opacity-50"
              title={isEn ? 'Refresh Data' : 'Làm mới dữ liệu'}
            >
              <RefreshCw className={`w-5 h-5 text-zinc-500 ${refreshing ? 'animate-spin' : ''}`} />
              {isEn ? 'Refresh' : 'Làm mới'}
            </button>
            <Link
              href="/admin/audit-logs"
              className="flex items-center justify-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-4 py-3 rounded-xl font-medium transition-colors"
              title={isEn ? 'View Admin action audit logs' : 'Xem nhật ký thao tác Admin'}
            >
              <History className="w-5 h-5" /> {isEn ? 'Audit Logs' : 'Nhật Ký Action'}
            </Link>
            <button
              onClick={() => {
                setEditingJob(null);
                setFormData({
                  title: '',
                  department: 'Công Nghệ',
                  location: 'TP. Hồ Chí Minh',
                  type: 'Full-time',
                  description: '',
                  requirements: '',
                });
                setShowModal(true);
              }}
              className="flex items-center justify-center gap-2 bg-black hover:bg-zinc-800 text-white px-5 py-3 rounded-xl font-medium transition-colors shadow-sm"
            >
              <Plus className="w-5 h-5" /> {isEn ? 'Post New Position' : 'Đăng Vị Trí Mới'}
            </button>
          </div>
        </div>

        {/* Real Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">
                Đang Tuyển Dụng
              </p>
              <h3 className="text-2xl font-bold text-gray-900 mt-1">{stats.activeCount} vị trí</h3>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">
                Tổng Hồ Sơ Ứng Tuyển
              </p>
              <h3 className="text-2xl font-bold text-gray-900 mt-1">{stats.totalApplicants} CV</h3>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">
                Tổng Phòng Ban
              </p>
              <h3 className="text-2xl font-bold text-gray-900 mt-1">
                {stats.departmentsCount} phòng ban
              </h3>
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative flex-1 w-full">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm kiếm vị trí tuyển dụng, địa điểm..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-black transition-colors"
            />
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:border-black cursor-pointer"
            >
              <option value="all">Tất cả phòng ban</option>
              <option value="Công Nghệ">Công Nghệ</option>
              <option value="Marketing">Marketing</option>
              <option value="Thiết Kế">Thiết Kế</option>
              <option value="Bán Hàng">Bán Hàng</option>
              <option value="Vận Hành">Vận Hành</option>
              <option value="Nhân Sự">Nhân Sự</option>
            </select>
          </div>
        </div>

        {/* Real Job Positions Table */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-gray-400">
              <Loader2 className="w-8 h-8 animate-spin mb-2" />
              <p className="text-sm">Đang tải dữ liệu tuyển dụng thực tế...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-xs font-bold uppercase tracking-wider text-gray-500">
                    <th className="py-4 px-6">Vị Trí Tuyển Dụng</th>
                    <th className="py-4 px-6">Phòng Ban</th>
                    <th className="py-4 px-6">Địa Điểm / Hình Thức</th>
                    <th className="py-4 px-6">Ứng Viên (Danh sách CV)</th>
                    <th className="py-4 px-6">Trạng Thái</th>
                    <th className="py-4 px-6 text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredJobs.length > 0 ? (
                    filteredJobs.map((job) => (
                      <tr key={job.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-4 px-6">
                          <div className="font-bold text-gray-900">{job.title}</div>
                          <div className="text-xs text-gray-400 mt-0.5">
                            Đăng ngày: {job.createdAt}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-gray-100 text-gray-700 rounded-lg text-xs font-medium">
                            <Building2 className="w-3.5 h-3.5 text-gray-500" />
                            {job.department}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-1.5 text-gray-600">
                            <MapPin className="w-3.5 h-3.5 text-gray-400" />
                            <span>{job.location}</span>
                          </div>
                          <div className="text-xs text-gray-400 mt-0.5 font-medium">{job.type}</div>
                        </td>
                        <td className="py-4 px-6">
                          <button
                            onClick={() => handleFetchApplicants(job)}
                            className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold transition-colors border border-blue-200"
                            title="Bấm để xem danh sách ứng viên và file CV"
                          >
                            <FileText className="w-4 h-4 text-blue-600" />
                            <span>{job.applicantsCount} hồ sơ ứng tuyển</span>
                          </button>
                        </td>
                        <td className="py-4 px-6">
                          <button
                            onClick={() => handleToggleStatus(job.id, job.status)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                              job.status === 'active'
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {job.status === 'active' ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Đang tuyển
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3.5 h-3.5" /> Tạm dừng
                              </>
                            )}
                          </button>
                        </td>
                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          {/* Standard 2-Tier Admin Actions Buttons */}
                          <div className="flex flex-col items-end gap-1.5">
                            {/* Row 1: View Details, Audit Log */}
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setViewingJob(job)}
                                className="p-2 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl hover:bg-sky-100 hover:text-sky-700 transition-all shadow-xs"
                                title="Xem chi tiết công việc"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  setAuditTarget({ id: job.id, name: job.title });
                                  setAuditOpen(true);
                                }}
                                className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-100 hover:text-indigo-700 transition-all shadow-xs"
                                title="Xem nhật ký thao tác vị trí này"
                              >
                                <History className="w-4 h-4" />
                              </button>
                            </div>

                            {/* Row 2: Edit, Delete */}
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenEdit(job)}
                                className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 hover:text-blue-700 transition-all shadow-xs"
                                title="Chỉnh sửa vị trí"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(job.id)}
                                className="p-2 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl hover:bg-rose-100 hover:text-rose-700 transition-all shadow-xs"
                                title="Xóa vị trí"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-500">
                        Chưa có vị trí tuyển dụng nào trong cơ sở dữ liệu. Hãy bấm "Đăng Vị Trí Mới"
                        để tạo ngay!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Xem Danh Sách Ứng Viên & File CV (Applicants Management Modal) */}
        {viewingApplicantsJob && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-6 my-8">
              <div className="flex items-center justify-between border-b pb-4">
                <div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                    Danh Sách Ứng Viên • {viewingApplicantsJob.department}
                  </span>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    {viewingApplicantsJob.title}
                  </h3>
                </div>
                <button
                  onClick={() => setViewingApplicantsJob(null)}
                  className="p-1 text-gray-400 hover:text-black rounded-lg text-xl"
                >
                  ✕
                </button>
              </div>

              {loadingApplicants ? (
                <div className="py-12 flex flex-col items-center justify-center text-gray-400">
                  <Loader2 className="w-8 h-8 animate-spin mb-2" />
                  <p className="text-sm">Đang tải danh sách hồ sơ ứng viên...</p>
                </div>
              ) : applicants.length > 0 ? (
                <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-2">
                  {applicants.map((app) => (
                    <div
                      key={app.id}
                      className="p-5 rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-white transition-all space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-black text-white rounded-full flex items-center justify-center font-bold text-base uppercase">
                            {app.fullName.charAt(0)}
                          </div>
                          <div>
                            <h4 className="font-bold text-gray-900 text-base">{app.fullName}</h4>
                            <div className="flex items-center gap-4 text-xs text-gray-500 mt-0.5">
                              <span className="flex items-center gap-1">
                                <Mail className="w-3.5 h-3.5" /> {app.email}
                              </span>
                              {app.phone && (
                                <span className="flex items-center gap-1">
                                  <Phone className="w-3.5 h-3.5" /> {app.phone}
                                </span>
                              )}
                              <span>Nộp ngày: {app.createdAt}</span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <select
                            value={app.status}
                            onChange={(e) => handleUpdateAppStatus(app.id, e.target.value)}
                            className="text-xs font-bold px-3 py-1.5 rounded-xl border border-gray-200 bg-white focus:outline-none cursor-pointer shadow-xs"
                          >
                            <option value="pending">{isEn ? 'Pending' : 'Chờ duyệt'}</option>
                            <option value="reviewed">{isEn ? 'Reviewed' : 'Đã xem'}</option>
                            <option value="interviewed">
                              {isEn ? 'Interviewed' : 'Phỏng vấn'}
                            </option>
                            <option value="accepted">{isEn ? 'Accepted' : 'Nhận việc'}</option>
                            <option value="rejected">{isEn ? 'Rejected' : 'Từ chối'}</option>
                          </select>
                        </div>
                      </div>

                      {/* File CV & Cover Letter */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="bg-white p-3.5 rounded-xl border border-gray-200 flex items-center justify-between">
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            {app.resumeUrl?.startsWith('http') ? (
                              <Cloud className="w-4 h-4 text-blue-500 flex-shrink-0" />
                            ) : (
                              <Paperclip className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            )}
                            <div className="truncate">
                              <p className="font-bold text-gray-900 truncate">
                                {app.resumeUrl?.startsWith('http')
                                  ? 'Tệp CV trên Cloudinary CDN'
                                  : app.resumeUrl || 'Hồ sơ trực tuyến'}
                              </p>
                              <p className="text-gray-400 text-[10px]">
                                {app.resumeUrl?.startsWith('http')
                                  ? 'Lưu trữ đám mây toàn cầu'
                                  : 'Tệp CV đính kèm'}
                              </p>
                            </div>
                          </div>
                          {app.resumeUrl ? (
                            <a
                              href={getCvLink(app.resumeUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-1.5 bg-black hover:bg-zinc-800 text-white font-bold rounded-lg transition-colors inline-flex items-center gap-1 text-[11px]"
                            >
                              <Download className="w-3.5 h-3.5" /> Tải/Xem CV
                            </a>
                          ) : (
                            <span className="text-gray-400 italic">Không có file</span>
                          )}
                        </div>
                        <div className="bg-white p-3.5 rounded-xl border border-gray-200">
                          <p className="font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-zinc-500" /> Ghi chú / Cover
                            Letter:
                          </p>
                          <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                            {app.coverLetter || 'Ứng viên không để lại ghi chú thêm.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-gray-500">
                  Chưa có ứng viên nào nộp hồ sơ cho vị trí công việc này.
                </div>
              )}

              <div className="pt-4 flex justify-end border-t">
                <button
                  onClick={() => setViewingApplicantsJob(null)}
                  className="px-6 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-zinc-800"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Thêm Mới / Chỉnh Sửa Vị Trí */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 my-8">
              <div className="flex items-center justify-between border-b pb-4">
                <h3 className="text-xl font-bold text-gray-900">
                  {editingJob ? 'Chỉnh Sửa Vị Trí Tuyển Dụng' : 'Thêm Vị Trí Tuyển Dụng Mới'}
                </h3>
                <button
                  onClick={() => {
                    setShowModal(false);
                    setEditingJob(null);
                  }}
                  className="p-1 text-gray-400 hover:text-black rounded-lg text-xl"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleSaveJob} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                    Tên vị trí công việc *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Senior React Native Developer"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-black"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Phòng Ban
                    </label>
                    <select
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-black cursor-pointer"
                    >
                      <option value="Công Nghệ">Công Nghệ</option>
                      <option value="Marketing">Marketing</option>
                      <option value="Thiết Kế">Thiết Kế</option>
                      <option value="Bán Hàng">Bán Hàng</option>
                      <option value="Vận Hành">Vận Hành</option>
                      <option value="Nhân Sự">Nhân Sự</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Hình Thức
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-black cursor-pointer"
                    >
                      <option value="Full-time">Full-time</option>
                      <option value="Part-time">Part-time</option>
                      <option value="Remote">Remote</option>
                      <option value="Hybrid">Hybrid</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                    Địa Điểm Làm Việc
                  </label>
                  <input
                    type="text"
                    placeholder="Ví dụ: TP. Hồ Chí Minh / Hà Nội"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                    Mô Tả Công Việc (Job Description - JD)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Nhập chi tiết mô tả công việc, trách nhiệm chính..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                    Yêu Cầu Ứng Viên & Quyền Lợi (Requirements & Benefits)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Nhập yêu cầu kinh nghiệm, kỹ năng cần thiết và chế độ phúc lợi..."
                    value={formData.requirements}
                    onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-black"
                  />
                </div>
                <div className="pt-4 flex justify-end gap-3 border-t">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingJob(null);
                    }}
                    className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium hover:bg-gray-50"
                  >
                    Hủy Bỏ
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50 inline-flex items-center gap-2"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {editingJob ? 'Lưu Thay Đổi' : 'Đăng Tuyển Dụng'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Xem Chi Tiết Công Việc (Admin View với Icon Chuyên Nghiệp) */}
        {viewingJob && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 my-8">
              <div className="flex items-center justify-between border-b pb-4">
                <div>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                    {viewingJob.department} • {viewingJob.type}
                  </span>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">{viewingJob.title}</h3>
                </div>
                <button
                  onClick={() => setViewingJob(null)}
                  className="p-2 text-gray-400 hover:text-black rounded-lg text-xl"
                >
                  ✕
                </button>
              </div>
              <div className="space-y-5 text-sm leading-relaxed text-gray-700 max-h-[60vh] overflow-y-auto pr-2">
                <div>
                  <h4 className="font-bold text-black uppercase text-xs tracking-wider mb-2 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-gray-500" />
                    <span>Địa điểm làm việc</span>
                  </h4>
                  <p className="bg-gray-50 p-3.5 rounded-xl border border-gray-100 font-medium text-gray-800">
                    {viewingJob.location}
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-black uppercase text-xs tracking-wider mb-2 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>Mô tả công việc (JD)</span>
                  </h4>
                  <p className="whitespace-pre-line bg-gray-50 p-4 rounded-xl border border-gray-100 text-gray-700 leading-relaxed">
                    {viewingJob.description || 'Chưa có thông tin mô tả chi tiết.'}
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-black uppercase text-xs tracking-wider mb-2 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-500" />
                    <span>Yêu cầu & Quyền lợi</span>
                  </h4>
                  <p className="whitespace-pre-line bg-gray-50 p-4 rounded-xl border border-gray-100 text-gray-700 leading-relaxed">
                    {viewingJob.requirements || 'Chưa có thông tin yêu cầu chi tiết.'}
                  </p>
                </div>
              </div>
              <div className="pt-4 flex justify-between items-center border-t">
                <button
                  onClick={() => {
                    const job = viewingJob;
                    setViewingJob(null);
                    handleOpenEdit(job);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-bold hover:bg-gray-50 inline-flex items-center gap-2"
                >
                  <Edit3 className="w-4 h-4" /> Chỉnh Sửa Vị Trí Này
                </button>
                <button
                  onClick={() => setViewingJob(null)}
                  className="px-6 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-zinc-800"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Audit Log Modal */}
        <AuditLogModal
          isOpen={auditOpen}
          onClose={() => setAuditOpen(false)}
          entityType="job_positions"
          entityId={auditTarget.id}
          title={auditTarget.name}
        />
      </div>
    </AdminLayout>
  );
}
