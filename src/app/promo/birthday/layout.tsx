import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Ưu đãi sinh nhật - TOAN Store',
  description:
    'Nhận quà tặng đặc biệt nhân dịp sinh nhật của bạn từ TOAN Store. Giảm giá lên đến 20% và nhiều phần quà hấp dẫn khác.',
  openGraph: {
    title: 'Ưu đãi sinh nhật - TOAN Store',
    description: 'Nhận quà tặng đặc biệt nhân dịp sinh nhật của bạn từ TOAN Store.',
    images: [
      'https://images.unsplash.com/photo-1513151233558-d860c5398176?w=1200&h=630&fit=crop&q=80',
    ],
  },
};

export default function BirthdayLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
