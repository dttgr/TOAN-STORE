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
  Search,
  Edit3,
  Trash2,
  FileCode,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import AuditLogModal from '@/components/admin/AuditLogModal';
import { useLanguage } from '@/contexts/LanguageContext';

export default function SEODashboardPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [activeTab, setActiveTab] = useState<'robots' | 'sitemap' | 'metatags'>('robots');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Meta Tags Overrides tab states
  const [entityType, setEntityType] = useState<'product' | 'category' | 'page'>('category');
  const [searchQuery, setSearchQuery] = useState('');
  const [entities, setEntities] = useState<any[]>([]);
  const [seoOverrides, setSeoOverrides] = useState<Record<number, any>>({});
  const [loadingEntities, setLoadingEntities] = useState(false);

  // Modal Edit SEO State
  const [selectedEntity, setSelectedEntity] = useState<any | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [metaTitleInput, setMetaTitleInput] = useState('');
  const [metaDescInput, setMetaDescInput] = useState('');
  const [metaKeywordsInput, setMetaKeywordsInput] = useState('');
  const [metaOgImageInput, setMetaOgImageInput] = useState('');
  const [metaCanonicalInput, setMetaCanonicalInput] = useState('');
  const [metaStructuredDataInput, setMetaStructuredDataInput] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);

  // Refs for line numbers & textarea sync scrolling
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  // Audit Log State
  const [isLogOpen, setIsLogOpen] = useState(false);

  useEffect(() => {
    if (activeTab === 'metatags') {
      fetchEntities();
    } else {
      fetchFile();
    }
  }, [activeTab, entityType]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (activeTab !== 'metatags') {
      validateContent(content);
    }
  }, [content, activeTab]);

  const validateContent = (text: string) => {
    if (!text) {
      setValidationError(null);
      return;
    }

    if (activeTab === 'sitemap') {
      // Basic XML check
      if (!text.trim().startsWith('<?xml')) {
        setValidationError(
          isEn
            ? 'Sitemap must start with <?xml version="1.0" ... ?> declaration'
            : 'Sitemap phải bắt đầu bằng khai báo <?xml version="1.0" ... ?>'
        );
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
              isEn
                ? `XML tags mismatch or wrong closing order: expected </${lastOpen}> but found </${tagName}>`
                : `Thẻ XML không khớp hoặc sai thứ tự đóng: mong đợi </${lastOpen}> nhưng lại đóng </${tagName}>`
            );
            return;
          }
        } else {
          openTags.push(tagName);
        }
      }

      if (openTags.length > 0) {
        setValidationError(
          isEn
            ? `XML tags not closed: </${openTags.join('>, </')}>`
            : `Thẻ XML chưa được đóng: </${openTags.join('>, </')}>`
        );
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
            isEn
              ? `Line ${i + 1} contains unknown directive: "${parts[0]}". Allowed directives: User-agent, Disallow, Allow, Sitemap, Crawl-delay`
              : `Dòng ${i + 1} chứa chỉ thị không xác định: "${parts[0]}". Chỉ cho phép: User-agent, Disallow, Allow, Sitemap, Crawl-delay`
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
      const response = await fetch(`/api/admin/seo/files?type=${activeTab}&t=${Date.now()}`, {
        cache: 'no-store',
      });
      const data = await response.json();
      if (data.success && data.data) {
        setContent(data.data.content || '');
      }
    } catch (error) {
      console.error('Error fetching file:', error);
      toast.error(isEn ? 'Error loading configuration' : 'Lỗi khi tải cấu hình');
    } finally {
      setLoading(false);
    }
  };

  const fetchEntities = async () => {
    try {
      setLoadingEntities(true);
      // 1. Fetch raw products/categories/pages
      let endpoint = '';
      if (entityType === 'product') {
        endpoint = `/api/admin/products?limit=100&t=${Date.now()}`;
      } else if (entityType === 'category') {
        endpoint = `/api/admin/categories?t=${Date.now()}`;
      } else {
        endpoint = `/api/admin/pages?t=${Date.now()}`;
      }

      const resEntities = await fetch(endpoint, { cache: 'no-store' });
      const dataEntities = await resEntities.json();

      let entityList: any[] = [];
      if (dataEntities.success) {
        entityList =
          entityType === 'product' ? dataEntities.data?.products || [] : dataEntities.data || [];
      }

      // 2. Fetch SEO Metadata entries configured for this type
      const resSeo = await fetch(`/api/admin/seo?type=${entityType}&t=${Date.now()}`, {
        cache: 'no-store',
      });
      const dataSeo = await resSeo.json();

      const overridesMap: Record<number, any> = {};
      if (dataSeo.success && Array.isArray(dataSeo.data)) {
        dataSeo.data.forEach((item: any) => {
          overridesMap[Number(item.entityId)] = item;
        });
      }

      setEntities(entityList);
      setSeoOverrides(overridesMap);
    } catch (error) {
      console.error('Error loading SEO entities:', error);
      toast.error(isEn ? 'Failed to load list' : 'Không thể tải danh sách thực thể');
    } finally {
      setLoadingEntities(false);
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
        toast.success(
          isEn
            ? `Updated ${activeTab === 'robots' ? 'robots.txt' : 'sitemap.xml'}`
            : `Đã cập nhật ${activeTab === 'robots' ? 'robots.txt' : 'sitemap.xml'}`
        );
      }
    } catch (error) {
      console.error('Error saving file:', error);
      toast.error(isEn ? 'Error saving configuration' : 'Lỗi khi lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  // SEO override edit form handler
  const openSeoModal = (entity: any) => {
    setSelectedEntity(entity);
    const existingSeo = seoOverrides[entity.id];

    setMetaTitleInput(existingSeo?.title || '');
    setMetaDescInput(existingSeo?.description || '');
    setMetaKeywordsInput(existingSeo?.keywords || '');
    setMetaOgImageInput(existingSeo?.ogImageUrl || '');
    setMetaCanonicalInput(existingSeo?.canonicalUrl || '');
    setMetaStructuredDataInput(
      existingSeo?.structuredData ? JSON.stringify(existingSeo.structuredData, null, 2) : ''
    );

    setModalOpen(true);
  };

  const saveSeoOverride = async () => {
    if (!selectedEntity) return;

    let parsedStructuredData = {};
    if (metaStructuredDataInput.trim()) {
      try {
        parsedStructuredData = JSON.parse(metaStructuredDataInput);
      } catch (err) {
        toast.error(
          isEn
            ? 'Invalid JSON format in Structured Data'
            : 'Dữ liệu cấu trúc JSON-LD không đúng định dạng'
        );
        return;
      }
    }

    try {
      setSavingMeta(true);
      const response = await fetch('/api/admin/seo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityType,
          entityId: selectedEntity.id,
          title: metaTitleInput,
          description: metaDescInput,
          keywords: metaKeywordsInput || null,
          ogImageUrl: metaOgImageInput || null,
          canonicalUrl: metaCanonicalInput || null,
          structuredData: parsedStructuredData,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(
          isEn ? 'SEO configuration saved successfully' : 'Đã lưu cấu hình SEO thành công'
        );
        setModalOpen(false);
        fetchEntities();
      } else {
        toast.error(data.message || 'Lỗi khi lưu SEO');
      }
    } catch (error) {
      console.error('Save SEO error:', error);
      toast.error(isEn ? 'Connection error' : 'Lỗi kết nối máy chủ');
    } finally {
      setSavingMeta(false);
    }
  };

  const deleteSeoOverride = async (id: number) => {
    if (
      !window.confirm(
        isEn
          ? 'Are you sure you want to delete this custom SEO configuration?'
          : 'Bạn có chắc chắn muốn xóa cấu hình SEO tự chọn này?'
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/seo?type=${entityType}&id=${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        toast.success(
          isEn ? 'SEO configuration reset to default' : 'Đã đưa SEO về mặc định thành công'
        );
        fetchEntities();
      } else {
        toast.error(data.message || 'Lỗi khi xóa SEO');
      }
    } catch (error) {
      console.error('Delete SEO error:', error);
      toast.error(isEn ? 'Connection error' : 'Lỗi kết nối');
    }
  };

  const filteredEntities = entities.filter((item) => {
    const query = searchQuery.toLowerCase();
    const name = (item.name || item.title || '').toLowerCase();
    const slug = (item.slug || '').toLowerCase();
    return name.includes(query) || slug.includes(query);
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
              <Globe className="w-6 h-6 text-zinc-500" />
              {isEn ? 'SEO & Website Configuration' : 'Cấu hình SEO & Website'}
            </h1>
            <p className="text-zinc-500 text-sm mt-1">
              {isEn
                ? 'Manage robots.txt, sitemaps, and customize meta tags for products, categories and pages'
                : 'Quản lý robots.txt, sitemap và tùy biến thẻ meta tags cho sản phẩm, danh mục hay trang nội dung'}
            </p>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('robots')}
            className={`px-5 py-2.5 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'robots'
                ? 'border-black text-black'
                : 'border-transparent text-gray-500 hover:text-black'
            }`}
          >
            Robots.txt
          </button>
          <button
            onClick={() => setActiveTab('sitemap')}
            className={`px-5 py-2.5 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'sitemap'
                ? 'border-black text-black'
                : 'border-transparent text-gray-500 hover:text-black'
            }`}
          >
            Sitemap.xml
          </button>
          <button
            onClick={() => setActiveTab('metatags')}
            className={`px-5 py-2.5 text-sm font-semibold border-b-2 transition-all ${
              activeTab === 'metatags'
                ? 'border-black text-black'
                : 'border-transparent text-gray-500 hover:text-black'
            }`}
          >
            {isEn ? 'Meta Tags Manager' : 'Quản lý Meta Tags'}
          </button>
        </div>

        {activeTab !== 'metatags' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left Sidebar Info Card */}
            <div className="md:col-span-1 space-y-4">
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-4 border-b border-gray-50 bg-gray-50/50">
                  <h3 className="font-semibold text-zinc-900 flex items-center gap-2">
                    <Settings className="w-4 h-4" /> {isEn ? 'Files Option' : 'Tùy chọn Files'}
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
                      <span className="text-[10px] opacity-70">
                        {isEn
                          ? 'Configure crawler access permissions'
                          : 'Quy định quyền truy cập crawler'}
                      </span>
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
                      <span className="text-[10px] opacity-70">
                        {isEn ? 'Website path structure map' : 'Sơ đồ đường dẫn website'}
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              <div className="bg-gradient-to-br from-zinc-900 to-zinc-900 rounded-xl p-5 text-white shadow-lg">
                <h4 className="font-bold flex items-center gap-2 text-sm mb-2">
                  <FileText className="w-4 h-4" /> SEO Tips
                </h4>
                <p className="text-xs text-zinc-100 leading-relaxed mb-4">
                  {isEn
                    ? 'Correct Sitemap configuration helps Google find new products 2x faster.'
                    : 'Việc cấu hình Sitemap chính xác giúp Google tìm thấy các sản phẩm mới nhanh hơn gấp 2 lần.'}
                </p>
                <a
                  href={`/${activeTab === 'robots' ? 'robots.txt' : 'sitemap.xml'}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 text-[10px] font-bold bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full transition-colors"
                >
                  {isEn ? 'Live view' : 'Xem trực tiếp'} <ExternalLink size={10} />
                </a>
              </div>
            </div>

            {/* Code Editor */}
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
                        <AlertTriangle size={10} /> {isEn ? 'Syntax error' : 'Cú pháp lỗi'}
                      </span>
                    ) : content ? (
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded font-black flex items-center gap-1">
                        <CheckCircle size={10} /> {isEn ? 'Valid' : 'Hợp lệ'}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsLogOpen(true)}
                      className="p-2 text-gray-400 hover:text-black hover:bg-gray-100 rounded-lg transition-all"
                      title={isEn ? 'Audit Logs' : 'Lịch sử thay đổi'}
                    >
                      <History size={18} />
                    </button>
                    <button
                      onClick={() => fetchFile()}
                      className="p-2 text-gray-400 hover:text-black hover:bg-gray-100 rounded-lg transition-all"
                      title={isEn ? 'Refresh' : 'Làm mới'}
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
                      {isEn ? 'Save changes' : 'Lưu thay đổi'}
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
                    {content?.length || 0} {isEn ? 'Characters' : 'Ký tự'}
                  </span>
                </div>
              </div>

              {validationError && (
                <div className="p-4 bg-rose-50 border border-rose-100 rounded-lg flex gap-3 text-rose-800 text-xs font-semibold">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 animate-bounce" />
                  <div>
                    <strong>{isEn ? 'Syntax error detected:' : 'Lỗi cú pháp phát hiện:'}</strong>
                    <p className="mt-1 font-mono text-rose-700 font-bold">{validationError}</p>
                  </div>
                </div>
              )}

              <div className="p-4 bg-zinc-50 border border-zinc-100 rounded-lg flex gap-3">
                <div className="text-zinc-600">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="text-xs text-zinc-800 leading-relaxed">
                  <strong>{isEn ? 'Caution:' : 'Cẩn trọng:'}</strong>{' '}
                  {isEn
                    ? 'Incorrect robots.txt configuration can make the entire website disappear from Google search results. Make sure you understand what you are configuring.'
                    : 'Sửa robots.txt sai có thể khiến toàn bộ website biến mất khỏi kết quả tìm kiếm Google. Hãy chắc chắn bạn biết mình đang cấu hình điều gì.'}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Meta Tags Manager Tab */
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Header & Section Switchers */}
            <div className="p-5 border-b border-gray-100 bg-gray-50/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex gap-2 p-0.5 bg-gray-100 rounded-lg max-w-sm">
                {(['category', 'product', 'page'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setEntityType(type)}
                    className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
                      entityType === type
                        ? 'bg-white text-black shadow-sm'
                        : 'text-gray-500 hover:text-black'
                    }`}
                  >
                    {type === 'category'
                      ? isEn
                        ? 'Categories'
                        : 'Danh mục'
                      : type === 'product'
                        ? isEn
                          ? 'Products'
                          : 'Sản phẩm'
                        : isEn
                          ? 'CMS Pages'
                          : 'Trang CMS'}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isEn ? 'Search by title, slug...' : 'Tìm theo tên, đường dẫn...'}
                    className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-black w-60"
                  />
                </div>
                <button
                  onClick={fetchEntities}
                  className="p-2 border border-gray-200 hover:bg-gray-50 rounded-lg transition-all"
                  title={isEn ? 'Refresh' : 'Tải lại'}
                >
                  <RefreshCw size={16} className={loadingEntities ? 'animate-spin' : ''} />
                </button>
              </div>
            </div>

            {/* List Table */}
            <div className="overflow-x-auto">
              {loadingEntities ? (
                <div className="py-20 flex flex-col items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
                  <p className="text-sm text-gray-500 mt-2">
                    {isEn ? 'Loading list...' : 'Đang tải danh sách...'}
                  </p>
                </div>
              ) : filteredEntities.length === 0 ? (
                <div className="py-20 text-center text-gray-500">
                  {isEn ? 'No records found.' : 'Không tìm thấy kết quả nào.'}
                </div>
              ) : (
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50/50 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-3 text-left">
                        {isEn ? 'Title / Name' : 'Tiêu đề / Tên'}
                      </th>
                      <th className="px-6 py-3 text-left">Slug</th>
                      <th className="px-6 py-3 text-left">
                        {isEn ? 'SEO Status' : 'Trạng thái SEO'}
                      </th>
                      <th className="px-6 py-3 text-left">
                        {isEn ? 'Custom SEO Title' : 'Tiêu đề SEO tự chọn'}
                      </th>
                      <th className="px-6 py-3 text-right">{isEn ? 'Actions' : 'Thao tác'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {filteredEntities.map((entity) => {
                      const name = entity.name || entity.title || '';
                      const slug = entity.slug || '';
                      const override = seoOverrides[entity.id];
                      const isConfigured = !!override;

                      return (
                        <tr key={entity.id} className="hover:bg-gray-50/60">
                          <td className="px-6 py-4 font-medium text-gray-900">{name}</td>
                          <td className="px-6 py-4 font-mono text-xs text-gray-500">{slug}</td>
                          <td className="px-6 py-4">
                            {isConfigured ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                                {isEn ? 'Configured' : 'Đã cấu hình'}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-gray-50 text-gray-400 border border-gray-100">
                                {isEn ? 'Default' : 'Mặc định'}
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-500 max-w-xs truncate">
                            {override?.title || '-'}
                          </td>
                          <td className="px-6 py-4 text-right space-x-2">
                            <button
                              onClick={() => openSeoModal(entity)}
                              className="inline-flex items-center justify-center p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 transition-all"
                              title={isEn ? 'Configure SEO' : 'Cấu hình SEO'}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => deleteSeoOverride(entity.id)}
                              disabled={!isConfigured}
                              className="inline-flex items-center justify-center p-1.5 rounded-lg border border-gray-200 text-gray-300 disabled:opacity-40 hover:bg-rose-50 hover:text-rose-600 enabled:text-gray-600 transition-all"
                              title={isEn ? 'Delete override' : 'Khôi phục SEO'}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>

      {/* SEO Edit Modal */}
      {modalOpen && selectedEntity && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-gray-100 flex flex-col max-h-[85vh] overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {isEn ? 'Configure SEO Metadata' : 'Cấu hình Metadata SEO'}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  {isEn ? 'Entity:' : 'Thực thể:'}{' '}
                  <strong className="text-black">
                    {selectedEntity.name || selectedEntity.title}
                  </strong>{' '}
                  ({entityType})
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-black text-lg p-1.5 rounded-lg hover:bg-gray-50"
              >
                ✕
              </button>
            </div>

            {/* Modal Content Form */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {/* Meta Title */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Meta Title *
                </label>
                <input
                  type="text"
                  value={metaTitleInput}
                  onChange={(e) => setMetaTitleInput(e.target.value)}
                  placeholder={
                    isEn
                      ? 'e.g. Premium Running Shoes | TOAN Store'
                      : 'Ví dụ: Giày Chạy Bộ Nike Air Max | TOAN Store'
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-black"
                  required
                />
              </div>

              {/* Meta Description */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Meta Description *
                </label>
                <textarea
                  value={metaDescInput}
                  onChange={(e) => setMetaDescInput(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Enter custom description under 160 characters...'
                      : 'Nhập mô tả SEO dưới 160 ký tự giúp hấp dẫn click từ Google...'
                  }
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-black resize-none"
                  required
                />
              </div>

              {/* Keywords */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Keywords (comma separated)
                </label>
                <input
                  type="text"
                  value={metaKeywordsInput}
                  onChange={(e) => setMetaKeywordsInput(e.target.value)}
                  placeholder={
                    isEn
                      ? 'e.g. nike, running shoes, air max'
                      : 'Ví dụ: nike, giay chay bo, air max'
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-black"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Canonical URL */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Canonical URL
                  </label>
                  <input
                    type="url"
                    value={metaCanonicalInput}
                    onChange={(e) => setMetaCanonicalInput(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>

                {/* OpenGraph Image URL */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    OpenGraph Image URL
                  </label>
                  <input
                    type="text"
                    value={metaOgImageInput}
                    onChange={(e) => setMetaOgImageInput(e.target.value)}
                    placeholder={
                      isEn
                        ? 'Link to custom thumbnail image...'
                        : 'Đường dẫn ảnh đại diện khi share Facebook...'
                    }
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>

              {/* Structured Data JSON-LD */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <FileCode size={14} />{' '}
                  {isEn ? 'Structured Data (JSON-LD)' : 'Dữ liệu cấu trúc JSON-LD'}
                </label>
                <textarea
                  value={metaStructuredDataInput}
                  onChange={(e) => setMetaStructuredDataInput(e.target.value)}
                  placeholder='{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Custom Product Schema"
}'
                  rows={5}
                  className="w-full p-3 font-mono text-xs border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-black"
                />
                <p className="text-[10px] text-gray-400 mt-1">
                  {isEn
                    ? 'Custom JSON-LD schema blocks to inject in page header'
                    : 'Khai báo JSON hợp lệ để chèn Schema Schema.org tùy biến vào trang'}
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 border border-gray-200 hover:bg-gray-100 rounded-lg text-sm font-semibold text-gray-700"
              >
                {isEn ? 'Cancel' : 'Hủy'}
              </button>
              <button
                onClick={saveSeoOverride}
                disabled={savingMeta || !metaTitleInput || !metaDescInput}
                className="px-5 py-2 bg-black text-white hover:bg-gray-800 disabled:bg-gray-400 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm transition-all"
              >
                {savingMeta ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isEn ? 'Save SEO' : 'Lưu cấu hình'}
              </button>
            </div>
          </div>
        </div>
      )}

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
