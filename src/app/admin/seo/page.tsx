'use client';

import { useEffect, useState, useRef } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  FileText,
  Settings,
  Save,
  RefreshCw,
  Globe,
  ExternalLink,
  ShieldCheck,
  Zap,
  Loader2,
  AlertTriangle,
  History,
  CheckCircle,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import AuditLogModal from '@/components/admin/AuditLogModal';

export default function SEODashboardPage() {
  const [activeTab, setActiveTab] = useState<'robots' | 'sitemap'>('robots');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Refs for line numbers & textarea sync scrolling
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  // Audit Log State
  const [isLogOpen, setIsLogOpen] = useState(false);

  useEffect(() => {
    fetchFile();
  }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    validateContent(content);
  }, [content, activeTab]);

  const validateContent = (text: string) => {
    if (!text) {
      setValidationError(null);
      return;
    }

    if (activeTab === 'sitemap') {
      // Basic XML check
      if (!text.trim().startsWith('<?xml')) {
        setValidationError('Sitemap phải bắt đầu bằng khai báo <?xml version="1.0" ... ?>');
        return;
      }

      // Check tag matching (simple check)
      const tags = text.match(/<[^>]+>/g) || [];
      const openTags: string[] = [];

      for (const tag of tags) {
        if (tag.startsWith('<?') || tag.startsWith('<!') || tag.endsWith('/>')) {
          continue;
        }

        const tagNameMatch = tag.match(/<\/?([^\s>]+)/);
        if (!tagNameMatch) continue;
        const tagName = tagNameMatch[1];

        if (tag.startsWith('</')) {
          const lastOpen = openTags.pop();
          if (lastOpen !== tagName) {
            setValidationError(
              `Thẻ XML không khớp hoặc sai thứ tự đóng: mong đợi </${lastOpen}> nhưng lại đóng </${tagName}>`
            );
            return;
          }
        } else {
          openTags.push(tagName);
        }
      }

      if (openTags.length > 0) {
        setValidationError(`Thẻ XML chưa được đóng: </${openTags.join('>, </')}>`);
        return;
      }

      setValidationError(null);
    } else {
      // Robots.txt checks
      const lines = text.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || line.startsWith('#')) continue;

        const parts = line.split(':');
        const directive = parts[0].trim().toLowerCase();

        const validDirectives = [
          'user-agent',
          'disallow',
          'allow',
          'sitemap',
          'crawl-delay',
          'host',
        ];
        if (!validDirectives.includes(directive)) {
          setValidationError(
            `Dòng ${i + 1} chứa chỉ thị không xác định: "${parts[0]}". Chỉ cho phép: User-agent, Disallow, Allow, Sitemap, Crawl-delay`
          );
          return;
        }
      }
      setValidationError(null);
    }
  };

  const handleScroll = () => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const fetchFile = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/admin/seo/files?type=${activeTab}`);
      const data = await response.json();
      if (data.success && data.data) {
        setContent(data.data.content || '');
      }
    } catch (error) {
      console.error('Error fetching file:', error);
      toast.error('Lỗi khi tải cấu hình');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const response = await fetch('/api/admin/seo/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: activeTab, content }),
      });
      if (response.ok) {
        toast.success(`Đã cập nhật ${activeTab === 'robots' ? 'robots.txt' : 'sitemap.xml'}`);
      }
    } catch (error) {
      console.error('Error saving file:', error);
      toast.error('Lỗi khi lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
            <Globe className="w-6 h-6 text-zinc-500" />
            Cấu hình SEO & Website
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            Quản lý cách các công cụ tìm kiếm (Google, Bing) lập chỉ mục website của bạn
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Sidebar */}
          <div className="md:col-span-1 space-y-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-4 border-b border-gray-50 bg-gray-50/50">
                <h3 className="font-semibold text-zinc-900 flex items-center gap-2">
                  <Settings className="w-4 h-4" /> Tùy chọn Files
                </h3>
              </div>
              <div className="p-2">
                <button
                  onClick={() => setActiveTab('robots')}
                  className={`w-full text-left px-4 py-3 rounded-lg flex items-center gap-3 transition-colors ${
                    activeTab === 'robots'
                      ? 'bg-zinc-50 text-zinc-600 font-bold'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <div className="flex flex-col">
                    <span className="text-sm">Robots.txt</span>
                    <span className="text-[10px] opacity-70">Quy định quyền truy cập crawler</span>
                  </div>
                </button>
                <button
                  onClick={() => setActiveTab('sitemap')}
                  className={`w-full text-left px-4 py-3 rounded-lg flex items-center gap-3 transition-colors ${
                    activeTab === 'sitemap'
                      ? 'bg-zinc-50 text-zinc-600 font-bold'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  <div className="flex flex-col">
                    <span className="text-sm">Sitemap.xml</span>
                    <span className="text-[10px] opacity-70">Sơ đồ đường dẫn website</span>
                  </div>
                </button>
              </div>
            </div>

            <div className="bg-gradient-to-br from-zinc-900 to-zinc-900 rounded-xl p-5 text-white shadow-lg">
              <h4 className="font-bold flex items-center gap-2 text-sm mb-2">
                <FileText className="w-4 h-4" /> SEO Tips
              </h4>
              <p className="text-xs text-zinc-100 leading-relaxed mb-4">
                Việc cấu hình <strong>Sitemap</strong> chính xác giúp Google tìm thấy các sản phẩm
                mới nhanh hơn gấp 2 lần.
              </p>
              <a
                href={`/${activeTab === 'robots' ? 'robots.txt' : 'sitemap.xml'}`}
                target="_blank"
                className="inline-flex items-center gap-2 text-[10px] font-bold bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full transition-colors"
              >
                Xem trực tiếp <ExternalLink size={10} />
              </a>
            </div>
          </div>

          {/* Editor */}
          <div className="md:col-span-2 space-y-4">
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden flex flex-col h-[600px]">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-zinc-500 animate-pulse" />
                  <span className="text-sm font-bold text-zinc-900 uppercase tracking-wider">
                    Editor: {activeTab === 'robots' ? 'robots.txt' : 'sitemap.xml'}
                  </span>
                  {validationError ? (
                    <span className="text-[10px] text-rose-700 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded font-black flex items-center gap-1">
                      <AlertTriangle size={10} /> Cú pháp lỗi
                    </span>
                  ) : content ? (
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded font-black flex items-center gap-1">
                      <CheckCircle size={10} /> Hợp lệ
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsLogOpen(true)}
                    className="p-2 text-gray-400 hover:text-black hover:bg-gray-100 rounded-lg transition-all"
                    title="Lịch sử thay đổi"
                  >
                    <History size={18} />
                  </button>
                  <button
                    onClick={() => fetchFile()}
                    className="p-2 text-gray-400 hover:text-black hover:bg-gray-100 rounded-lg transition-all"
                    title="Làm mới"
                  >
                    <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={loading || saving}
                    className="px-4 py-2 bg-black text-white hover:bg-gray-800 disabled:bg-gray-400 rounded-lg flex items-center gap-2 text-sm font-bold shadow-sm transition-all"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    Lưu thay đổi
                  </button>
                </div>
              </div>

              <div className="flex-1 relative flex overflow-hidden">
                {loading ? (
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-[1px] z-10 flex items-center justify-center">
                    <Loader2 className="w-10 h-10 text-zinc-500 animate-spin" />
                  </div>
                ) : null}

                {/* Line Numbers Column */}
                <div
                  ref={lineNumbersRef}
                  className="w-12 bg-zinc-50 text-zinc-400 font-mono text-xs text-right pr-3 select-none py-6 border-r border-zinc-100 overflow-hidden leading-relaxed h-full shrink-0"
                >
                  {Array.from({ length: content.split('\n').length || 1 }, (_, i) => i + 1).map(
                    (num) => (
                      <div key={num}>{num}</div>
                    )
                  )}
                </div>

                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  onScroll={handleScroll}
                  spellCheck={false}
                  className="flex-1 h-full p-6 text-sm font-mono text-gray-800 bg-transparent outline-none resize-none leading-relaxed overflow-y-auto"
                  placeholder={
                    activeTab === 'robots'
                      ? 'Enter robots.txt rules...'
                      : 'Enter sitemap.xml tags...'
                  }
                />
              </div>

              <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 flex justify-between items-center">
                <span className="text-[10px] text-gray-400 uppercase font-bold">
                  UTF-8 Encoding
                </span>
                <span className="text-[10px] text-gray-400 uppercase font-bold">
                  {content?.length || 0} Characters
                </span>
              </div>
            </div>

            {validationError && (
              <div className="p-4 bg-rose-50 border border-rose-100 rounded-lg flex gap-3 text-rose-800 text-xs font-semibold">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 animate-bounce" />
                <div>
                  <strong>Lỗi cú pháp phát hiện:</strong>
                  <p className="mt-1 font-mono text-rose-700 font-bold">{validationError}</p>
                </div>
              </div>
            )}

            <div className="p-4 bg-zinc-50 border border-zinc-100 rounded-lg flex gap-3">
              <div className="text-zinc-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="text-xs text-zinc-800 leading-relaxed">
                <strong>Cẩn trọng:</strong> Sửa robots.txt sai có thể khiến toàn bộ website biến mất
                khỏi kết quả tìm kiếm Google. Hãy chắc chắn bạn biết mình đang cấu hình điều gì.
              </div>
            </div>
          </div>
        </div>
      </div>

      <AuditLogModal
        isOpen={isLogOpen}
        onClose={() => setIsLogOpen(false)}
        entityType="seo_files"
        entityId={activeTab}
        title={activeTab === 'robots' ? 'robots.txt' : 'sitemap.xml'}
      />
    </AdminLayout>
  );
}
