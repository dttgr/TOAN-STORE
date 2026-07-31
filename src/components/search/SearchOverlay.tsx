'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Loader2, ArrowRight, Mic, Clock, Camera, Sparkles } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  addRecentSearch,
  clearRecentSearches,
  readRecentSearches,
  removeRecentSearch,
} from '@/lib/search/recent-searches';

interface SearchResult {
  id: number;
  name: string;
  slug: string;
  category_name: string;
  price_cache: number;
  msrp_price: number;
  current_price: number;
  image_url: string;
  is_new_arrival: boolean;
  _highlightResult?: any;
}

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
  const { t, language } = useLanguage();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [visualSearchImage, setVisualSearchImage] = useState<string | null>(null);
  const [visualResults, setVisualResults] = useState<any[]>([]);
  const [isVisualLoading, setIsVisualLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const router = useRouter();
  const popularTerms = ['Air Force 1', 'Jordan', 'Air Max', 'Dunk', 'Running'];

  // Voice Search — chỉ kiểm tra browser support, không tạo instance trước
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSpeechSupported(true);
    }
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const startNewRecognition = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return null;
    // Tạo instance MỚI mỗi lần click để browser đọc lại trạng thái quyền micro hiện tại
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'en' ? 'en-US' : 'vi-VN';
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join('');
      setQuery(transcript);
    };

    recognition.onend = () => setIsListening(false);
    recognition.onerror = (e: any) => {
      setIsListening(false);
      console.error('Speech recognition error:', e.error);
      if (e.error === 'not-allowed') {
        toast.error(t.search.voice_err_mic);
      } else if (e.error === 'service-not-allowed') {
        toast.error(t.search.voice_err_service);
      } else if (e.error === 'no-speech') {
        // Không cần báo lỗi — kết thúc tự động
      } else {
        toast.error(`${t.common.error}: ${e.error}`);
      }
    };
    return recognition;
  };

  const toggleVoiceSearch = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      const recognition = startNewRecognition();
      if (!recognition) return;
      recognitionRef.current = recognition;
      setQuery('');
      try {
        recognition.start();
        setIsListening(true);
      } catch (err) {
        setIsListening(false);
        console.error('Failed to start recognition:', err);
      }
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      setVisualSearchImage(base64String);
      setIsVisualLoading(true);
      setVisualResults([]);
      setQuery('');

      try {
        const res = await fetch('/api/products/search/visual', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64String }),
        });

        const data = await res.json();
        if (data.success) {
          setVisualResults(data.data);
        } else {
          alert(data.message || t.common.error);
          setVisualSearchImage(null);
        }
      } catch (error) {
        console.error('Visual search failed:', error);
        setVisualSearchImage(null);
      } finally {
        setIsVisualLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearVisualSearch = () => {
    setVisualSearchImage(null);
    setVisualResults([]);
    setIsVisualLoading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setRecentSearches(readRecentSearches());
      setTimeout(() => inputRef.current?.focus(), 100);
      if (typeof window !== 'undefined') {
        setIsDarkMode(document.documentElement.classList.contains('dark'));
      }
    } else {
      document.body.style.overflow = 'auto';
      setQuery('');
      setResults([]);
      setVisualSearchImage(null);
      setVisualResults([]);
      setIsVisualLoading(false);
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isOpen]);

  const [selectedIndex, setSelectedIndex] = useState<number>(-1);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (!results.length) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(results.length - 1, prev + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(-1, prev - 1));
      } else if (e.key === 'Enter' && selectedIndex >= 0 && results[selectedIndex]) {
        e.preventDefault();
        router.push(`/products/${results[selectedIndex].slug}`);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, results, selectedIndex, router]);

  useEffect(() => {
    setSelectedIndex(-1);
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/products/search?q=${encodeURIComponent(query)}&limit=8`);
        const data = await res.json();
        if (data.success) {
          setResults(data.data.products);
        }
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setRecentSearches(addRecentSearch(query));
      router.push(`/search?q=${encodeURIComponent(query)}`);
      onClose();
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[100] bg-white dark:bg-black text-foreground overflow-y-auto"
        >
          <div className="max-w-[1440px] mx-auto px-4 md:px-12 py-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <Link href="/" onClick={onClose} className="hover:opacity-70 transition-opacity">
                <svg
                  className="h-10 w-20 text-black dark:text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fill="currentColor"
                    fillRule="evenodd"
                    d="M21 8.719L7.836 14.303C6.74 14.768 5.818 15 5.075 15c-.836 0-1.445-.295-1.819-.884-.485-.76-.273-1.982.559-3.272.494-.754 1.122-1.446 1.734-2.108-.144.234-1.415 2.349-.025 3.345.275.2.666.298 1.147.298.386 0 .829-.063 1.316-.19L21 8.719z"
                    clipRule="evenodd"
                  />
                </svg>
              </Link>

              <div className="flex-1 max-w-2xl mx-auto px-4">
                <form onSubmit={handleSearch} className="relative group" suppressHydrationWarning>
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                    <Search className="w-5 h-5 text-gray-400 group-focus-within:text-black dark:group-focus-within:text-white transition-colors" />
                  </div>
                  <input
                    ref={inputRef}
                    suppressHydrationWarning
                    type="text"
                    className="w-full bg-gray-100 dark:bg-zinc-900 border-none text-black dark:text-white rounded-full py-3.5 pl-12 pr-20 sm:pr-28 text-lg focus:ring-0 placeholder:text-gray-400 dark:placeholder:text-zinc-500 outline-none hover:bg-gray-200 dark:hover:bg-zinc-800 transition-colors"
                    placeholder={t.search.placeholder}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      if (visualSearchImage) clearVisualSearch();
                    }}
                  />
                  <div className="absolute inset-y-0 right-4 flex items-center gap-1">
                    {isLoading && <Loader2 className="w-5 h-5 animate-spin text-gray-400" />}
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        className="p-1.5 hover:bg-gray-200 dark:hover:bg-zinc-800 rounded-full transition-colors"
                        title={t.search.clear_all}
                      >
                        <X className="w-5 h-5 text-gray-500 dark:text-zinc-400" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-1.5 hover:bg-gray-200 dark:hover:bg-zinc-800 text-gray-400 dark:text-zinc-500 hover:text-black dark:hover:text-white rounded-full transition-colors"
                      title={t.search.visual_search}
                    >
                      <Camera className="w-5 h-5" />
                    </button>
                    <input
                      ref={fileInputRef}
                      suppressHydrationWarning
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={toggleVoiceSearch}
                        className={`p-1.5 rounded-full transition-all ${
                          isListening
                            ? 'bg-zinc-100 text-zinc-600 animate-pulse'
                            : 'hover:bg-gray-200 dark:hover:bg-zinc-800 text-gray-400 dark:text-zinc-500 hover:text-black dark:hover:text-white'
                        }`}
                        title={isListening ? t.search.voice_listening : t.search.voice_search}
                      >
                        <Mic className={`w-5 h-5 ${isListening ? 'text-zinc-600' : ''}`} />
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 dark:hover:bg-zinc-900 rounded-full transition-colors text-black dark:text-white"
              >
                <span className="text-sm font-medium pr-2">{t.search.close}</span>
                <X className="w-6 h-6 inline-block" />
              </button>
            </div>

            {/* Content */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mt-4">
              {/* Suggestions */}
              <div className="lg:col-span-3">
                {recentSearches.length > 0 && (
                  <div className="mb-8">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h3 className="text-gray-400 dark:text-zinc-500 text-sm font-medium uppercase tracking-wider">
                        {t.search.recent}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          clearRecentSearches();
                          setRecentSearches([]);
                        }}
                        className="text-xs font-bold uppercase text-gray-400 dark:text-zinc-500 hover:text-black dark:hover:text-white"
                        title={t.search.clear_all}
                      >
                        {t.search.clear_all}
                      </button>
                    </div>
                    <ul className="space-y-3">
                      {recentSearches.map((term) => (
                        <li key={term} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setQuery(term)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left text-lg font-medium text-black dark:text-white hover:text-gray-500 dark:hover:text-zinc-400 transition-colors"
                          >
                            <Clock className="h-4 w-4 shrink-0 text-gray-400" />
                            <span className="truncate">{term}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRecentSearches(removeRecentSearch(term))}
                            className="rounded-full p-1 text-gray-300 dark:text-zinc-600 hover:bg-gray-100 dark:hover:bg-zinc-800 hover:text-black dark:hover:text-white"
                            aria-label={t.search.clear_item_label.replace('{term}', term)}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <h3 className="text-gray-400 dark:text-zinc-500 text-sm font-medium mb-4 uppercase tracking-wider">
                  {t.search.popular}
                </h3>
                <ul className="space-y-4">
                  {popularTerms.map((term) => (
                    <li key={term}>
                      <button
                        onClick={() => setQuery(term)}
                        className="text-xl font-medium hover:text-gray-500 dark:hover:text-zinc-400 transition-colors text-black dark:text-white"
                      >
                        {term}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Results */}
              <div className="lg:col-span-9">
                {visualSearchImage ? (
                  <>
                    <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 rounded-xl">
                      <div className="flex items-center gap-4">
                        <div className="relative w-20 h-20 rounded-lg overflow-hidden border-2 border-white dark:border-zinc-800 shadow-md bg-white dark:bg-zinc-950 flex-shrink-0">
                          <Image
                            src={visualSearchImage}
                            alt="Uploaded preview"
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-semibold text-base text-zinc-900 dark:text-white flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-black dark:text-white animate-pulse" />
                            {t.search.visual_search}
                          </p>
                          <p className="text-sm text-zinc-500">
                            {isVisualLoading
                              ? t.search.visual_analyzing
                              : t.search.results_found.replace(
                                  '{count}',
                                  String(visualResults.length)
                                )}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearVisualSearch}
                        className="self-start sm:self-center text-xs font-bold text-zinc-500 dark:text-zinc-400 hover:text-black dark:hover:text-white px-4 py-2 hover:bg-zinc-200/80 dark:hover:bg-zinc-800 rounded-full transition-all border border-zinc-200 dark:border-zinc-800"
                      >
                        {t.search.visual_cancel}
                      </button>
                    </div>

                    {isVisualLoading ? (
                      <div className="flex flex-col items-center justify-center py-20 text-center">
                        <Loader2 className="w-10 h-10 animate-spin text-black dark:text-white mb-4" />
                        <h3 className="text-lg font-semibold text-zinc-950 dark:text-white mb-1">
                          {t.search.visual_analyzing}
                        </h3>
                        <p className="text-sm text-zinc-500 max-w-sm">
                          {t.search.visual_analyzing_desc}
                        </p>
                      </div>
                    ) : (
                      <>
                        {visualResults.length > 0 ? (
                          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                            {visualResults.map((product) => (
                              <Link
                                key={product.id}
                                href={`/products/${product.slug || product.id}`}
                                onClick={onClose}
                                className="group block relative"
                              >
                                <div className="relative aspect-square bg-gray-100 dark:bg-zinc-900 rounded-sm overflow-hidden mb-3">
                                  <Image
                                    src={product.primaryImage || '/images/placeholder.png'}
                                    alt={product.name}
                                    fill
                                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                                  />
                                  <div className="absolute top-2 right-2">
                                    <span className="bg-black dark:bg-white text-white dark:text-black text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
                                      <Sparkles className="w-3 h-3 text-white dark:text-black" />
                                      {t.search.match_pct.replace(
                                        '{score}',
                                        String(Math.round(product.matchScore))
                                      )}
                                    </span>
                                  </div>
                                </div>
                                <h4 className="font-medium text-sm text-black dark:text-white line-clamp-1 group-hover:underline decoration-1 underline-offset-4">
                                  {product.name}
                                </h4>
                                <p className="text-sm text-gray-500 dark:text-zinc-400">
                                  {product.categoryName}
                                </p>
                                <p className="font-medium text-sm text-black dark:text-white mt-1">
                                  {formatPrice(product.priceCache || 0)}
                                </p>
                                {product.matchReason && (
                                  <p className="mt-2 text-xs text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-900 p-2 rounded border border-zinc-200 dark:border-zinc-800 line-clamp-2">
                                    {product.matchReason}
                                  </p>
                                )}
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center py-20 text-center">
                            <div className="w-16 h-16 bg-gray-100 dark:bg-zinc-900 rounded-full flex items-center justify-center mb-4">
                              <Sparkles className="w-8 h-8 text-gray-400 dark:text-zinc-500" />
                            </div>
                            <h3 className="text-lg font-semibold text-black dark:text-white mb-2">
                              {t.search.visual_no_results}
                            </h3>
                            <p className="text-gray-500 dark:text-zinc-400 max-w-sm">
                              {t.search.visual_no_results_desc}
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </>
                ) : query.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-gray-400 dark:text-zinc-500 text-sm font-medium uppercase tracking-wider">
                        {results.length > 0
                          ? `${t.search.results.replace('{count}', String(results.length)).replace(' for "{query}"', '').replace(' kết quả cho "{query}"', '')} "${query}"`
                          : `${t.search.no_results} "${query}"`}
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                      {results.map((product) => (
                        <Link
                          key={product.id}
                          href={`/products/${product.slug || product.id}`}
                          onClick={() => {
                            setRecentSearches(addRecentSearch(query));
                            onClose();
                          }}
                          className="group"
                        >
                          <div className="relative aspect-square bg-gray-100 dark:bg-zinc-900 rounded-sm overflow-hidden mb-3">
                            <Image
                              src={product.image_url}
                              alt={product.name}
                              fill
                              className="object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            {/* Badges */}
                            <div className="absolute top-2 left-2 flex flex-col gap-1">
                              {product.is_new_arrival && (
                                <span className="bg-white dark:bg-black text-black dark:text-white text-[10px] font-bold px-2 py-1 uppercase tracking-tighter">
                                  {t.search.is_new}
                                </span>
                              )}
                              {product.price_cache > 0 &&
                                product.msrp_price > 0 &&
                                product.price_cache < product.msrp_price && (
                                  <span className="bg-[#E50010] text-white text-[10px] font-bold px-2 py-1 uppercase tracking-tighter">
                                    {t.search.is_discount.replace(
                                      '{pct}',
                                      String(
                                        Math.round(
                                          (1 - product.price_cache / product.msrp_price) * 100
                                        )
                                      )
                                    )}
                                  </span>
                                )}
                            </div>
                          </div>
                          <h4 className="font-medium text-sm text-black dark:text-white line-clamp-1 group-hover:underline decoration-1 underline-offset-4">
                            {product.name}
                          </h4>
                          <p className="text-sm text-gray-500 dark:text-zinc-400">
                            {product.category_name}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <p className="font-medium text-sm text-black dark:text-white">
                              {formatPrice(product.current_price)}
                            </p>
                            {product.price_cache > 0 &&
                              product.msrp_price > 0 &&
                              product.price_cache < product.msrp_price && (
                                <p className="text-sm text-gray-500 dark:text-zinc-500 line-through">
                                  {formatPrice(product.msrp_price)}
                                </p>
                              )}
                          </div>
                        </Link>
                      ))}
                    </div>

                    {results.length > 0 && (
                      <Link
                        href={`/search?q=${encodeURIComponent(query)}`}
                        onClick={() => {
                          setRecentSearches(addRecentSearch(query));
                          onClose();
                        }}
                        className="inline-flex items-center gap-2 mt-8 py-3 px-6 bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-zinc-100 transition-colors font-medium text-sm"
                      >
                        {t.search.all_results.replace('{query}', query)}
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-zinc-900 rounded-full flex items-center justify-center mb-4">
                      <Search className="w-8 h-8 text-gray-400 dark:text-zinc-500" />
                    </div>
                    <h3 className="text-xl font-medium mb-2 text-black dark:text-white">
                      {t.search.enter_keywords}
                    </h3>
                    <p className="text-gray-500 dark:text-zinc-400 mb-4">{t.search.start_typing}</p>
                    {speechSupported && (
                      <button
                        onClick={toggleVoiceSearch}
                        className={`inline-flex items-center gap-2 px-6 py-3 rounded-full font-bold text-sm transition-all shadow-sm ${
                          isListening
                            ? 'bg-zinc-500 text-white animate-pulse scale-105 shadow-zinc-200'
                            : 'bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-zinc-100'
                        }`}
                      >
                        <Mic size={16} className={isListening ? 'animate-bounce' : ''} />
                        {isListening ? t.search.voice_listening_desc : t.search.voice_search}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
