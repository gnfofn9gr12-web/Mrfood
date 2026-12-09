import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'footer';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const { canInstall, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (!canInstall) return null;

  const handleClick = async () => {
    const result = await promptInstall();
    if (result === 'ios-guide') {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="تثبيت تطبيق مطعم مستر فود على جهازك"
        className={
          variant === 'header'
            ? 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#363639] hover:bg-[#454549] border border-white/10 text-zinc-200 hover:text-[#D8A446] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#313134] hover:bg-[#434347] border border-white/10 text-xs font-bold text-[#D8A446] transition-colors whitespace-nowrap cursor-pointer'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className={variant === 'header' ? 'hidden sm:inline' : ''}>
          تثبيت التطبيق
        </span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="تثبيت التطبيق على آيفون"
        >
          <div
            className="fixed inset-0"
            onClick={() => setShowIOSGuide(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm bg-[#313134] border border-white/10 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#D8A446]/15 text-[#D8A446] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    تثبيت تطبيق مستر فود
                  </h3>
                  <p className="text-xs text-zinc-400">
                    وصول سريع للمنيو من شاشتك الرئيسية
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="إغلاق تعليمات التثبيت"
                className="w-8 h-8 rounded-lg bg-[#434347] text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-3 text-xs sm:text-sm text-zinc-300 leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#D8A446] text-[#1F1F20] text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  اضغط على زر المشاركة{' '}
                  <Share className="inline w-4 h-4 text-[#D8A446] mx-0.5 align-text-bottom" />{' '}
                  في شريط متصفح Safari بالأسفل.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#D8A446] text-[#1F1F20] text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  اختر <strong className="text-white">«إضافة إلى الشاشة الرئيسية»</strong> (Add to Home Screen) ثم اضغط <strong className="text-white">إضافة</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 rounded-xl bg-[#D8A446] hover:bg-[#C49033] text-[#1F1F20] text-xs font-extrabold transition-colors cursor-pointer"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#363639] border border-amber-500/40 text-amber-200 text-xs font-bold shadow-2xl flex items-center gap-2 whitespace-nowrap"
    >
      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
      <span>أنت غير متصل بالإنترنت — تتصفح النسخة المحفوظة من المنيو</span>
    </div>
  );
};
