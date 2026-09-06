'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, useRef } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  Mail,
  Save,
  List,
  Eye,
  Settings2,
  Info,
  Server,
  User,
  Lock,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List as ListIcon,
  ListOrdered,
  FileJson,
  Code,
  EyeOff,
  Send,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import DOMPurify from 'isomorphic-dompurify';
import { useLanguage } from '@/contexts/LanguageContext';

interface EmailTemplate {
  id: number;
  name: string;
  slug: string;
  subject: string;
  htmlBody: string;
  variables: string;
  description: string;
}

function VisualHtmlEditor({
  value,
  onChange,
  templateId,
  variables,
}: {
  value: string;
  onChange: (val: string) => void;
  templateId: number;
  variables: string[];
}) {
  const editorRef = useRef<HTMLDivElement>(null);

  // Sync content only when switching templates
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = value || '';
    }
  }, [templateId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const executeCmd = (command: string, arg: string = '') => {
    document.execCommand(command, false, arg);
    handleInput();
  };

  const insertVariable = (variableName: string) => {
    if (editorRef.current) {
      editorRef.current.focus();
    }
    const varText = `{{${variableName}}}`;
    const sel = window.getSelection();
    if (sel && sel.getRangeAt && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const node = document.createTextNode(varText);
      range.insertNode(node);

      // Move cursor after the inserted variable
      range.setStartAfter(node);
      range.setEndAfter(node);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      if (editorRef.current) {
        editorRef.current.innerHTML += varText;
      }
    }
    handleInput();
  };

  return (
    <div className="border border-zinc-200 rounded-3xl overflow-hidden bg-white shadow-inner">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 p-3 bg-zinc-50 border-b border-zinc-200">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => executeCmd('bold')}
          className="p-2 hover:bg-zinc-200 rounded-lg transition text-zinc-700 font-bold"
          title="In đậm (Ctrl+B)"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => executeCmd('italic')}
          className="p-2 hover:bg-zinc-200 rounded-lg transition text-zinc-700"
          title="In nghiêng (Ctrl+I)"
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => executeCmd('underline')}
          className="p-2 hover:bg-zinc-200 rounded-lg transition text-zinc-700"
          title="Gạch chân (Ctrl+U)"
        >
          <Underline className="w-4 h-4" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => executeCmd('strikeThrough')}
          className="p-2 hover:bg-zinc-200 rounded-lg transition text-zinc-700"
          title="Gạch đè"
        >
          <Strikethrough className="w-4 h-4" />
        </button>
        <div className="w-px h-5 bg-zinc-300 mx-1" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => executeCmd('justifyLeft')}
          className="p-2 hover:bg-zinc-200 rounded-lg transition text-zinc-700"
          title="Căn trái"
        >
          <AlignLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => executeCmd('justifyCenter')}
          className="p-2 hover:bg-zinc-200 rounded-lg transition text-zinc-700"
          title="Căn giữa"
        >
          <AlignCenter className="w-4 h-4" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => executeCmd('justifyRight')}
          className="p-2 hover:bg-zinc-200 rounded-lg transition text-zinc-700"
          title="Căn phải"
        >
          <AlignRight className="w-4 h-4" />
        </button>
        <div className="w-px h-5 bg-zinc-300 mx-1" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => executeCmd('insertUnorderedList')}
          className="p-2 hover:bg-zinc-200 rounded-lg transition text-zinc-700"
          title="Danh sách không thứ tự"
        >
          <ListIcon className="w-4 h-4" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => executeCmd('insertOrderedList')}
          className="p-2 hover:bg-zinc-200 rounded-lg transition text-zinc-700"
          title="Danh sách có thứ tự"
        >
          <ListOrdered className="w-4 h-4" />
        </button>
        <div className="w-px h-5 bg-zinc-300 mx-1" />

        {/* Heading selectors */}
        <select
          onMouseDown={(e) => e.preventDefault()}
          onChange={(e) => {
            executeCmd('formatBlock', e.target.value);
            e.target.value = 'p'; // Reset
          }}
          className="px-2 py-1 bg-white border border-zinc-200 rounded-lg text-xs font-medium text-zinc-700 focus:outline-none cursor-pointer"
          defaultValue="p"
        >
          <option value="p">Đoạn văn (P)</option>
          <option value="h1">Tiêu đề 1 (H1)</option>
          <option value="h2">Tiêu đề 2 (H2)</option>
          <option value="h3">Tiêu đề 3 (H3)</option>
          <option value="h4">Tiêu đề 4 (H4)</option>
        </select>

        <div className="w-px h-5 bg-zinc-300 mx-1" />

        {/* Variables dropdown */}
        <span className="text-[10px] font-bold text-zinc-400 ml-2 uppercase tracking-wider">
          Chèn nhanh biến:
        </span>
        <select
          onMouseDown={(e) => e.preventDefault()}
          onChange={(e) => {
            if (e.target.value) {
              insertVariable(e.target.value);
              e.target.value = ''; // Reset select
            }
          }}
          className="px-3 py-1 bg-zinc-900 text-white rounded-lg text-xs font-bold focus:outline-none cursor-pointer hover:bg-zinc-800 transition"
          defaultValue=""
        >
          <option value="" disabled>
            -- Chọn biến --
          </option>
          {variables.map((v) => (
            <option key={v} value={v.trim()} className="bg-white text-zinc-800 font-medium">
              {v.trim()}
            </option>
          ))}
        </select>
      </div>

      {/* Editor Body */}
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        className="w-full min-h-[400px] max-h-[600px] p-6 focus:outline-none overflow-y-auto prose max-w-none text-zinc-800 focus:ring-0 focus:border-transparent"
        style={{ minHeight: '400px' }}
      />
    </div>
  );
}

export default function EmailTemplatesPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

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
  const [smtpSource, setSmtpSource] = useState<'database' | 'environment' | ''>('');
  const [hasPassword, setHasPassword] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editorMode, setEditorMode] = useState<'visual' | 'code' | 'preview'>('visual');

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
      console.error('Error fetching templates:', error);
      toast.error(isEn ? 'Failed to load email templates' : 'Không thể tải mẫu email');
    } finally {
      setLoading(false);
    }
  };

  const fetchSmtpSettings = async () => {
    try {
      const res = await fetch('/api/admin/settings/smtp');
      const data = await res.json();
      if (data.success && data.data) {
        const item = data.data;
        setSmtpSettings({
          smtp_host: item.smtp_host || '',
          smtp_port: String(item.smtp_port || '587'),
          smtp_user: item.smtp_user || '',
          smtp_pass: item.has_password ? '••••••••••••' : '',
          smtp_from: item.smtp_from || '',
        });
        setSmtpSource(item.source || 'environment');
        setHasPassword(Boolean(item.has_password));
      }
    } catch (error) {
      console.error('Error fetching SMTP settings:', error);
    }
  };

  const handleSaveSmtp = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/smtp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(smtpSettings),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(isEn ? 'SMTP settings updated successfully' : 'Đã cập nhật cấu hình SMTP');
        await fetchSmtpSettings();
      } else {
        toast.error(data.message || (isEn ? 'Save failed' : 'Lỗi khi lưu'));
      }
    } catch (error) {
      console.error('Error saving SMTP settings:', error);
      toast.error(isEn ? 'System error' : 'Lỗi hệ thống');
    } finally {
      setSaving(false);
    }
  };

  const handleTestSmtp = async () => {
    if (!testEmail || !testEmail.includes('@')) {
      toast.error(
        isEn
          ? 'Please enter a valid recipient email address'
          : 'Vui lòng nhập địa chỉ email nhận thư thử nghiệm'
      );
      return;
    }

    setTestingSmtp(true);
    try {
      const res = await fetch('/api/admin/settings/smtp/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: testEmail,
          ...smtpSettings,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(
          data.message ||
            (isEn ? 'Test email sent successfully!' : 'Đã gửi email thử nghiệm thành công!')
        );
      } else {
        toast.error(data.message || (isEn ? 'Test email failed' : 'Gửi email thử nghiệm thất bại'));
      }
    } catch (error) {
      console.error('Error testing SMTP:', error);
      toast.error(isEn ? 'Network error when testing SMTP' : 'Lỗi kết nối khi gửi thử nghiệm');
    } finally {
      setTestingSmtp(false);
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
        toast.success(isEn ? 'Changes saved successfully' : 'Đã lưu thay đổi');
        fetchTemplates();
      } else {
        toast.error(data.message || (isEn ? 'Save failed' : 'Lỗi khi lưu'));
      }
    } catch (error) {
      console.error('Error saving template:', error);
      toast.error(isEn ? 'System error' : 'Lỗi hệ thống');
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    if (!confirm(isEn ? 'Reset default templates?' : 'Khởi tạo lại các mẫu mặc định?')) return;
    try {
      const res = await fetch('/api/admin/settings/emails', { method: 'POST' });
      if (res.ok) {
        toast.success(isEn ? 'Initialized' : 'Đã khởi tạo');
        fetchTemplates();
      }
    } catch (error) {
      console.error('Error seeding templates:', error);
      toast.error(isEn ? 'Error' : 'Lỗi');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight">
              {isEn ? 'Email Settings' : 'Cấu hình Email'}
            </h1>
            <p className="text-zinc-500 mt-1">
              {isEn
                ? 'Manage system outgoing mail settings and template content.'
                : 'Quản lý cấu hình máy chủ gửi mail SMTP và nội dung các mẫu email tự động.'}
            </p>
          </div>
          <div className="flex bg-zinc-100 p-1 rounded-2xl">
            <button
              onClick={() => setActiveTab('templates')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'templates' ? 'bg-white text-black shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}
            >
              {isEn ? 'Email Templates' : 'Mẫu Email'}
            </button>
            <button
              onClick={() => setActiveTab('smtp')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'smtp' ? 'bg-white text-black shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}
            >
              {isEn ? 'SMTP Settings' : 'Cấu hình SMTP'}
            </button>
          </div>
        </div>

        {activeTab === 'templates' ? (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar - List of Templates */}
            <div className="lg:col-span-1 space-y-2">
              <div className="flex items-center justify-between px-4 py-2">
                <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest">
                  <List className="w-3 h-3" /> {isEn ? 'Templates' : 'Danh sách mẫu'}
                </div>
                <button
                  onClick={handleSeed}
                  className="text-[10px] font-bold text-zinc-400 hover:text-zinc-600 transition-colors uppercase tracking-tight"
                >
                  Reset Defaults
                </button>
              </div>
              {loading ? (
                <div className="p-4 text-center text-gray-400">
                  {isEn ? 'Loading...' : 'Đang tải...'}
                </div>
              ) : (
                templates.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setSelectedTemplate(t);
                      setEditorMode('visual');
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
                  {isEn
                    ? 'Please select an email template to begin editing.'
                    : 'Vui lòng chọn một mẫu email để bắt đầu chỉnh sửa.'}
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
                    <div className="flex bg-zinc-100 p-1 rounded-2xl border border-zinc-200">
                      <button
                        type="button"
                        onClick={() => setEditorMode('visual')}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                          editorMode === 'visual'
                            ? 'bg-white text-black shadow-sm'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {isEn ? 'Visual' : 'Trực quan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorMode('code')}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                          editorMode === 'code'
                            ? 'bg-white text-black shadow-sm'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        <Code className="w-3.5 h-3.5" />
                        {isEn ? 'HTML Source' : 'Mã nguồn (HTML)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorMode('preview')}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                          editorMode === 'preview'
                            ? 'bg-white text-black shadow-sm'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        <FileJson className="w-3.5 h-3.5" />
                        {isEn ? 'Preview' : 'Xem thử'}
                      </button>
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center gap-2 px-6 py-2 bg-black text-white rounded-xl text-sm font-bold hover:bg-zinc-800 transition-all border border-black disabled:opacity-50 shadow-md shadow-zinc-200"
                      >
                        <Save className="w-4 h-4" />
                        {saving
                          ? isEn
                            ? 'Saving...'
                            : 'Đang lưu...'
                          : isEn
                            ? 'Save Template'
                            : 'Lưu mẫu này'}
                      </button>
                    </div>
                  </div>

                  <div className="p-8">
                    {/* Variables Info */}
                    <div className="mb-8 p-4 bg-zinc-50 rounded-2xl border border-zinc-100 flex items-start gap-3">
                      <Info className="w-5 h-5 text-zinc-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="text-xs font-bold text-zinc-900 uppercase block mb-1">
                          {isEn
                            ? 'Available Variables (Encased in {{ }})'
                            : 'Các biến khả dụng (Xoay quanh dấu {{ }})'}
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
                          {isEn ? 'Email Subject' : 'Tiêu đề Email (Subject Line)'}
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
                          {isEn ? 'HTML Content (Body)' : 'Nội dung HTML (Body)'}
                        </label>
                        {editorMode === 'preview' ? (
                          <div
                            className="w-full min-h-[400px] p-8 border border-zinc-200 rounded-3xl bg-zinc-50 overflow-auto prose max-w-none"
                            dangerouslySetInnerHTML={{
                              __html: DOMPurify.sanitize(selectedTemplate.htmlBody),
                            }}
                          />
                        ) : editorMode === 'visual' ? (
                          <VisualHtmlEditor
                            value={selectedTemplate.htmlBody}
                            onChange={(val) =>
                              setSelectedTemplate({ ...selectedTemplate, htmlBody: val })
                            }
                            templateId={selectedTemplate.id}
                            variables={selectedTemplate.variables.split(',')}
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
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8 border-b border-gray-50 bg-zinc-50/30 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white rounded-2xl shadow-sm">
                    <Server className="w-6 h-6 text-black" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-bold text-zinc-900">
                        {isEn ? 'SMTP Server Configuration' : 'Cấu hình SMTP Server'}
                      </h3>
                      {smtpSource === 'environment' && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {isEn ? 'Active (.env)' : 'Đang chạy từ Môi trường (.env)'}
                        </span>
                      )}
                      {smtpSource === 'database' && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {isEn ? 'Custom (Database)' : 'Tùy chỉnh (Database)'}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-zinc-500 mt-0.5">
                      {isEn
                        ? 'Connection details used by the system to send automatic emails.'
                        : 'Thông tin kết nối để hệ thống gửi email tự động.'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={fetchSmtpSettings}
                    title="Tải lại cấu hình"
                    className="p-3 bg-white border border-gray-200 text-zinc-700 hover:bg-zinc-100 rounded-2xl transition-all shadow-sm"
                  >
                    <RefreshCw className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleSaveSmtp}
                    disabled={saving}
                    className="flex items-center gap-2 px-8 py-3 bg-black text-white rounded-2xl font-bold hover:bg-zinc-800 transition-all disabled:opacity-50 shadow-lg shadow-zinc-200"
                  >
                    <Save className="w-5 h-5" />
                    {saving
                      ? isEn
                        ? 'Saving...'
                        : 'Đang lưu...'
                      : isEn
                        ? 'Save Configuration'
                        : 'Lưu cấu hình'}
                  </button>
                </div>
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
                    <div className="flex items-center justify-between px-1">
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest">
                        SMTP Password
                      </label>
                      {hasPassword && (
                        <span className="text-[11px] text-emerald-600 font-semibold">
                          {isEn ? 'Password configured' : 'Đã có mật khẩu'}
                        </span>
                      )}
                    </div>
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
                    {isEn ? 'Sender Identity (From Email)' : 'Email gửi đi (Sender Identity)'}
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
                    {isEn
                      ? '* Note: If using Gmail, SMTP From usually must match your account email address.'
                      : '* Lưu ý: Nếu dùng Gmail, SMTP From thường phải khớp với địa chỉ email tài khoản.'}
                  </p>
                </div>

                <div className="p-6 bg-zinc-50 rounded-2xl border border-zinc-100 flex gap-4">
                  <div className="p-2 bg-white rounded-xl h-fit shadow-sm">
                    <Info className="w-5 h-5 text-zinc-600" />
                  </div>
                  <div className="text-sm text-zinc-800 leading-relaxed">
                    <strong className="block mb-1">
                      {isEn ? 'Gmail Quick Tip:' : 'Mẹo nhỏ cho Gmail:'}
                    </strong>
                    {isEn ? (
                      <>
                        To send mail via Gmail, you must enable <strong>2FA</strong> and create an{' '}
                        <strong>App Password</strong>. Do not use your primary account password.
                      </>
                    ) : (
                      <>
                        Để gửi mail qua Gmail, bạn cần bật <strong>2FA</strong> và tạo{' '}
                        <strong>Mật khẩu ứng dụng (App Password)</strong>. Không dùng mật khẩu đăng
                        nhập chính.
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Test Connection Card */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8 border-b border-gray-50 bg-zinc-50/30 flex items-center gap-4">
                <div className="p-3 bg-white rounded-2xl shadow-sm">
                  <Send className="w-6 h-6 text-black" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-zinc-900">
                    {isEn ? 'Test SMTP Connection' : 'Gửi Email Thử Nghiệm Kết Nối'}
                  </h3>
                  <p className="text-sm text-zinc-500">
                    {isEn
                      ? 'Send a real test email to verify your SMTP configuration before going live.'
                      : 'Gửi thử một email thực tế đến hòm thư của bạn để kiểm tra tính hợp lệ của cấu hình.'}
                  </p>
                </div>
              </div>
              <div className="p-10 flex flex-col md:flex-row items-center gap-4">
                <div className="relative flex-1 w-full">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    placeholder={
                      isEn
                        ? 'Enter recipient email (e.g. admin@gmail.com)'
                        : 'Nhập email nhận thư (ví dụ: admin@gmail.com)'
                    }
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    className="w-full pl-12 pr-5 py-4 bg-zinc-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all font-medium text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleTestSmtp}
                  disabled={testingSmtp || !testEmail}
                  className="w-full md:w-auto px-8 py-4 bg-zinc-900 text-white rounded-2xl font-bold hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap shadow-md shadow-zinc-200"
                >
                  <Send className="w-4 h-4" />
                  {testingSmtp
                    ? isEn
                      ? 'Sending test email...'
                      : 'Đang gửi thử nghiệm...'
                    : isEn
                      ? 'Send Test Email'
                      : 'Gửi Email Thử Nghiệm'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
