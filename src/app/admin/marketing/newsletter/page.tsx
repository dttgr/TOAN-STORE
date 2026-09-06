'use client';

import { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  Send,
  Users,
  Mail,
  RefreshCw,
  Info,
  Calendar,
  Layout,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Eye,
  Smartphone,
  Monitor,
  Zap,
  Sparkles,
  History,
  Trash2,
} from 'lucide-react';
import { formatDate } from '@/lib/utils/date-utils';
import { toast } from 'react-hot-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface Campaign {
  id: number;
  title: string;
  subject: string;
  recipientCount: number;
  sentAt: string;
}

export default function NewsletterMarketingPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [total, setTotal] = useState(0);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [sampleName, setSampleName] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');

  // AI Generation States
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiCampaignType, setAiCampaignType] = useState('promotion');
  const [aiTone, setAiTone] = useState('năng động');
  const [aiDiscountInfo, setAiDiscountInfo] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    title: 'Khám phá bộ sưu tập mới nhất!',
    subject: 'TOAN Store: Ưu đãi đặc biệt riêng cho {name}!',
    message:
      'Xin chào {name},\n\nChúng tôi vừa cập nhật bộ sưu tập sản phẩm mới với nhiều mẫu mã đa dạng và thời thượng. Hãy ghé thăm website để xem thêm nhé!',
  });

  useEffect(() => {
    fetchSubs();
  }, []);

  const fetchSubs = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/newsletter?limit=1');
      const data = await response.json();
      if (data.success) {
        setTotal(data.data?.pagination?.total || data.data?.total || 0);
        setCampaigns(data.data?.campaigns || []);
        // Lấy tên của người đầu tiên để làm mẫu preview
        if (data.data?.data && data.data.data.length > 0) {
          setSampleName(data.data.data[0].name);
        }
      }
    } catch (error) {
      console.error('Error fetching subscribers:', error);
      toast.error('Lỗi khi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCampaign = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa chiến dịch này khỏi lịch sử không?')) return;
    try {
      const res = await fetch(`/api/admin/newsletter?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        toast.success('Đã xóa chiến dịch');
        setCampaigns((prev) => prev.filter((c) => c.id !== id));
      } else {
        toast.error(data.message || 'Lỗi khi xóa chiến dịch');
      }
    } catch (err) {
      toast.error('Lỗi kết nối server');
    }
  };

  const handleGenerateAiContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim()) {
      toast.error('Vui lòng nhập chủ đề bản tin');
      return;
    }

    try {
      setAiGenerating(true);
      const response = await fetch('/api/admin/ai/generate-newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: aiTopic,
          campaignType: aiCampaignType,
          tone: aiTone,
          discountInfo: aiDiscountInfo || null,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setFormData({
          subject: data.data.subject,
          title: data.data.title,
          message: data.data.message,
        });
        toast.success('Đã sinh nội dung bản tin bằng AI thành công!');
        setIsAiModalOpen(false);
        // Reset AI Form
        setAiTopic('');
        setAiDiscountInfo('');
      } else {
        toast.error(data.message || 'Lỗi khi tạo nội dung bằng AI');
      }
    } catch (error) {
      console.error('AI generation error:', error);
      toast.error('Lỗi kết nối với máy chủ AI');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm(`Bạn có chắc muốn gửi email này tới ${total} người đăng ký?`)) return;

    try {
      setSending(true);
      const response = await fetch('/api/admin/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(`Đã xếp hàng gửi tới ${data.data?.recipients || 0} người nhận thành công!`);
        fetchSubs(); // Refresh campaigns
      } else {
        toast.error(data.message || 'Lỗi khi gửi email');
      }
    } catch (error) {
      console.error('Error sending broadcast:', error);
      toast.error('Có lỗi xảy ra');
    } finally {
      setSending(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-[1600px] mx-auto">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-zinc-900 tracking-tight flex items-center gap-3">
              <div className="p-2 bg-black rounded-lg text-white">
                <Mail className="w-6 h-6" />
              </div>
              Newsletter Campaign
            </h1>
            <p className="text-zinc-500 text-sm mt-1 font-medium">
              {isEn
                ? 'Build and send email marketing campaigns'
                : 'Xây dựng và gửi chiến dịch marketing qua email'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-white px-4 py-2.5 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <div>
                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                  Target Audience
                </div>
                <div className="text-sm font-bold text-zinc-900">
                  {total.toLocaleString()} {isEn ? 'Active Subscribers' : 'Người đăng ký hoạt động'}
                </div>
              </div>
            </div>
            <button
              onClick={fetchSubs}
              className="p-2.5 bg-white border border-gray-100 rounded-xl text-gray-400 hover:text-black hover:shadow-md transition-all"
            >
              <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Column: Editor */}
          <div className="xl:col-span-12 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-zinc-200 overflow-hidden">
              <div className="flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-zinc-100">
                {/* Form Section */}
                <div className="lg:w-1/2 p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                      <Layout className="w-5 h-5 text-zinc-500" />{' '}
                      {isEn ? 'Content Configuration' : 'Cấu hình Nội dung'}
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAiModalOpen(true)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-black hover:bg-zinc-800 text-white rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {isEn ? 'Write with AI' : 'Viết bằng AI'}
                      </button>
                      <span className="px-2 py-1 bg-zinc-100 text-zinc-700 text-[10px] font-bold uppercase rounded">
                        Editor
                      </span>
                    </div>
                  </div>

                  <form id="newsletter-form" onSubmit={handleSendBroadcast} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-zinc-700 ml-1">
                        Tiêu đề email (Subject)
                      </label>
                      <div className="relative group">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          required
                          value={formData.subject}
                          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                          placeholder="Tiêu đề hiển thị trong hộp thư khách"
                          className="w-full pl-10 pr-4 py-2 bg-white border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-zinc-700 ml-1">
                        Tiêu đề lớn (H1 Content)
                      </label>
                      <div className="relative">
                        <Zap className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          required
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                          placeholder="Tiêu đề chính giữa email"
                          className="w-full pl-10 pr-4 py-2 bg-white border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-zinc-700 ml-1">
                        Nội dung tin nhắn
                      </label>
                      <textarea
                        required
                        rows={8}
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder="Viết nội dung email..."
                        className="w-full px-4 py-2 bg-white border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all resize-none leading-relaxed"
                      />
                      <div className="mt-1 flex items-center gap-2 text-[10px] text-zinc-500 font-medium">
                        <Info size={12} className="text-zinc-500" />
                        Mẹo: Sử dụng{' '}
                        <code className="bg-gray-100 px-1 rounded text-zinc-600 font-bold">
                          {'{name}'}
                        </code>{' '}
                        để chèn tên người nhận (nếu có).
                      </div>
                    </div>

                    <div className="p-4 bg-zinc-50 rounded-lg border border-zinc-200">
                      <div className="flex gap-3">
                        <AlertTriangle className="w-5 h-5 text-zinc-500 flex-shrink-0" />
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-zinc-900">Lưu ý quan trọng</div>
                          <p className="text-xs text-zinc-800 opacity-80 leading-relaxed">
                            Email sẽ được gửi tới <strong>{total} người đăng ký</strong>. Hãy kiểm
                            tra kỹ nội dung trước khi nhấn nút.
                          </p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={sending || total === 0}
                      className="w-full bg-black text-white py-3 rounded-lg flex items-center justify-center gap-2 hover:bg-gray-800 active:scale-[0.99] transition-all font-bold disabled:bg-gray-300 disabled:cursor-not-allowed"
                    >
                      {sending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      {sending ? 'Đang xử lý...' : 'Gửi Chiến dịch Ngay'}
                    </button>
                  </form>
                </div>

                {/* Preview Section */}
                <div className="lg:w-1/2 p-8 bg-gray-50 flex flex-col items-center">
                  <div className="w-full flex items-center justify-between mb-8">
                    <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                      <Eye className="w-5 h-5 text-gray-400" /> Live Preview
                    </h2>
                    <div className="flex bg-white p-1 rounded-xl shadow-sm border border-gray-100">
                      <button
                        onClick={() => setPreviewMode('desktop')}
                        className={`p-2 rounded-lg transition-all ${previewMode === 'desktop' ? 'bg-black text-white' : 'text-gray-400 hover:text-black'}`}
                      >
                        <Monitor size={16} />
                      </button>
                      <button
                        onClick={() => setPreviewMode('mobile')}
                        className={`p-2 rounded-lg transition-all ${previewMode === 'mobile' ? 'bg-black text-white' : 'text-gray-400 hover:text-black'}`}
                      >
                        <Smartphone size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Email Shell */}
                  <div
                    className={`transition-all duration-500 bg-white shadow-2xl overflow-hidden border border-gray-100 flex flex-col ${
                      previewMode === 'desktop'
                        ? 'w-full max-w-[500px] h-[650px] rounded-3xl'
                        : 'w-[320px] h-[550px] rounded-[40px] border-[8px] border-gray-900 shadow-black/10'
                    }`}
                  >
                    {/* Email Content Container */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                      <div className="p-8 space-y-8">
                        <div className="flex justify-center">
                          <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center text-white font-black text-xl italic mt-4">
                            N
                          </div>
                        </div>

                        <h1 className="text-2xl font-black text-center text-zinc-900 leading-tight">
                          {formData.title || 'Your Title Here'}
                        </h1>

                        <div className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
                          {(formData.message || 'Your content will appear here...').replace(
                            /{name}/g,
                            sampleName || 'Khách hàng'
                          )}
                        </div>

                        <div className="pt-8">
                          <button className="w-full py-4 bg-black text-white text-xs font-black uppercase tracking-widest rounded-lg">
                            SHOP COLLECTION
                          </button>
                        </div>

                        <div className="pt-12 pb-8 border-t border-gray-100 text-center space-y-4">
                          <div className="text-[10px] text-gray-400 leading-loose">
                            © 2024 Toan Store Marketplace. All rights reserved.
                            <br />
                            You are receiving this because you subscribed via our site.
                          </div>
                          <div className="flex justify-center gap-4 text-[10px] font-bold text-gray-400">
                            <a
                              href="/unsubscribe"
                              target="_blank"
                              className="underline hover:text-zinc-600"
                            >
                              Unsubscribe
                            </a>
                            <a
                              href="/privacy-policy"
                              target="_blank"
                              className="underline hover:text-zinc-600"
                            >
                              Privacy Policy
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats & Info cards below */}
          <div className="xl:col-span-4 lg:col-span-6">
            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-xl shadow-gray-200/50 h-full">
              <h3 className="font-bold text-zinc-900 mb-6 flex items-center gap-2">
                <Info className="w-5 h-5 text-zinc-500" /> Best Practices
              </h3>
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-xl bg-zinc-50 flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-5 h-5 text-zinc-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-zinc-900 mb-1">Unsubscribe Link</p>
                    <p className="text-xs text-zinc-500 leading-relaxed">
                      Hệ thống tự động chèn link huỷ đăng ký vào chân trang để đảm bảo tuân thủ luật
                      bảo mật.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-xl bg-zinc-50 flex items-center justify-center flex-shrink-0">
                    <Zap className="w-5 h-5 text-zinc-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-zinc-900 mb-1">Auto-Formatting</p>
                    <p className="text-xs text-zinc-500 leading-relaxed">
                      Tin nhắn được tự động chuyển đổi từ text thuần sang định dạng HTML phù hợp với
                      mọi thiết bị.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="xl:col-span-8 lg:col-span-6">
            <div className="bg-gray-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl">
              <div className="relative z-10 flex flex-col md:flex-row gap-8">
                <div className="flex-1 space-y-4">
                  <h4 className="font-bold flex items-center gap-2 text-lg">
                    <Calendar className="w-5 h-5 text-zinc-500" /> Recent Campaign History
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {campaigns.length === 0 ? (
                      <div className="col-span-2 p-8 text-center bg-white/5 border border-dashed border-white/10 rounded-2xl text-zinc-500 italic text-sm">
                        Chưa có lịch sử chiến dịch nào được gửi.
                      </div>
                    ) : (
                      campaigns.map((item) => (
                        <div
                          key={item.id}
                          className="p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all group relative"
                        >
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-xs font-bold truncate pr-2" title={item.title}>
                              {item.title}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-zinc-500 font-mono">
                                {formatDate(item.sentAt)}
                              </span>
                              <button
                                onClick={() => handleDeleteCampaign(item.id)}
                                className="text-zinc-500 hover:text-rose-400 p-1 rounded-lg transition-colors"
                                title="Xóa chiến dịch khỏi lịch sử"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-black tracking-widest uppercase">
                            <Users size={10} /> {item.recipientCount} users
                          </div>
                          <div className="text-[10px] text-zinc-500 truncate mt-1">
                            {item.subject}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                <div className="md:w-1/3 flex flex-col justify-center items-center text-center p-6 bg-zinc-900 text-white rounded-2xl shadow-xl shadow-zinc-950/20">
                  <Users className="w-10 h-10 mb-3 text-amber-400" />
                  <div className="text-2xl font-black">{total}</div>
                  <div className="text-[10px] font-black uppercase tracking-widest opacity-80">
                    Total Reach Potential
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-10 -right-10 text-white/5 transform rotate-12 scale-150">
                <Mail size={150} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Newsletter Generator Modal */}
      {isAiModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-50 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-zinc-100 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-6 border-b flex justify-between items-center bg-zinc-50">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-zinc-900 animate-pulse" />
                  Soạn thảo Bản tin bằng AI Gemini
                </h3>
                <p className="text-xs text-zinc-500 mt-1">
                  Nhập ý tưởng cơ bản, AI sẽ soạn thảo đầy đủ tiêu đề và nội dung email marketing.
                </p>
              </div>
              <button
                onClick={() => setIsAiModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 transition-colors text-2xl"
              >
                &times;
              </button>
            </div>

            {/* Modal Content */}
            <form
              onSubmit={handleGenerateAiContent}
              className="flex-1 overflow-y-auto p-6 space-y-4"
            >
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700 ml-1">
                  Chủ đề / Ý tưởng bản tin *
                </label>
                <textarea
                  required
                  rows={3}
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Ví dụ: Giới thiệu bộ sưu tập giày Nike Air Max 2026 mới với thiết kế gọn nhẹ, hỗ trợ phản hồi năng lượng..."
                  className="w-full px-4 py-2 bg-white border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-700 ml-1">
                    Loại chiến dịch
                  </label>
                  <select
                    value={aiCampaignType}
                    onChange={(e) => setAiCampaignType(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all"
                  >
                    <option value="khuyến mãi">Khuyến mãi & Giảm giá</option>
                    <option value="sản phẩm mới">Ra mắt sản phẩm mới</option>
                    <option value="bản tin định kỳ">Bản tin định kỳ (Newsletter)</option>
                    <option value="chúc mừng">Tri ân khách hàng</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-700 ml-1">
                    Giọng điệu (Tone)
                  </label>
                  <select
                    value={aiTone}
                    onChange={(e) => setAiTone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all"
                  >
                    <option value="năng động">Năng động & Thể thao</option>
                    <option value="sang trọng">Sang trọng & Đẳng cấp</option>
                    <option value="thân thiện">Thân thiện & Gần gũi</option>
                    <option value="khẩn cấp">Hối thúc & Tạo khan hiếm</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700 ml-1">
                  Thông tin ưu đãi kèm theo (nếu có)
                </label>
                <input
                  type="text"
                  value={aiDiscountInfo}
                  onChange={(e) => setAiDiscountInfo(e.target.value)}
                  placeholder="Ví dụ: Tặng mã GIAM20 giảm 20% cho 100 khách hàng đầu tiên"
                  className="w-full px-4 py-2 bg-white border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all"
                />
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t flex justify-end gap-3 bg-white">
                <button
                  type="button"
                  onClick={() => setIsAiModalOpen(false)}
                  className="px-4 py-2 border border-zinc-200 text-zinc-700 rounded-lg text-sm font-medium hover:bg-zinc-50 transition-colors"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={aiGenerating}
                  className="px-5 py-2 bg-black hover:bg-zinc-800 text-white rounded-lg text-sm font-bold flex items-center gap-2 transition-colors disabled:bg-zinc-300 disabled:cursor-not-allowed"
                >
                  {aiGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Đang biên soạn...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Tạo nội dung bản tin
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #eee;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #ddd;
        }
      `}</style>
    </AdminLayout>
  );
}
