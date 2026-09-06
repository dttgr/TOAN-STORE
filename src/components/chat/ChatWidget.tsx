'use client';

import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MessageSquare,
  X,
  Send,
  Loader2,
  Sparkles,
  Headphones,
  Mic,
  Ruler,
  Truck,
} from 'lucide-react';
import LiveSupportChat from './LiveSupportChat';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import Link from 'next/link';

import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePathname } from 'next/navigation';
import { toast } from 'react-hot-toast';

type ChatMode = 'ai' | 'live';

interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  data?: any;
  dataType?: 'products' | 'order' | 'intent_add_to_cart';
}

const ProductCard = ({ product }: { product: any }) => (
  <div className="flex flex-col bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
    <div className="relative aspect-square w-full overflow-hidden bg-gray-50">
      <img
        src={product.image_url}
        alt={product.name}
        className="w-full h-full object-cover transition-transform hover:scale-105"
      />
    </div>
    <div className="p-3 flex flex-col gap-1">
      <h4 className="text-xs font-bold text-gray-900 line-clamp-2 uppercase h-8">{product.name}</h4>
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium">
          {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
            product.price
          )}
        </span>
        {product.originalPrice > product.price && (
          <span className="text-[10px] text-gray-400 line-through">
            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
              product.originalPrice
            )}
          </span>
        )}
      </div>
      <Link
        href={product.link}
        className="mt-2 text-center py-1.5 bg-black text-white text-[10px] font-bold rounded-full uppercase hover:bg-gray-800 transition-colors"
      >
        Xem chi tiết
      </Link>
    </div>
  </div>
);

const OrderStatus = ({ order }: { order: any }) => {
  if (!order) return null;

  const orderNumber = order.order_number || order.orderNumber || order.id || 'N/A';
  const rawDate = order.placed_at || order.placedAt || order.created_at || order.createdAt;
  const formattedDate = (() => {
    if (!rawDate) return 'Vừa mới đặt';
    const dateObj = new Date(rawDate);
    return isNaN(dateObj.getTime()) ? 'Vừa mới đặt' : dateObj.toLocaleDateString('vi-VN');
  })();

  const rawPayment =
    order.payment_status ||
    order.paymentStatus ||
    order.payment_method ||
    order.paymentMethod ||
    'paid';
  const paymentText =
    rawPayment === 'paid' || rawPayment === 'confirmed' || rawPayment === 'payment_received'
      ? 'Đã thanh toán'
      : rawPayment === 'pending'
        ? 'Chờ thanh toán'
        : rawPayment === 'cod'
          ? 'COD (Thanh toán khi nhận hàng)'
          : String(rawPayment);

  const rawStatus = order.status || 'processing';
  const statusText =
    rawStatus === 'delivered' || rawStatus === 'completed'
      ? 'Đã giao hàng'
      : rawStatus === 'shipped'
        ? 'Đang vận chuyển'
        : rawStatus === 'confirmed' || rawStatus === 'processing'
          ? 'Đang xử lý'
          : rawStatus === 'cancelled'
            ? 'Đã hủy'
            : rawStatus === 'pending'
              ? 'Chờ xử lý'
              : String(rawStatus);

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col gap-3 shadow-xs text-left">
      <div className="flex justify-between items-start border-b border-gray-200 pb-2">
        <div>
          <p className="text-[10px] text-gray-500 uppercase font-bold">Mã đơn hàng</p>
          <p className="text-sm font-black text-black">#{orderNumber}</p>
        </div>
        <div
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
            rawStatus === 'delivered' || rawStatus === 'completed'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : rawStatus === 'cancelled'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}
        >
          {statusText}
        </div>
      </div>
      <div className="space-y-1">
        <p className="text-[10px] text-gray-500 uppercase font-bold">Tóm tắt đơn hàng</p>
        <div className="text-xs text-gray-700 space-y-1">
          <p>
            Tổng tiền:{' '}
            <span className="font-bold text-zinc-900">
              {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                Number(order.total || order.totalAmount || order.total_amount || 0)
              )}
            </span>
          </p>
          <p>
            Thanh toán: <span className="font-semibold text-zinc-800">{paymentText}</span>
          </p>
          <p>
            Ngày đặt: <span className="font-medium text-zinc-800">{formattedDate}</span>
          </p>
        </div>
      </div>
    </div>
  );
};

const IntentCard = ({
  product,
  intent,
  onConfirm,
}: {
  product: any;
  intent: any;
  onConfirm: (productId: number, quantity: number, size: string) => void;
}) => {
  const [selectedSize, setSelectedSize] = useState<string>(intent.size || '');
  const [isAdding, setIsAdding] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  const availableSizes = product.sizes ? product.sizes.split(',').map((s: string) => s.trim()) : [];

  const handleConfirm = async () => {
    if (!selectedSize) return;
    setIsAdding(true);
    await onConfirm(parseInt(product.id), intent.quantity || 1, selectedSize);
    setIsAdding(false);
    setIsAdded(true);
  };

  if (isAdded) {
    return (
      <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 flex flex-col items-center gap-2 text-center animate-in fade-in zoom-in duration-300">
        <div className="w-8 h-8 bg-zinc-100 text-zinc-600 rounded-full flex items-center justify-center">
          <Send size={16} className="rotate-[-45deg]" />
        </div>
        <p className="text-xs font-bold text-zinc-800">Đã thêm vào giỏ hàng!</p>
        <Link href="/cart" className="text-[10px] underline text-zinc-600 hover:text-zinc-800">
          Xem giỏ hàng ngay
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
      <div className="flex gap-3 p-3 bg-gray-50/50 border-b border-gray-100">
        <div className="w-12 h-12 bg-white rounded-md border border-gray-200 overflow-hidden flex-shrink-0">
          <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-bold text-gray-900 truncate">{product.name}</h4>
          <p className="text-[10px] text-gray-500">
            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
              product.price
            )}
          </p>
        </div>
      </div>
      <div className="p-3 space-y-3">
        {!intent.size && (
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-500 uppercase">Chọn Size</label>
            <div className="flex flex-wrap gap-1.5">
              {availableSizes.map((size: string) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`px-2.5 py-1 text-[10px] font-bold border rounded-md transition-all ${
                    selectedSize === size
                      ? 'bg-black text-white border-black'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        )}
        <button
          onClick={handleConfirm}
          disabled={!selectedSize || isAdding}
          className="w-full py-2 bg-black text-white text-xs font-bold rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {isAdding ? <Loader2 size={12} className="animate-spin" /> : 'Thêm vào giỏ hàng'}
          {!isAdding && intent.quantity > 1 && (
            <span className="bg-white/20 px-1.5 py-0.5 rounded text-[9px]">x{intent.quantity}</span>
          )}
        </button>
      </div>
    </div>
  );
};

export default function ChatWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [chatMode, setChatMode] = useState<ChatMode>('ai');
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { t } = useLanguage();
  const userId = user?.id ? parseInt(user.id.toString()) : undefined;
  const [messages, setMessages] = useState<Message[]>([]);

  // Sync welcome message translation when language changes
  useEffect(() => {
    setMessages((prev) => {
      const welcomeMsg = {
        id: 'welcome',
        role: 'model' as const,
        content: t.chat.welcome,
      };
      const hasWelcome = prev.some((m) => m.id === 'welcome');
      if (!hasWelcome) {
        return [welcomeMsg, ...prev];
      } else {
        return prev.map((m) => (m.id === 'welcome' ? welcomeMsg : m));
      }
    });
  }, [t.chat.welcome]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error('Trình duyệt không hỗ trợ Nhập giọng nói.');
      return;
    }
    try {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = 'vi-VN';
      recognition.interimResults = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputValue(transcript);
        }
      };

      recognition.start();
    } catch (err) {
      console.error(err);
      setIsListening(false);
    }
  };

  const handleQuickSend = (text: string) => {
    setInputValue(text);
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  if (pathname?.startsWith('/admin')) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const history = messages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const response = await fetch('/api/chat/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage.content,
          history: history,
        }),
      });

      const data = await response.json();
      const payload = data.data ?? data;

      if (payload.text) {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: 'model',
            content: payload.text,
            data: payload.data,
            dataType: payload.dataType,
          },
        ]);
      } else {
        throw new Error(data.error || data.message || 'Failed to get response');
      }
    } catch (error) {
      console.error('Chat error:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'model',
          content: 'Xin lỗi, tôi đang gặp sự cố kết nối. Vui lòng thử lại sau.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-36 md:bottom-24 right-4 md:right-6 w-[calc(100vw-2rem)] max-w-[340px] h-[480px] max-h-[calc(100vh-8rem)] bg-white rounded-3xl shadow-2xl border border-gray-100 flex flex-col z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="bg-black text-white p-3.5 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 bg-white/10 rounded-full flex items-center justify-center">
                  {chatMode === 'ai' ? (
                    <Sparkles size={16} className="text-zinc-400" />
                  ) : (
                    <Headphones size={16} className="text-zinc-400" />
                  )}
                </div>
                <div>
                  <h3 className="font-black text-xs tracking-tight">TOAN STORE ASSISTANT</h3>
                  <p className="text-[9px] text-gray-400 font-medium">{t.chat.online}</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-100 bg-white px-2">
              <button
                onClick={() => setChatMode('ai')}
                className={`flex-1 py-2 text-[10px] font-black uppercase tracking-wider transition-all ${
                  chatMode === 'ai'
                    ? 'text-black border-b-2 border-black'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Sparkles size={12} />
                  <span>{t.chat.aiSupport}</span>
                </div>
              </button>
              <button
                onClick={() => setChatMode('live')}
                className={`flex-1 py-2 text-[10px] font-black uppercase tracking-wider transition-all ${
                  chatMode === 'live'
                    ? 'text-black border-b-2 border-black'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Headphones size={12} />
                  <span>{t.chat.liveAgent}</span>
                </div>
              </button>
            </div>

            {/* Content */}
            {chatMode === 'ai' ? (
              <>
                {/* AI Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-gray-50/50 scrollbar-hide">
                  {messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      layout
                      initial={{ opacity: 0, y: 24, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: 'spring', damping: 15, stiffness: 180 }}
                      className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-[12.5px] leading-relaxed shadow-sm ${
                          msg.role === 'user'
                            ? 'bg-black text-white rounded-tr-none'
                            : 'bg-white border border-gray-100 text-gray-800 rounded-tl-none'
                        }`}
                      >
                        {msg.role === 'user' ? (
                          msg.content
                        ) : (
                          <div className="prose prose-sm prose-zinc max-w-none leading-relaxed prose-p:my-1 prose-ul:my-1 prose-li:my-0">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                          </div>
                        )}
                      </div>

                      {/* Data Rendering (Products/Order) */}
                      {msg.data &&
                        msg.dataType === 'products' &&
                        Array.isArray(msg.data) &&
                        msg.data.length > 0 && (
                          <div className="mt-3 w-full grid grid-cols-2 gap-2">
                            {msg.data.map((product: any, idx: number) => (
                              <ProductCard key={idx} product={product} />
                            ))}
                          </div>
                        )}

                      {msg.data && msg.dataType === 'order' && (
                        <div className="mt-3 w-[85%]">
                          <OrderStatus order={msg.data} />
                        </div>
                      )}

                      {msg.data && msg.dataType === 'intent_add_to_cart' && (
                        <div className="mt-3 w-[85%]">
                          <IntentCard
                            product={msg.data.product}
                            intent={msg.data.intent}
                            onConfirm={async (pid, qty, sz) => {
                              // Simply call the hook function
                              await addToCart(pid, qty, sz);
                            }}
                          />
                        </div>
                      )}
                    </motion.div>
                  ))}
                  {isLoading && (
                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 12, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className="flex justify-start"
                    >
                      <div className="bg-white border border-gray-100 px-4 py-3 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-3">
                        <div className="flex gap-1">
                          <motion.span
                            animate={{ opacity: [0.3, 1, 0.3] }}
                            transition={{ repeat: Infinity, duration: 1, delay: 0 }}
                            className="w-1.5 h-1.5 bg-black rounded-full"
                          />
                          <motion.span
                            animate={{ opacity: [0.3, 1, 0.3] }}
                            transition={{ repeat: Infinity, duration: 1, delay: 0.2 }}
                            className="w-1.5 h-1.5 bg-black rounded-full"
                          />
                          <motion.span
                            animate={{ opacity: [0.3, 1, 0.3] }}
                            transition={{ repeat: Infinity, duration: 1, delay: 0.4 }}
                            className="w-1.5 h-1.5 bg-black rounded-full"
                          />
                        </div>
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                          {t.chat.typing}
                        </span>
                      </div>
                    </motion.div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* AI Input & Quick Suggestion Chips */}
                <div className="p-4 bg-white border-t border-gray-100 space-y-2">
                  {/* Quick Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    <button
                      type="button"
                      onClick={() => handleQuickSend('Cho tôi xem mẫu giày chạy bộ hot nhất')}
                      className="px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-[10px] font-bold rounded-full whitespace-nowrap transition-colors inline-flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3 text-zinc-900" /> Giày hot nhất
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickSend('Tư vấn size giày cho tôi: Chân dài 25.5cm')}
                      className="px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-[10px] font-bold rounded-full whitespace-nowrap transition-colors inline-flex items-center gap-1"
                    >
                      <Ruler className="w-3 h-3 text-zinc-900" /> Tính size chân
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickSend('Tôi muốn tra cứu tình trạng đơn hàng')}
                      className="px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-[10px] font-bold rounded-full whitespace-nowrap transition-colors inline-flex items-center gap-1"
                    >
                      <Truck className="w-3 h-3 text-zinc-900" /> Tra cứu đơn
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="relative flex items-center">
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      placeholder={t.chat.placeholder}
                      className="w-full pl-4 pr-20 py-3 bg-gray-100 border-none rounded-2xl focus:ring-2 focus:ring-black/5 text-sm font-medium placeholder:text-gray-400 transition-all"
                      disabled={isLoading}
                    />
                    <div className="absolute right-2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleVoiceInput}
                        className={`p-1.5 rounded-xl transition-all ${isListening ? 'bg-rose-500 text-white animate-pulse' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'}`}
                        title="Nói để nhập câu hỏi"
                      >
                        <Mic size={14} />
                      </button>
                      <button
                        type="submit"
                        disabled={!inputValue.trim() || isLoading}
                        className="p-1.5 bg-black text-white rounded-xl hover:bg-gray-800 disabled:opacity-20 disabled:grayscale transition-all"
                      >
                        <Send size={14} />
                      </button>
                    </div>
                  </form>
                  <p className="text-center text-[8px] text-gray-400 mt-1 font-medium uppercase tracking-tighter">
                    {t.chat.powered}
                  </p>
                </div>
              </>
            ) : (
              <div className="flex-1 overflow-hidden">
                <LiveSupportChat userId={userId} guestEmail={undefined} guestName={undefined} />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-20 md:bottom-6 right-6 w-16 h-16 bg-black text-white rounded-full shadow-2xl flex items-center justify-center z-50 hover:bg-gray-900 transition-all group"
      >
        <div className="absolute inset-0 bg-black rounded-full animate-ping opacity-20 group-hover:hidden" />
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
            >
              <X size={28} />
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
            >
              <MessageSquare size={28} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </>
  );
}
