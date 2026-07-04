'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { toast } from 'react-hot-toast';
import { ShieldCheck, Smartphone, ChevronRight, Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function AdminSecurityPage() {
  const router = useRouter();
  const [setupData, setSetupData] = useState<{
    qrCode: string;
    secret: string;
  } | null>(null);
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [current2FA, setCurrent2FA] = useState<{ enabled: boolean; type: string } | null>(null);

  useEffect(() => {
    fetchCurrent2FAStatus();
  }, []);

  const fetchCurrent2FAStatus = async () => {
    try {
      const res = await fetch('/api/admin/staff/me'); // I should create this endpoint or use logic to get my info
      const data = await res.json();
      if (data.success) {
        setCurrent2FA({
          enabled: data.data.twoFactorEnabled === 1,
          type: data.data.twoFactorType,
        });
      }
    } catch (err) {
      console.error('Error fetching 2FA status:', err);
    }
  };

  const handleStartSetup = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/2fa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate' }),
      });
      const data = await res.json();
      if (data.success) {
        setSetupData(data.data);
      } else {
        toast.error(data.error || data.message || 'Lỗi khi bắt đầu thiết lập');
      }
    } catch (err) {
      console.error('Error starting setup:', err);
      toast.error('Lỗi kết nối');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSetup = async () => {
    if (!token || token.length !== 6) {
      toast.error('Vui lòng nhập mã 6 chữ số');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/2fa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'enable', otp: token, secret: setupData?.secret }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Kích hoạt 2FA thành công. Vui lòng đăng nhập lại.');
        setSetupData(null);
        setToken('');
        router.push('/admin/login');
      } else {
        toast.error(data.error || data.message || 'Xác thực thất bại');
      }
    } catch (err) {
      console.error('Error confirming setup:', err);
      toast.error('Lỗi kết nối');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 font-helvetica-bold">
            BẢO MẬT TÀI KHOẢN
          </h1>
          <p className="text-zinc-500 mt-2">
            Quản lý các phương thức xác thực và bảo mật cho tài khoản quản trị của bạn.
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-8">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <span className="p-2 bg-zinc-100 text-zinc-900 rounded-lg">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                Xác thực 2 lớp (2FA)
              </h2>
              <p className="text-sm text-zinc-500 max-w-md">
                Tăng cường bảo mật bằng cách yêu cầu mã xác thực từ điện thoại của bạn mỗi khi đăng
                nhập.
              </p>
            </div>
            <div
              className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${current2FA?.enabled ? 'bg-zinc-900 text-white' : 'bg-gray-100 text-zinc-500'}`}
            >
              {current2FA?.enabled ? `Đang bật (${current2FA.type})` : 'Đang tắt'}
            </div>
          </div>

          {!setupData ? (
            <div className="mt-8 border-t pt-8">
              <div className="grid md:grid-cols-2 gap-6">
                <div
                  className="p-6 border rounded-xl hover:border-black transition-colors cursor-pointer group"
                  onClick={handleStartSetup}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center group-hover:bg-black group-hover:text-white transition-colors">
                      <Smartphone className="w-6 h-6" />
                    </div>
                  </div>
                  <h3 className="font-bold text-lg">Google Authenticator / Authy</h3>
                  <p className="text-sm text-zinc-500 mt-2">
                    Sử dụng ứng dụng trên điện thoại để quét mã QR và lấy mã OTP. An toàn hơn Email.
                  </p>
                  <button className="mt-6 text-sm font-bold uppercase tracking-widest flex items-center gap-2">
                    {current2FA?.type === 'totp' ? 'Cài đặt lại' : 'Thiết lập ngay'}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-6 border rounded-xl opacity-50 cursor-not-allowed">
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                      <Mail className="w-6 h-6" />
                    </div>
                  </div>
                  <h3 className="font-bold text-lg">Email OTP</h3>
                  <p className="text-sm text-zinc-500 mt-2">
                    Mã xác nhận sẽ được gửi về email đăng ký. Đã được Super Admin thiết lập mặc
                    định.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-8 border-t pt-8 animate-in fade-in slide-in-from-bottom-4">
              <div className="flex flex-col md:flex-row gap-10 items-center">
                <div className="bg-white p-4 border-4 border-gray-100 rounded-2xl shadow-inner">
                  <img src={setupData.qrCode} alt="TOTP QR Code" className="w-48 h-48" />
                </div>
                <div className="flex-1 space-y-6">
                  <div>
                    <h3 className="text-xl font-bold">Quét mã QR để bắt đầu</h3>
                    <p className="text-zinc-500 mt-1">
                      Mở ứng dụng Google Authenticator và quét mã QR bên cạnh.
                    </p>
                  </div>

                  <div className="bg-zinc-50 border border-zinc-200 p-4 rounded-lg">
                    <p className="text-xs text-zinc-800 font-bold uppercase mb-1">
                      Mật mã bí mật (Secret Key)
                    </p>
                    <code className="text-sm font-mono break-all">{setupData.secret}</code>
                  </div>

                  <div className="space-y-4">
                    <label className="block text-sm font-bold uppercase">
                      Nhập mã 6 chữ số để xác nhận
                    </label>
                    <div className="flex gap-4">
                      <input
                        type="text"
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        placeholder="000 000"
                        maxLength={6}
                        className="flex-1 text-2xl font-mono tracking-widest text-center px-4 py-3 border-2 rounded-xl focus:border-black outline-none transition-all"
                        autoFocus
                      />
                      <button
                        onClick={handleConfirmSetup}
                        disabled={loading || token.length !== 6}
                        className="bg-black text-white px-8 rounded-xl font-bold hover:bg-zinc-800 disabled:bg-gray-200 transition-all"
                      >
                        {loading ? '...' : 'XÁC NHẬN'}
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => setSetupData(null)}
                    className="text-gray-400 text-sm hover:text-black transition-colors"
                  >
                    Hủy thiết lập
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
