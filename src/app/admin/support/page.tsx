'use client';

import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Clock,
  CheckCircle2,
  User,
  Loader2,
  ArrowRight,
  Search,
  RefreshCw,
} from 'lucide-react';
import { formatDateTime } from '@/lib/utils/date-utils';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';

interface SupportChat {
  id: number;
  user_email?: string;
  user_first_name?: string;
  user_last_name?: string;
  guest_email?: string;
  guest_name?: string;
  status: 'waiting' | 'active' | 'resolved' | 'closed';
  last_message?: string;
  last_message_at: string;
  unread_count: number;
  admin_last_name?: string;
  first_response_at?: string;
}

export default function AdminSupportPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [chats, setChats] = useState<SupportChat[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    loadChats();
    const interval = setInterval(loadChats, 10000); // Poll every 10 seconds
    return () => clearInterval(interval);
  }, [filter, debouncedSearch]);

  const loadChats = async () => {
    setRefreshing(true);
    try {
      let url = `/api/admin/support/chats?status=${filter === 'all' ? '' : filter}`;
      if (debouncedSearch) {
        url += `&search=${encodeURIComponent(debouncedSearch)}`;
      }

      const response = await fetch(url, { cache: 'no-store' });
      const data = await response.json();
      if (data.success && data.data?.chats) {
        setChats(data.data.chats);
      } else {
        setChats([]);
      }
    } catch (error) {
      console.error('Failed to load chats:', error);
      setChats([]); // Ensure chats is always an array
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      waiting: {
        color: 'bg-amber-50 text-amber-700 border border-amber-100/60',
        icon: Clock,
        label: 'Chờ',
      },
      active: {
        color: 'bg-sky-50 text-sky-700 border border-sky-100/60',
        icon: MessageSquare,
        label: 'Đang chat',
      },
      resolved: {
        color: 'bg-emerald-50 text-emerald-700 border border-emerald-100/60',
        icon: CheckCircle2,
        label: 'Đã giải quyết',
      },
      closed: {
        color: 'bg-zinc-100 text-zinc-600 border border-zinc-200/60',
        icon: CheckCircle2,
        label: 'Đã đóng',
      },
    };

    const badge = badges[status as keyof typeof badges] || badges.waiting;
    const Icon = badge.icon;

    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${badge.color}`}
      >
        <Icon size={12} />
        {badge.label}
      </span>
    );
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 flex items-center gap-2">
              <MessageSquare className="w-8 h-8 text-zinc-500" />
              {isEn ? 'Support Chats' : 'Hỗ trợ khách hàng (Support Chats)'}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {isEn
                ? 'Manage customer support chat sessions'
                : 'Quản lý các cuộc trò chuyện và tư vấn hỗ trợ khách hàng trực tuyến.'}
            </p>
          </div>
          <button
            onClick={() => loadChats()}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-700 text-white rounded-xl transition-all font-semibold text-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex gap-2 flex-wrap">
            {['all', 'waiting', 'active', 'resolved'].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                  filter === status
                    ? 'bg-black text-white shadow-sm'
                    : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-900 shadow-2xs'
                }`}
              >
                {status === 'all'
                  ? isEn
                    ? 'All'
                    : 'Tất cả'
                  : status === 'waiting'
                    ? isEn
                      ? 'Pending'
                      : 'Chờ'
                    : status === 'active'
                      ? isEn
                        ? 'Active'
                        : 'Đang chat'
                      : isEn
                        ? 'Resolved'
                        : 'Đã giải quyết'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-80">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isEn ? 'Search customers (name, email...)' : 'Tìm khách hàng (tên, email...)'
                }
                className="w-full pl-10 pr-4 py-2 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-black focus:border-black"
              />
            </div>
            <button
              onClick={loadChats}
              className="p-2.5 bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border border-zinc-200 rounded-lg transition-colors"
              title={isEn ? 'Refresh' : 'Làm mới'}
            >
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {loading && chats.length === 0 ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
          </div>
        ) : chats.length === 0 ? (
          <div className="text-center py-12 text-zinc-500 bg-white border border-zinc-100 rounded-3xl">
            {isEn ? 'No chats found.' : 'Chưa có cuộc trò chuyện nào.'}
          </div>
        ) : (
          <div className="bg-white border border-zinc-100 rounded-3xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-zinc-100">
                <thead className="bg-zinc-50/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      {isEn ? 'Customer' : 'Khách hàng'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      {isEn ? 'Last Message' : 'Tin nhắn cuối'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      {isEn ? 'Status' : 'Trạng thái'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      {isEn ? 'Time' : 'Thời gian'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      {isEn ? 'First Response' : 'Phản hồi đầu'}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      {isEn ? 'Actions' : 'Hành động'}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-zinc-100">
                  {chats.map((chat) => (
                    <tr key={chat.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center">
                            <User size={20} className="text-zinc-500" />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-zinc-900">
                              {chat.user_first_name
                                ? `${chat.user_first_name} ${chat.user_last_name}`
                                : chat.guest_name ||
                                  (isEn ? `Guest #${chat.id}` : `Khách #${chat.id}`)}
                            </div>
                            <div className="text-sm text-zinc-500">
                              {chat.user_email ||
                                chat.guest_email ||
                                (isEn ? 'Anonymous' : 'Ẩn danh (Không có email)')}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-zinc-900 truncate max-w-xs">
                          {chat.last_message || (isEn ? 'No messages' : 'Chưa có tin nhắn')}
                        </div>
                        {chat.unread_count > 0 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-zinc-100 text-zinc-800 mt-1">
                            {chat.unread_count} {isEn ? 'new messages' : 'tin nhắn mới'}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(chat.status)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500">
                        {formatDateTime(chat.last_message_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500">
                        {chat.first_response_at ? (
                          <div className="flex flex-col">
                            <span className="text-zinc-600 font-medium">
                              {isEn ? 'Responded' : 'Đã phản hồi'}
                            </span>
                            <span className="text-[10px]">
                              {formatDateTime(chat.first_response_at)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-zinc-500 animate-pulse font-medium">
                            {isEn ? 'Unresponded' : 'Chưa phản hồi'}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Link
                          href={`/admin/support/${chat.id}`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 hover:bg-black hover:text-white transition-colors"
                          title={isEn ? 'View Detail' : 'Xem chi tiết'}
                        >
                          <ArrowRight size={16} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
