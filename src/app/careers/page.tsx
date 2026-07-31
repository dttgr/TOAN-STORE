'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Laptop,
  Palette,
  Megaphone,
  ShoppingBag,
  Settings,
  Users,
  Briefcase,
  MapPin,
  ArrowRight,
  Eye,
  Send,
  CheckCircle2,
  FileText,
  Award,
  Upload,
  X,
  Paperclip,
  Loader2,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'react-hot-toast';

interface PublicJob {
  id: number;
  title: string;
  department: string;
  location: string;
  type: string;
  description?: string;
  requirements?: string;
}

export default function CareersPage() {
  const { t } = useLanguage();
  const [activeJobs, setActiveJobs] = useState<PublicJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<PublicJob | null>(null);
  const [applyingJob, setApplyingJob] = useState<PublicJob | null>(null);
  const [appForm, setAppForm] = useState({ fullName: '', email: '', phone: '', coverLetter: '' });
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetch('/api/careers')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          setActiveJobs(data.data);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Kích thước file CV không được vượt quá 10MB!');
        return;
      }
      setCvFile(file);
      toast.success(`Đã chọn file: ${file.name}`);
    }
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appForm.fullName || !appForm.email) {
      toast.error('Vui lòng điền họ tên và email!');
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();
      if (applyingJob?.id) formData.append('jobId', String(applyingJob.id));
      formData.append('fullName', appForm.fullName);
      formData.append('email', appForm.email);
      formData.append('phone', appForm.phone);
      formData.append('coverLetter', appForm.coverLetter);
      if (cvFile) formData.append('cvFile', cvFile);

      const res = await fetch('/api/careers/apply', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        setSubmitted(true);
        toast.success('Gửi hồ sơ ứng tuyển thành công!');
        setTimeout(() => {
          setApplyingJob(null);
          setSubmitted(false);
          setAppForm({ fullName: '', email: '', phone: '', coverLetter: '' });
          setCvFile(null);
        }, 2000);
      } else {
        toast.error(data.message || 'Không thể nộp hồ sơ');
      }
    } catch (err) {
      console.error('Lỗi khi nộp ứng tuyển:', err);
      toast.error('Lỗi kết nối máy chủ');
    } finally {
      setSubmitting(false);
    }
  };

  const departments = [
    {
      name: t.careers?.dept_tech || 'Công Nghệ',
      description: t.careers?.dept_tech_desc || 'Phát triển sản phẩm và công nghệ mới',
      icon: <Laptop className="w-8 h-8 text-black" />,
    },
    {
      name: t.careers?.dept_design || 'Thiết Kế',
      description: t.careers?.dept_design_desc || 'Tạo ra những thiết kế sáng tạo và đột phá',
      icon: <Palette className="w-8 h-8 text-black" />,
    },
    {
      name: t.careers?.dept_mkt || 'Marketing',
      description: t.careers?.dept_mkt_desc || 'Xây dựng thương hiệu và kết nối với khách hàng',
      icon: <Megaphone className="w-8 h-8 text-black" />,
    },
    {
      name: t.careers?.dept_sales || 'Bán Hàng',
      description: t.careers?.dept_sales_desc || 'Phục vụ khách hàng và phát triển kinh doanh',
      icon: <ShoppingBag className="w-8 h-8 text-black" />,
    },
    {
      name: t.careers?.dept_ops || 'Vận Hành',
      description: t.careers?.dept_ops_desc || 'Đảm bảo hoạt động hiệu quả của công ty',
      icon: <Settings className="w-8 h-8 text-black" />,
    },
    {
      name: t.careers?.dept_hr || 'Nhân Sự',
      description: t.careers?.dept_hr_desc || 'Phát triển đội ngũ và văn hóa công ty',
      icon: <Users className="w-8 h-8 text-black" />,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="toan-container py-12">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-4">{t.careers?.title || 'Nghề Nghiệp'}</h1>
          <p className="text-gray-600 mb-8">
            {t.careers?.subtitle ||
              'Tham gia đội ngũ TOAN Store và cùng chúng tôi tạo ra những sản phẩm thể thao hàng đầu'}
          </p>

          {/* Real Open Positions Section */}
          <div className="bg-white rounded-2xl p-8 shadow-sm mb-8 border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-helvetica-medium flex items-center gap-2">
                <Briefcase className="w-6 h-6 text-black" />
                {t.careers?.open_positions || 'Vị Trí Đang Tuyển Dụng'} ({activeJobs.length})
              </h2>
            </div>

            {loading ? (
              <p className="text-gray-500 text-sm py-4">
                {t.careers?.loading || 'Đang tải danh sách vị trí tuyển dụng...'}
              </p>
            ) : activeJobs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeJobs.map((job) => (
                  <div
                    key={job.id}
                    className="p-6 rounded-2xl border border-gray-200 hover:border-black transition-all flex flex-col justify-between group bg-white shadow-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                          {job.department}
                        </span>
                        <span className="text-xs px-3 py-1 bg-zinc-100 rounded-full font-bold text-zinc-700">
                          {job.type}
                        </span>
                      </div>
                      <h3 className="font-bold text-xl text-gray-900 group-hover:text-black transition-colors mb-2">
                        {job.title}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-4">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" />
                        <span>{job.location}</span>
                      </div>
                    </div>
                    <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => setSelectedJob(job)}
                        className="text-xs font-bold text-gray-700 hover:text-black inline-flex items-center gap-1 bg-gray-100 hover:bg-gray-200 px-3.5 py-2 rounded-xl transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" /> {t.careers?.view_detail || 'Xem Chi Tiết'}
                      </button>
                      <button
                        onClick={() => setApplyingJob(job)}
                        className="text-xs font-bold text-white bg-black hover:bg-zinc-800 px-4 py-2 rounded-xl transition-colors inline-flex items-center gap-1"
                      >
                        {t.careers?.apply_now || 'Ứng Tuyển Ngay'}{' '}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600 text-sm">
                {t.careers?.apply_desc ||
                  'Hiện tại chúng tôi không có vị trí nào đang tuyển dụng công khai. Vui lòng gửi CV của bạn đến'}{' '}
                <a href="mailto:careers@toanstore.com" className="text-black font-bold underline">
                  careers@toanstore.com
                </a>
              </p>
            )}
          </div>

          <div className="bg-white rounded-lg p-8 shadow-sm mb-8">
            <h2 className="text-2xl font-helvetica-medium mb-4">
              {t.careers?.why_title || 'Tại Sao Chọn TOAN Store?'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-helvetica-medium mb-2">
                  {t.careers?.env_title || 'Môi Trường Làm Việc Năng Động'}
                </h3>
                <p className="text-gray-600 text-sm">
                  {t.careers?.env_desc ||
                    'Làm việc trong môi trường sáng tạo, nơi ý tưởng của bạn được đánh giá cao'}
                </p>
              </div>
              <div>
                <h3 className="font-helvetica-medium mb-2">
                  {t.careers?.dev_title || 'Phát Triển Nghề Nghiệp'}
                </h3>
                <p className="text-gray-600 text-sm">
                  {t.careers?.dev_desc ||
                    'Cơ hội học hỏi và phát triển kỹ năng với các chương trình đào tạo chuyên nghiệp'}
                </p>
              </div>
              <div>
                <h3 className="font-helvetica-medium mb-2">
                  {t.careers?.benefits_title || 'Phúc Lợi Hấp Dẫn'}
                </h3>
                <p className="text-gray-600 text-sm">
                  {t.careers?.benefits_desc ||
                    'Gói phúc lợi toàn diện bao gồm bảo hiểm, nghỉ phép và các chương trình khuyến khích'}
                </p>
              </div>
              <div>
                <h3 className="font-helvetica-medium mb-2">
                  {t.careers?.culture_title || 'Văn Hóa Đa Dạng'}
                </h3>
                <p className="text-gray-600 text-sm">
                  {t.careers?.culture_desc ||
                    'Làm việc với đội ngũ đa dạng từ nhiều nền văn hóa khác nhau'}
                </p>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-helvetica-medium mb-6">
              {t.careers?.depts_title || 'Các Phòng Ban'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {departments.map((dept, index) => (
                <div
                  key={index}
                  className="bg-white rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="text-4xl mb-4">{dept.icon}</div>
                  <h3 className="text-xl font-helvetica-medium mb-2">{dept.name}</h3>
                  <p className="text-gray-600 text-sm">{dept.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg p-8 shadow-sm">
            <h2 className="text-2xl font-helvetica-medium mb-4">
              {t.careers?.apply_title || 'Nộp Đơn'}
            </h2>
            <p className="text-gray-700 mb-6">
              {t.careers?.apply_desc ||
                'Hiện tại chúng tôi không có vị trí nào đang tuyển dụng. Vui lòng gửi CV của bạn đến'}{' '}
              <a href="mailto:careers@toanstore.com" className="text-black font-bold underline">
                careers@toanstore.com
              </a>{' '}
              {t.careers?.apply_desc_suffix || 'để chúng tôi có thể liên hệ khi có cơ hội phù hợp.'}
            </p>
            <Link
              href="/help/contact"
              className="inline-block px-6 py-3 bg-black text-white font-medium rounded-lg hover:bg-gray-800 transition"
            >
              {t.careers?.contact_us || 'Liên Hệ Với Chúng Tôi'}
            </Link>
          </div>
        </div>
      </div>

      {/* Modal Xem Chi Tiết Công Việc (Job Details Modal chuyên nghiệp) */}
      {selectedJob && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-8 shadow-2xl space-y-6 my-8">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                  {selectedJob.department} • {selectedJob.type}
                </span>
                <h3 className="text-2xl font-bold text-gray-900 mt-1">{selectedJob.title}</h3>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-2 text-gray-400 hover:text-black rounded-lg text-xl"
              >
                ✕
              </button>
            </div>
            <div className="space-y-6 text-sm leading-relaxed text-gray-700 max-h-[60vh] overflow-y-auto pr-2">
              <div>
                <h4 className="font-bold text-black uppercase text-xs tracking-wider mb-2 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-gray-500" />
                  <span>Địa điểm làm việc</span>
                </h4>
                <p className="bg-gray-50 p-3.5 rounded-xl border border-gray-100 font-medium text-gray-800">
                  {selectedJob.location}
                </p>
              </div>
              <div>
                <h4 className="font-bold text-black uppercase text-xs tracking-wider mb-2 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>Mô tả công việc (JD)</span>
                </h4>
                <div className="whitespace-pre-line bg-gray-50 p-4 rounded-xl border border-gray-100 leading-relaxed text-gray-700">
                  {selectedJob.description ||
                    '• Tham gia phát triển sản phẩm và cải tiến trải nghiệm khách hàng.\n• Phối hợp chặt chẽ với các phòng ban liên quan.\n• Đảm bảo tiến độ và chất lượng công việc được giao.'}
                </div>
              </div>
              <div>
                <h4 className="font-bold text-black uppercase text-xs tracking-wider mb-2 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>
                    {t.careers?.modal_requirements_title || 'Yêu cầu ứng viên & Quyền lợi'}
                  </span>
                </h4>
                <div className="whitespace-pre-line bg-gray-50 p-4 rounded-xl border border-gray-100 leading-relaxed text-gray-700">
                  {selectedJob.requirements ||
                    '• Có kinh nghiệm làm việc ở vị trí tương đương từ 1-3 năm.\n• Kỹ năng làm việc nhóm tốt, tư duy phản biện và sáng tạo.\n• Được hưởng đầy đủ bảo hiểm, lương tháng 13 và các chế độ ưu đãi sản phẩm Nike.'}
                </div>
              </div>
            </div>
            <div className="pt-4 flex justify-between items-center border-t">
              <button
                onClick={() => setSelectedJob(null)}
                className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium hover:bg-gray-50"
              >
                {t.careers?.modal_close || 'Đóng'}
              </button>
              <button
                onClick={() => {
                  const job = selectedJob;
                  setSelectedJob(null);
                  setApplyingJob(job);
                }}
                className="px-6 py-2.5 rounded-xl bg-black text-white text-sm font-bold hover:bg-zinc-800 inline-flex items-center gap-2"
              >
                {t.careers?.modal_apply_btn || 'Ứng Tuyển Vị Trí Này'}{' '}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ứng Tuyển Nhanh (Apply Modal có Upload CV chuyên nghiệp) */}
      {applyingJob && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-6 my-8">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  {t.careers?.modal_title || 'Nộp Hồ Sơ Ứng Tuyển'}
                </h3>
                <p className="text-xs text-gray-500 truncate max-w-xs">{applyingJob.title}</p>
              </div>
              <button
                onClick={() => {
                  setApplyingJob(null);
                  setCvFile(null);
                }}
                className="p-1 text-gray-400 hover:text-black rounded-lg"
              >
                ✕
              </button>
            </div>

            {submitted ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto" />
                <h4 className="text-lg font-bold text-gray-900">
                  {t.careers?.modal_success_title || 'Gửi Hồ Sơ Thành Công!'}
                </h4>
                <p className="text-xs text-gray-500">
                  {t.careers?.modal_success_desc ||
                    'Cảm ơn bạn đã quan tâm. Bộ phận HR TOAN Store sẽ liên hệ với bạn trong thời gian sớm nhất.'}
                </p>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                    {t.careers?.modal_fullname || 'Họ và Tên *'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={t.careers?.modal_fullname_placeholder || 'Ví dụ: Nguyễn Văn A'}
                    value={appForm.fullName}
                    onChange={(e) => setAppForm({ ...appForm, fullName: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-black"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                      {t.careers?.modal_email || 'Email Liên Hệ *'}
                    </label>
                    <input
                      type="email"
                      required
                      placeholder={t.careers?.modal_email_placeholder || 'example@gmail.com'}
                      value={appForm.email}
                      onChange={(e) => setAppForm({ ...appForm, email: e.target.value })}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                      {t.careers?.modal_phone || 'Số Điện Thoại'}
                    </label>
                    <input
                      type="tel"
                      placeholder={t.careers?.modal_phone_placeholder || '0901234567'}
                      value={appForm.phone}
                      onChange={(e) => setAppForm({ ...appForm, phone: e.target.value })}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-black"
                    />
                  </div>
                </div>

                {/* Upload File CV Section */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                    {t.careers?.modal_cv || 'Hồ Sơ CV Đính Kèm (PDF, DOC, DOCX - Tối đa 10MB)'}
                  </label>
                  {cvFile ? (
                    <div className="flex items-center justify-between p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl">
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <Paperclip className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                        <div className="truncate text-xs">
                          <p className="font-bold text-emerald-900 truncate">{cvFile.name}</p>
                          <p className="text-emerald-700 font-medium mt-0.5">
                            {(cvFile.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCvFile(null)}
                        className="p-1 text-emerald-700 hover:text-red-600 rounded-lg transition-colors"
                        title="Xóa file CV"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-300 hover:border-black rounded-xl bg-gray-50 hover:bg-gray-100 transition-all cursor-pointer group">
                      <Upload className="w-8 h-8 text-gray-400 group-hover:text-black transition-colors mb-2" />
                      <p className="text-xs font-bold text-gray-700 group-hover:text-black">
                        {t.careers?.modal_cv_upload || 'Nhấp vào đây để tải lên CV của bạn'}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-1">
                        {t.careers?.modal_cv_hint || 'Hỗ trợ định dạng .pdf, .doc, .docx'}
                      </p>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                    {t.careers?.modal_cover_letter || 'Lời Giới Thiệu / Ghi Chú'}
                  </label>
                  <textarea
                    rows={3}
                    placeholder={
                      t.careers?.modal_cover_letter_placeholder ||
                      'Giới thiệu ngắn về bản thân hoặc gửi đường dẫn LinkedIn/Portfolio...'
                    }
                    value={appForm.coverLetter}
                    onChange={(e) => setAppForm({ ...appForm, coverLetter: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-black"
                  />
                </div>

                <div className="pt-4 flex justify-end gap-3 border-t">
                  <button
                    type="button"
                    onClick={() => {
                      setApplyingJob(null);
                      setCvFile(null);
                    }}
                    className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium hover:bg-gray-50"
                  >
                    {t.careers?.modal_cancel || 'Hủy'}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-xl bg-black text-white text-sm font-bold hover:bg-zinc-800 disabled:opacity-50 inline-flex items-center gap-2"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    {submitting
                      ? t.careers?.modal_submitting || 'Đang gửi...'
                      : t.careers?.modal_submit || 'Gửi Hồ Sơ'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
