import Link from 'next/link';

export const metadata = {
  title: 'Offline | TOAN Store',
  description: 'Bạn đang ngoại tuyến. Vui lòng kiểm tra lại kết nối mạng của bạn.',
};

export default function OfflinePage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <div className="w-20 h-20 bg-gray-100 dark:bg-zinc-800 rounded-full flex items-center justify-center mb-6 text-gray-500 dark:text-gray-400">
        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 4.243a9 9 0 01-12.728 0m0 0l2.829-2.829m-2.829 2.829L3 3m3.536 5.464a5 5 0 017.072 0"
          />
        </svg>
      </div>

      <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-2">
        Bạn đang Ngoại Tuyến
      </h1>
      <p className="text-gray-600 dark:text-gray-400 max-w-md mb-8">
        Không có kết nối Internet. Vui lòng kiểm tra lại Wi-Fi hoặc dữ liệu di động của bạn và thử
        lại.
      </p>

      <div className="flex flex-col sm:flex-row gap-4">
        <button
          onClick={() => typeof window !== 'undefined' && window.location.reload()}
          className="px-6 py-3 bg-black dark:bg-white text-white dark:text-black font-semibold rounded-full hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors"
        >
          Thử Lại
        </button>
        <Link
          href="/"
          className="px-6 py-3 bg-gray-100 dark:bg-zinc-800 text-gray-900 dark:text-white font-semibold rounded-full hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors"
        >
          Trang Chủ
        </Link>
      </div>
    </div>
  );
}
