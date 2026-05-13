'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Mail, Save, List, Eye, Settings2, Info, Server, User, Lock } from 'lucide-react';
import { toast } from 'react-hot-toast';
import DOMPurify from 'isomorphic-dompurify';

interface EmailTemplate {
  id: number;
  name: string;
  slug: string;
  subject: string;
  htmlBody: string;
  variables: string;
  description: string;
}

export default function EmailTemplatesPage() {
  const [activeTab, setActiveTab] = useState<'templates' | 'smtp'>('templates');
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [smtpSettings, setSmtpSettings] = useState({
    smtp_host: '',
    smtp_port: '587',
    smtp_user: '',
    smtp_pass: '',
    smtp_from: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    fetchTemplates();
    fetchSmtpSettings();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/settings/emails');
      const data = await res.json();
      if (data.success) {
        setTemplates(data.data);
        if (data.data.length > 0) setSelectedTemplate(data.data[0]);
      }
    } catch (error) {
      toast.error('Không thể tải mẫu email');
    } finally {
      setLoading(false);
    }
  };

  const fetchSmtpSettings = async () => {
    try {
      const res = await fetch('/api/admin/settings');
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const settingsObj: any = {};
        data.data.forEach((item: any) => {
          if (item.key.startsWith('smtp_')) {
            settingsObj[item.key] = item.value;
          }
        });
        setSmtpSettings((prev) => ({ ...prev, ...settingsObj }));
      }
    } catch (error) {
      console.error('Error fetching SMTP settings:', error);
    }
  };

  const handleSaveSmtp = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(smtpSettings),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Đã cập nhật cấu hình SMTP');
      } else {
        toast.error(data.message || 'Lỗi khi lưu');
      }
    } catch (error) {
      toast.error('Lỗi hệ thống');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!selectedTemplate) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/emails', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedTemplate.id,
          subject: selectedTemplate.subject,
          htmlBody: selectedTemplate.htmlBody,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Đã lưu thay đổi');
        fetchTemplates();
      } else {
        toast.error(data.message || 'Lỗi khi lưu');
      }
    } catch (error) {
      toast.error('Lỗi hệ thống');
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    if (!confirm('Khởi tạo lại các mẫu mặc định?')) return;
    try {
      const res = await fetch('/api/admin/settings/emails', { method: 'POST' });
      if (res.ok) {
        toast.success('Đã khởi tạo');
        fetchTemplates();
      }
    } catch (error) {
      toast.error('Lỗi');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight">Cấu hình Email</h1>
            <p className="text-zinc-500 mt-1">
              Quản lý cách hệ thống gửi email và nội dung các mẫu email.
            </p>
          </div>
          <div className="flex bg-zinc-100 p-1 rounded-2xl">
            <button
              onClick={() => setActiveTab('templates')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'templates' ? 'bg-white text-black shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}
            >
              Mẫu Email
            </button>
            <button
              onClick={() => setActiveTab('smtp')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'smtp' ? 'bg-white text-black shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}
            >
              Cấu hình SMTP
            </button>
          </div>
        </div>

        {activeTab === 'templates' ? (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar - List of Templates */}
            <div className="lg:col-span-1 space-y-2">
              <div className="flex items-center justify-between px-4 py-2">
                <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest">
                  <List className="w-3 h-3" /> Danh sách mẫu
                </div>
                <button
                  onClick={handleSeed}
                  className="text-[10px] font-bold text-zinc-400 hover:text-zinc-600 transition-colors uppercase tracking-tight"
                >
                  Reset Defaults
                </button>
              </div>
              {loading ? (
                <div className="p-4 text-center text-gray-400">Loading...</div>
              ) : (
                templates.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setSelectedTemplate(t);
                      setPreviewMode(false);
                    }}
                    className={`
                    w-full text-left px-5 py-4 rounded-2xl transition-all border-2
                    ${
                      selectedTemplate?.id === t.id
                        ? 'bg-black text-white border-black shadow-lg shadow-zinc-200'
                        : 'bg-white text-zinc-700 border-white hover:border-gray-100 hover:bg-gray-50'
                    }
                  `}
                  >
                    <div className="font-bold flex items-center gap-2">
                      <Mail
                        className={`w-4 h-4 ${selectedTemplate?.id === t.id ? 'text-white' : 'text-zinc-400'}`}
                      />
                      {t.name}
                    </div>
                    <div
                      className={`text-[10px] mt-1 ${selectedTemplate?.id === t.id ? 'text-gray-400' : 'text-gray-400'}`}
                    >
                      slug: {t.slug}
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Main - Editor */}
            <div className="lg:col-span-3 space-y-6">
              {!selectedTemplate ? (
                <div className="bg-white rounded-3xl p-20 text-center border-2 border-dashed border-gray-100 italic text-gray-400">
                  Vui lòng chọn một mẫu email để bắt đầu chỉnh sửa.
                </div>
              ) : (
                <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                  {/* Editor Header */}
                  <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-zinc-50/50">
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-white rounded-xl shadow-sm">
                        <Settings2 className="w-5 h-5 text-zinc-900" />
                      </div>
                      <div>
                        <h3 className="font-bold text-zinc-900">{selectedTemplate.name}</h3>
                        <p className="text-xs text-zinc-500">{selectedTemplate.description}</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={() => setPreviewMode(!previewMode)}
                        className={`
                          flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all
                          ${previewMode ? 'bg-zinc-900 text-white' : 'bg-white border border-zinc-200 text-zinc-700'}
                        `}
                      >
                        <Eye className="w-4 h-4" />
                        {previewMode ? 'Quay lại soạn thảo' : 'Xem thử (Preview)'}
                      </button>
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center gap-2 px-6 py-2 bg-black text-white rounded-xl text-sm font-bold hover:bg-zinc-800 transition-all border border-black disabled:opacity-50 shadow-md shadow-zinc-200"
                      >
                        <Save className="w-4 h-4" />
                        {saving ? 'Đang lưu...' : 'Lưu mẫu này'}
                      </button>
                    </div>
                  </div>

                  <div className="p-8">
                    {/* Variables Info */}
                    <div className="mb-8 p-4 bg-zinc-50 rounded-2xl border border-zinc-100 flex items-start gap-3">
                      <Info className="w-5 h-5 text-zinc-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="text-xs font-bold text-zinc-900 uppercase block mb-1">
                          Các biến khả dụng (Xoay quanh dấu {'{{ }}'})
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {selectedTemplate.variables.split(',').map((v) => (
                            <span
                              key={v}
                              className="text-[10px] font-mono font-bold bg-white px-2 py-0.5 border border-zinc-200 rounded text-zinc-600"
                            >
                              {'{'}
                              {'{'}
                              {v.trim()}
                              {'}'}
                              {'}'}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">
                          Tiêu đề Email (Subject Line)
                        </label>
                        <input
                          type="text"
                          value={selectedTemplate.subject}
                          onChange={(e) =>
                            setSelectedTemplate({ ...selectedTemplate, subject: e.target.value })
                          }
                          className="w-full px-5 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">
                          Nội dung HTML (Body)
                        </label>
                        {previewMode ? (
                          <div
                            className="w-full min-h-[400px] p-8 border border-zinc-200 rounded-3xl bg-zinc-50 overflow-auto"
                            dangerouslySetInnerHTML={{
                              __html: DOMPurify.sanitize(selectedTemplate.htmlBody),
                            }}
                          />
                        ) : (
                          <textarea
                            value={selectedTemplate.htmlBody}
                            onChange={(e) =>
                              setSelectedTemplate({ ...selectedTemplate, htmlBody: e.target.value })
                            }
                            rows={15}
                            className="w-full px-5 py-4 border border-zinc-200 rounded-3xl bg-zinc-50 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-mono text-sm"
                            placeholder="<h1>Chào bạn,</h1>..."
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* SMTP Configuration Form */
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8 border-b border-gray-50 bg-zinc-50/30 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white rounded-2xl shadow-sm">
                    <Server className="w-6 h-6 text-black" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-zinc-900">Cấu hình SMTP Server</h3>
                    <p className="text-sm text-zinc-500">
                      Thông tin kết nối để hệ thống gửi email tự động.
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleSaveSmtp}
                  disabled={saving}
                  className="flex items-center gap-2 px-8 py-3 bg-black text-white rounded-2xl font-bold hover:bg-zinc-800 transition-all disabled:opacity-50 shadow-lg shadow-zinc-200"
                >
                  <Save className="w-5 h-5" />
                  {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
                </button>
              </div>

              <div className="p-10 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest px-1">
                      SMTP Host
                    </label>
                    <div className="relative">
                      <Server className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="smtp.gmail.com"
                        value={smtpSettings.smtp_host}
                        onChange={(e) =>
                          setSmtpSettings({ ...smtpSettings, smtp_host: e.target.value })
                        }
                        className="w-full pl-12 pr-5 py-4 bg-zinc-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest px-1">
                      SMTP Port
                    </label>
                    <input
                      type="text"
                      placeholder="587"
                      value={smtpSettings.smtp_port}
                      onChange={(e) =>
                        setSmtpSettings({ ...smtpSettings, smtp_port: e.target.value })
                      }
                      className="w-full px-5 py-4 bg-zinc-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest px-1">
                      SMTP User (Username)
                    </label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="email"
                        placeholder="example@gmail.com"
                        value={smtpSettings.smtp_user}
                        onChange={(e) =>
                          setSmtpSettings({ ...smtpSettings, smtp_user: e.target.value })
                        }
                        className="w-full pl-12 pr-5 py-4 bg-zinc-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest px-1">
                      SMTP Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="password"
                        placeholder="••••••••••••"
                        value={smtpSettings.smtp_pass}
                        onChange={(e) =>
                          setSmtpSettings({ ...smtpSettings, smtp_pass: e.target.value })
                        }
                        className="w-full pl-12 pr-5 py-4 bg-zinc-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest px-1">
                    Email gửi đi (Sender Identity)
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder='"TOAN Store" <no-reply@toanstore.com>'
                      value={smtpSettings.smtp_from}
                      onChange={(e) =>
                        setSmtpSettings({ ...smtpSettings, smtp_from: e.target.value })
                      }
                      className="w-full pl-12 pr-5 py-4 bg-zinc-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium"
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-2 px-1 italic">
                    * Lưu ý: Nếu dùng Gmail, SMTP From thường phải khớp với địa chỉ email tài khoản.
                  </p>
                </div>

                <div className="p-6 bg-yellow-50 rounded-2xl border border-yellow-100 flex gap-4">
                  <div className="p-2 bg-white rounded-xl h-fit shadow-sm">
                    <Info className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div className="text-sm text-yellow-800 leading-relaxed">
                    <strong className="block mb-1">Mẹo nhỏ cho Gmail:</strong>
                    Để gửi mail qua Gmail, bạn cần bật <strong>2FA</strong> và tạo{' '}
                    <strong>Mật khẩu ứng dụng (App Password)</strong>. Không dùng mật khẩu đăng nhập
                    chính.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
