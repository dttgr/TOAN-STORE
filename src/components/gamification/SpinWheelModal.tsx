'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Gift, X, Sparkles, Trophy, LogIn } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'react-hot-toast';

const PRIZES_VI = [
  'Giảm 5%',
  'Freeship 30k',
  'Giảm 10%',
  'May mắn lần sau',
  'Giảm 50k',
  'Voucher 15%',
];

const PRIZES_EN = ['5% OFF', 'Free Ship', '10% OFF', 'Good Luck', '50k OFF', '15% OFF'];

const COLORS = ['#18181b', '#d97706', '#27272a', '#ca8a04', '#3f3f46', '#eab308'];

export default function SpinWheelModal() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const isEn = language === 'en';
  const prizes = isEn ? PRIZES_EN : PRIZES_VI;

  const [isOpen, setIsOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [prizeResult, setPrizeResult] = useState<any>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

  // Draw the wheel segments on canvas
  useEffect(() => {
    if (!isOpen) return;

    // Wait a brief tick for the DOM/canvas to be fully mounted
    const timer = setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      const radius = width / 2;
      const centerX = width / 2;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      const numSegments = prizes.length;
      const anglePerSegment = (2 * Math.PI) / numSegments;

      for (let i = 0; i < numSegments; i++) {
        // Start angle is aligned so segment 0 is centered at 12 o'clock
        const startAngle = i * anglePerSegment - Math.PI / 2 - anglePerSegment / 2;
        const endAngle = startAngle + anglePerSegment;

        // Draw slice
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = COLORS[i % COLORS.length];
        ctx.fill();

        // Draw inner border/divider
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.2)'; // amber border line
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Draw text
        ctx.save();
        ctx.translate(centerX, centerY);
        const textAngle = startAngle + anglePerSegment / 2;
        ctx.rotate(textAngle);

        // Style text
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 16px "Outfit", "Inter", "Helvetica Neue", sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';

        // Shadow for premium legibility
        ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 1;

        ctx.fillText(prizes[i], radius - 20, 0);
        ctx.restore();
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [isOpen, prizes]);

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
        const segmentDeg = 360 / prizes.length;

        // Accumulate rotation so multiple spins spin forward instead of resetting
        const currentRotationBase = Math.floor(rotation / 360) * 360;
        const targetDeg =
          currentRotationBase + 360 * 5 + (prizes.length - targetIdx) * segmentDeg - segmentDeg / 2;

        setRotation(targetDeg);

        setTimeout(() => {
          setSpinning(false);
          setPrizeResult(json.data);
        }, 4000);
      } else {
        setSpinning(false);
        toast.error(json.error || (isEn ? 'An error occurred' : 'Có lỗi xảy ra'));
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
          aria-label={isEn ? 'Close' : 'Đóng'}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center justify-center gap-1.5 text-amber-400 text-xs font-bold uppercase tracking-widest mb-1">
          <Sparkles className="w-4 h-4" /> {isEn ? 'Lucky Spin Wheel' : 'Vòng Quay may mắn'}
        </div>
        <h3 className="text-xl font-black text-white mb-4">
          {isEn ? 'Spin & Win at TOAN Store' : 'Quay Là Có Quà TOAN Store'}
        </h3>

        {/* Wheel Graphic */}
        <div className="relative w-64 h-64 mx-auto my-4 flex items-center justify-center">
          {/* Pointer */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-amber-400 drop-shadow-md"></div>

          {/* Canvas Wheel Container */}
          <div
            onClick={user && !spinning && !prizeResult ? handleSpin : undefined}
            className={`w-full h-full rounded-full border-4 border-amber-400 shadow-2xl relative overflow-hidden ${user && !spinning && !prizeResult ? 'cursor-pointer hover:brightness-110 active:scale-[0.99] transition-all' : ''}`}
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 4s cubic-bezier(0.15, 0.85, 0.25, 1)' : 'none',
              willChange: 'transform',
            }}
          >
            <canvas ref={canvasRef} width={512} height={512} className="w-full h-full" />
          </div>

          {/* Center Hub */}
          <div
            onClick={user && !spinning && !prizeResult ? handleSpin : undefined}
            className={`absolute z-30 w-12 h-12 bg-gradient-to-b from-amber-300 to-amber-500 rounded-full border-4 border-zinc-950 flex flex-col items-center justify-center shadow-lg transition-transform ${user && !spinning && !prizeResult ? 'cursor-pointer hover:scale-110 active:scale-95' : ''}`}
          >
            <span className="text-[8px] font-black text-black leading-none uppercase tracking-tighter">
              SPIN
            </span>
            <div className="w-1.5 h-1.5 bg-zinc-950 rounded-full mt-0.5 animate-pulse"></div>
          </div>
        </div>

        {/* Action / Result */}
        {!user ? (
          <div className="mt-4 p-4 bg-white/5 border border-white/10 rounded-2xl space-y-3">
            <p className="text-xs text-zinc-300">
              {isEn
                ? 'Sign in to your TOAN Store membership account to spin and claim your discount now!'
                : 'Đăng nhập tài khoản hội viên TOAN Store để quay và nhận mã giảm giá ngay!'}
            </p>
            <a
              href="/sign-in?returnUrl=/"
              className="flex items-center justify-center gap-2 w-full py-2.5 bg-amber-400 text-black font-bold rounded-full hover:bg-amber-500 transition text-sm"
            >
              <LogIn className="w-4 h-4" /> {isEn ? 'Sign in to spin' : 'Đăng nhập để quay'}
            </a>
          </div>
        ) : !prizeResult ? (
          <Button
            onClick={handleSpin}
            disabled={spinning}
            className="w-full py-3 bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black rounded-full shadow-lg hover:brightness-110 transition mt-2 text-sm uppercase tracking-wider"
          >
            {spinning
              ? isEn
                ? 'Spinning...'
                : 'Đang quay...'
              : isEn
                ? 'SPIN NOW'
                : 'BẤM QUAY NGAY'}
          </Button>
        ) : (
          <div className="bg-white/10 p-4 rounded-2xl border border-white/10 mt-2 animate-fade-in">
            <Trophy className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <h4 className="font-bold text-base text-amber-300 mb-1">
              {isEn && prizeResult.prizeLabel === 'May mắn lần sau'
                ? 'Better luck next time!'
                : prizeResult.prizeLabel}
            </h4>
            {prizeResult.voucherCode ? (
              <div className="my-2">
                <p className="text-xs text-zinc-400 mb-1">
                  {isEn ? 'Your voucher code:' : 'Mã ưu đãi của bạn:'}
                </p>
                <div className="bg-black text-amber-400 px-3 py-1.5 rounded-lg font-mono text-sm font-bold inline-block border border-amber-400/40">
                  {prizeResult.voucherCode}
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-400">
                {isEn
                  ? "Don't worry, try your luck again on your next shopping!"
                  : 'Đừng buồn, hãy thử lại vào lần mua sắm tiếp theo nhé!'}
              </p>
            )}
            <Button
              onClick={handleClose}
              className="w-full mt-3 rounded-full bg-white text-black font-bold text-xs"
            >
              {isEn ? 'Claim now' : 'Nhận ngay'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
