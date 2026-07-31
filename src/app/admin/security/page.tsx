'use client';

import { useState, useEffect } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { toast } from 'react-hot-toast';
import { ShieldCheck, Smartphone, ChevronRight, Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/contexts/LanguageContext';

export default function AdminSecurityPage() {
  const router = useRouter();
  const { t: globalT } = useLanguage();
  const t = globalT.admin.security;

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
      const res = await fetch('/api/admin/staff/me', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setCurrent2FA({
          enabled: data.data.twoFactorEnabled === 1,
          type: data.data.twoFactorType === 'totp' ? t.toast2FATypeTotp : data.data.twoFactorType,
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
        toast.error(data.error || data.message || t.toastSetupStartFail);
      }
    } catch (err) {
      console.error('Error starting setup:', err);
      toast.error(t.toastConnectionFail);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSetup = async () => {
    if (!token || token.length !== 6) {
      toast.error(t.toastEnterOtp);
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
        toast.success(t.toastSetupSuccess);
        setSetupData(null);
        setToken('');
        router.push('/admin/login');
      } else {
        toast.error(data.error || data.message || t.toastSetupFail);
      }
    } catch (err) {
      console.error('Error confirming setup:', err);
      toast.error(t.toastConnectionFail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 font-helvetica-bold">{t.title}</h1>
          <p className="text-zinc-500 mt-2">{t.subtitle}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-8">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <span className="p-2 bg-zinc-100 text-zinc-900 rounded-lg">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                {t.title2FA}
              </h2>
              <p className="text-sm text-zinc-500 max-w-md">{t.desc2FA}</p>
            </div>
            <div
              className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${current2FA?.enabled ? 'bg-zinc-900 text-white' : 'bg-gray-100 text-zinc-500'}`}
            >
              {current2FA?.enabled
                ? t.enabledStatus.replace('{type}', current2FA.type)
                : t.disabledStatus}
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
                  <h3 className="font-bold text-lg">{t.setupTitle}</h3>
                  <p className="text-sm text-zinc-500 mt-2">{t.setupDesc}</p>
                  <button className="mt-6 text-sm font-bold uppercase tracking-widest flex items-center gap-2">
                    {current2FA?.enabled ? t.reconfigureBtn : t.setupBtn}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-6 border rounded-xl opacity-50 cursor-not-allowed">
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                      <Mail className="w-6 h-6" />
                    </div>
                  </div>
                  <h3 className="font-bold text-lg">{t.emailSetupTitle}</h3>
                  <p className="text-sm text-zinc-500 mt-2">{t.emailSetupDesc}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-8 border-t pt-8 space-y-8">
              <div className="grid md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                    <span className="w-6 h-6 bg-zinc-950 text-white rounded-full flex items-center justify-center text-xs">
                      1
                    </span>
                    {t.scanQRTitle}
                  </h3>
                  <p className="text-sm text-zinc-500">{t.scanQRDesc}</p>
                  <div className="inline-block p-4 border rounded-xl bg-zinc-50">
                    {setupData.qrCode ? (
                      <img src={setupData.qrCode} alt="QR Code Setup" className="w-48 h-48" />
                    ) : (
                      <div className="w-48 h-48 flex items-center justify-center text-zinc-400">
                        Generating...
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <h4 className="font-bold text-sm text-zinc-900">{t.secretLabel}</h4>
                    <code className="block p-3 bg-zinc-50 rounded-lg text-sm font-mono text-zinc-700 border select-all">
                      {setupData.secret}
                    </code>
                    <p className="text-xs text-zinc-400">{t.secretDesc}</p>
                  </div>

                  <div className="space-y-4 border-t pt-6">
                    <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                      <span className="w-6 h-6 bg-zinc-950 text-white rounded-full flex items-center justify-center text-xs">
                        2
                      </span>
                      {t.confirmSetupTitle}
                    </h3>
                    <p className="text-sm text-zinc-500">{t.confirmSetupDesc}</p>

                    <div className="flex gap-4">
                      <input
                        type="text"
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        placeholder="000000"
                        maxLength={6}
                        className="flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-black outline-none tracking-widest text-center font-mono font-bold text-lg"
                      />
                      <button
                        onClick={handleConfirmSetup}
                        disabled={loading}
                        className="px-6 py-2 bg-black hover:bg-zinc-800 disabled:opacity-50 text-white rounded-lg text-sm font-bold transition-colors"
                      >
                        {t.confirmSubmitBtn}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t flex justify-end">
                <button
                  onClick={() => setSetupData(null)}
                  className="px-4 py-2 text-zinc-500 hover:text-black text-sm font-semibold transition-colors"
                >
                  {t.backBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
