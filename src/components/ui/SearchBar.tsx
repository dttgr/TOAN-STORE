'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Loader2, Mic } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import Image from 'next/image';
import { useLanguage } from '@/contexts/LanguageContext';

interface SearchResult {
  id: number;
  name: string;
  slug: string;
  category: string;
  price_cache: number;
  msrp_price?: number;
  image_url: string;
}

export default function SearchBar() {
  const { t, language } = useLanguage();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const router = useRouter();

  // Voice Search — chỉ kiểm tra xem browser có hỗ trợ không
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSpeechSupported(true);
    }
  }, []);

  const startNewRecognition = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return null;
    // Tạo instance MỚI mỗi lần để trình duyệt kiểm tra lại quyền micro hiện tại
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
        toast.error(
          `${language === 'en' ? 'Speech error' : 'Lỗi nhận diện giọng nói'}: ${e.error}`
        );
      }
    };
    return recognition;
  };

  const toggleVoiceSearch = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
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

  // Debounce search
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/products/search?q=${encodeURIComponent(query)}&limit=5`);
        const data = await response.json();
        if (data.success) {
          setResults(data.data.products);
          setIsOpen(true);
        }
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 2) {
      router.push(`/search?q=${encodeURIComponent(query)}`);
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const formatPrice = (price: number | undefined | null) => {
    if (!price || typeof price !== 'number') return '0 ₫';
    return (
      price.toLocaleString('vi-VN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }) + ' ₫'
    );
  };

  return (
    <div ref={searchRef} className="relative w-full max-w-2xl">
      <form onSubmit={handleSubmit} className="relative" suppressHydrationWarning>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            ref={inputRef}
            suppressHydrationWarning
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => query.length >= 2 && results.length > 0 && setIsOpen(true)}
            placeholder={isListening ? t.search.voice_listening : t.search.placeholder}
            className={`w-full pl-10 pr-20 py-2 ${
              isListening
                ? 'bg-zinc-50 dark:bg-zinc-900 text-black dark:text-white border border-zinc-400'
                : 'bg-gray-100 dark:bg-zinc-900 text-black dark:text-white border-none hover:bg-gray-200 dark:hover:bg-zinc-800'
            } rounded-full focus:outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-zinc-500`}
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {(isLoading && (
              <div className="p-1">
                <Loader2 className="animate-spin text-gray-400" size={18} />
              </div>
            )) ||
              (query && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <X size={18} />
                </button>
              ))}
            {speechSupported && (
              <button
                type="button"
                onClick={toggleVoiceSearch}
                className={`p-2 rounded-full transition-all ${
                  isListening
                    ? 'bg-zinc-500 text-white animate-pulse'
                    : 'text-gray-400 hover:text-black hover:bg-gray-100 dark:hover:bg-zinc-800'
                }`}
                title={
                  isListening
                    ? language === 'en'
                      ? 'Stop listening'
                      : 'Dừng nghe'
                    : t.search.voice_search
                }
              >
                <Mic size={18} />
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Search Results Dropdown */}
      {isOpen && results.length > 0 && (
        <div className="absolute top-full mt-2 w-full bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
          <div className="p-2">
            {results.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.slug || product.id}`}
                onClick={() => {
                  setIsOpen(false);
                  setQuery('');
                }}
                className="flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-zinc-900 rounded-lg transition-colors"
              >
                <div className="relative w-16 h-16 flex-shrink-0 bg-gray-100 dark:bg-zinc-900 rounded">
                  <Image
                    src={product.image_url}
                    alt={product.name}
                    fill
                    className="object-cover rounded"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-sm text-gray-900 dark:text-white line-clamp-1">
                    {product.name}
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-zinc-400">{product.category}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {product.msrp_price &&
                    product.price_cache &&
                    product.price_cache < product.msrp_price ? (
                      <>
                        <span className="text-sm font-semibold text-[#e01f3d]">
                          {formatPrice(product.price_cache)}
                        </span>
                        <span className="text-xs text-gray-400 line-through">
                          {formatPrice(product.msrp_price)}
                        </span>
                      </>
                    ) : (
                      <span className="text-sm font-semibold text-gray-900 dark:text-white">
                        {formatPrice(product.msrp_price || product.price_cache)}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
          {results.length >= 5 && (
            <div className="border-t border-gray-100 dark:border-zinc-800 p-3">
              <Link
                href={`/search?q=${encodeURIComponent(query)}`}
                onClick={() => setIsOpen(false)}
                className="text-sm text-center block text-zinc-600 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 font-medium"
              >
                {t.search.all_results
                  ? t.search.all_results.replace('{query}', query)
                  : `Xem tất cả kết quả cho "${query}"`}
              </Link>
            </div>
          )}
        </div>
      )}

      {/* No Results */}
      {isOpen && !isLoading && query.length >= 2 && results.length === 0 && (
        <div className="absolute top-full mt-2 w-full bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-lg shadow-lg z-50 p-4 text-center">
          <p className="text-gray-500 dark:text-zinc-400">
            {t.search.no_results_for
              ? t.search.no_results_for.replace('{query}', query)
              : `Không tìm thấy sản phẩm nào cho "${query}"`}
          </p>
        </div>
      )}
    </div>
  );
}
