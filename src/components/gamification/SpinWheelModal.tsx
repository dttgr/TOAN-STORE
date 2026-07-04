'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Gift, X, Sparkles, Trophy, LogIn } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const PRIZES = [
  'Giảm 5%',
  'Freeship 30k',
  'Giảm 10%',
  'May mắn lần sau',
  'Giảm 50k',
  'Voucher 15%',
];
const COLORS = ['#18181b', '#d97706', '#27272a', '#ca8a04', '#3f3f46', '#eab308'];

export default function SpinWheelModal() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [prizeResult, setPrizeResult] = useState<any>(null);

  useEffect(() => {
    // Show modal once per session after 3 seconds
    const hasSeen = sessionStorage.getItem('toan_store_spin_wheel_seen');
    if (!hasSeen) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleClose = () => {
    sessionStorage.setItem('toan_store_spin_wheel_seen', 'true');
    setIsOpen(false);
  };

  const handleSpin = async () => {
    if (!user) return;
    if (spinning) return;
    setSpinning(true);
    setPrizeResult(null);

    try {
      const res = await fetch('/api/vouchers/spin-wheel', { method: 'POST' });
      const json = await res.json();

      if (json.success) {
        const targetIdx = json.data.prizeIndex;
        // Calculate degrees: 360 / 6 segments = 60 deg per segment
        const segmentDeg = 360 / PRIZES.length;
        const targetDeg = 360 * 5 + (PRIZES.length - targetIdx) * segmentDeg - segmentDeg / 2;

        setRotation(targetDeg);

        setTimeout(() => {
          setSpinning(false);
          setPrizeResult(json.data);
        }, 4000);
      } else {
        setSpinning(false);
        alert(json.error || 'Có lỗi xảy ra');
      }
    } catch (e) {
      console.error(e);
      setSpinning(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in">
      <div className="bg-gradient-to-b from-zinc-900 via-zinc-900 to-black rounded-3xl max-w-sm w-full p-6 text-white text-center relative border border-zinc-800 shadow-2xl overflow-hidden">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white rounded-full bg-white/5 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center justify-center gap-1.5 text-amber-400 text-xs font-bold uppercase tracking-widest mb-1">
          <Sparkles className="w-4 h-4" /> Vòng Quay may mắn
        </div>
        <h3 className="text-xl font-black text-white mb-4">Quay Là Có Quà TOAN Store</h3>

        {/* Wheel Graphic */}
        <div className="relative w-64 h-64 mx-auto my-4 flex items-center justify-center">
          {/* Pointer */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-amber-400 drop-shadow-md"></div>

          {/* Canvas Wheel Container */}
          <div
            className="w-full h-full rounded-full border-4 border-amber-400 shadow-2xl relative overflow-hidden transition-transform ease-out"
            style={{
              transform: `rotate(${rotation}deg)`,
              transitionDuration: spinning ? '4s' : '0s',
            }}
          >
            {PRIZES.map((prize, idx) => {
              const deg = (360 / PRIZES.length) * idx;
              return (
                <div
                  key={idx}
                  className="absolute w-full h-full top-0 left-0 origin-center flex items-start justify-center pt-3 text-xs font-bold text-white uppercase tracking-tighter"
                  style={{
                    transform: `rotate(${deg}deg)`,
                    backgroundColor: COLORS[idx % COLORS.length],
                    clipPath: 'polygon(50% 50%, 21.13% 0, 78.87% 0)',
                  }}
                >
                  <span className="mt-2 text-[10px] drop-shadow-md">{prize}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action / Result */}
        {!user ? (
          <div className="mt-4 p-4 bg-white/5 border border-white/10 rounded-2xl space-y-3">
            <p className="text-xs text-zinc-300">
              Đăng nhập tài khoản hội viên TOAN Store để quay và nhận mã giảm giá ngay!
            </p>
            <a
              href="/sign-in?returnUrl=/"
              className="flex items-center justify-center gap-2 w-full py-2.5 bg-amber-400 text-black font-bold rounded-full hover:bg-amber-500 transition text-sm"
            >
              <LogIn className="w-4 h-4" /> Đăng nhập để quay
            </a>
          </div>
        ) : !prizeResult ? (
          <Button
            onClick={handleSpin}
            disabled={spinning}
            className="w-full py-3 bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black rounded-full shadow-lg hover:brightness-110 transition mt-2 text-sm uppercase tracking-wider"
          >
            {spinning ? 'Đang quay...' : 'BẤM QUAY NGAY'}
          </Button>
        ) : (
          <div className="bg-white/10 p-4 rounded-2xl border border-white/10 mt-2 animate-fade-in">
            <Trophy className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <h4 className="font-bold text-base text-amber-300 mb-1">{prizeResult.prizeLabel}</h4>
            {prizeResult.voucherCode ? (
              <div className="my-2">
                <p className="text-xs text-zinc-400 mb-1">Mã ưu đãi của bạn:</p>
                <div className="bg-black text-amber-400 px-3 py-1.5 rounded-lg font-mono text-sm font-bold inline-block border border-amber-400/40">
                  {prizeResult.voucherCode}
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-400">
                Đừng buồn, hãy thử lại vào lần mua sắm tiếp theo nhé!
              </p>
            )}
            <Button
              onClick={handleClose}
              className="w-full mt-3 rounded-full bg-white text-black font-bold text-xs"
            >
              Nhận ngay
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
