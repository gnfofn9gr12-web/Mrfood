import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, MapPin, Printer, QrCode } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import type { RestaurantSettings } from '../../types/menu';

interface QrPosterStudioProps {
  settings: RestaurantSettings;
}

export const QrPosterStudio: React.FC<QrPosterStudioProps> = ({ settings }) => {
  const defaultUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://mrfood.menu';

  const [menuUrl, setMenuUrl] = useState(defaultUrl);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [tableLabel, setTableLabel] = useState('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const effectiveUrl = menuUrl.trim() || defaultUrl;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(effectiveUrl, {
      width: 520,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#141416',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [effectiveUrl]);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(effectiveUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadPoster = async () => {
    if (!qrDataUrl) return;
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      const W = 1080;
      const H = 1440;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Dark charcoal backdrop
      ctx.fillStyle = '#161618';
      ctx.fillRect(0, 0, W, H);

      // Subtle warm golden top glow
      const glow = ctx.createRadialGradient(W / 2, 120, 20, W / 2, 120, 520);
      glow.addColorStop(0, 'rgba(245, 166, 28, 0.22)');
      glow.addColorStop(1, 'rgba(22, 22, 24, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, 620);

      // Outer golden border frame
      ctx.strokeStyle = 'rgba(245, 166, 28, 0.65)';
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 48, W - 96, H - 96);
      ctx.strokeStyle = 'rgba(245, 166, 28, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(64, 64, W - 128, H - 128);

      ctx.textAlign = 'center';

      // Brand English name
      ctx.fillStyle = '#F5A61C';
      ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(settings.nameEn || 'MR. FOOD', W / 2, 155);

      // Restaurant Arabic title
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 68px "Cairo", sans-serif';
      ctx.fillText(settings.nameAr || 'مطعم مستر فود', W / 2, 250);

      // Working hours line
      ctx.fillStyle = '#D4D4D8';
      ctx.font = '600 28px "Cairo", sans-serif';
      ctx.fillText(settings.workingHours || 'يومياً من 12:00 ظهراً حتى 2:00 صباحاً', W / 2, 315);

      // Optional table number label
      if (tableLabel.trim()) {
        ctx.fillStyle = '#F5A61C';
        ctx.font = '800 32px "Cairo", sans-serif';
        ctx.fillText(tableLabel.trim(), W / 2, 375);
      }

      // White QR container card
      const cardSize = 540;
      const cardX = (W - cardSize) / 2;
      const cardY = 425;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardSize, cardSize, 36);
      ctx.fill();

      // Draw generated QR image centered inside white card
      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const pad = 40;
          ctx.drawImage(img, cardX + pad, cardY + pad, cardSize - pad * 2, cardSize - pad * 2);
          resolve();
        };
        img.onerror = reject;
        img.src = qrDataUrl;
      });

      // Scan instructions
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 46px "Cairo", sans-serif';
      ctx.fillText('امسح الكود لتصفح المنيو', W / 2, 1065);

      ctx.fillStyle = '#F5A61C';
      ctx.font = '800 36px "Cairo", sans-serif';
      ctx.fillText('واطلب مباشرة عبر واتساب', W / 2, 1135);

      // Bottom footer bar
      ctx.fillStyle = '#202024';
      ctx.beginPath();
      ctx.roundRect(96, 1210, W - 192, 130, 22);
      ctx.fill();

      ctx.fillStyle = '#E4E4E7';
      ctx.font = '700 28px "Cairo", sans-serif';
      ctx.fillText(settings.address || '', W / 2, 1265);

      ctx.fillStyle = '#F5A61C';
      ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
      const contactLine = [settings.whatsapp, settings.phone].filter(Boolean).join('   •   ');
      ctx.fillText(contactLine, W / 2, 1315);

      const link = document.createElement('a');
      link.download = 'mr-food-qr-poster.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Controls Column */}
      <div className="lg:col-span-5 bg-[#202024] border border-white/[0.08] rounded-2xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#F5A61C]/15 text-[#F5A61C] flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-white">
              بوستر QR Code جاهز للطباعة
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1 leading-relaxed">
              حمّل التصميم بدقة عالية واطبعه لترابيزات المطعم أو شنط الدليفري ليدخل العميل على المنيو مباشرة بكاميرا الموبايل.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="qr-menu-url" className="block text-xs font-bold text-zinc-300 mb-1.5">
              رابط المنيو داخل الكود
            </label>
            <input
              id="qr-menu-url"
              type="url"
              dir="ltr"
              value={menuUrl}
              onChange={(e) => setMenuUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#151518] border border-white/10 text-xs sm:text-sm text-white focus:outline-none focus:border-[#F5A61C]"
            />
          </div>

          <div>
            <label htmlFor="qr-table-label" className="block text-xs font-bold text-zinc-300 mb-1.5">
              رقم الترابيزة أو نص إضافي (اختياري)
            </label>
            <input
              id="qr-table-label"
              type="text"
              maxLength={40}
              value={tableLabel}
              onChange={(e) => setTableLabel(e.target.value)}
              placeholder="مثال: ترابيزة رقم 4 — أو اتركه فارغاً للتوصيل"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#151518] border border-white/10 text-sm text-white focus:outline-none focus:border-[#F5A61C]"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            onClick={handleDownloadPoster}
            disabled={!qrDataUrl || downloading}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F5A61C] hover:bg-[#E0920D] disabled:opacity-60 text-[#141416] text-sm font-extrabold transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? 'جاري تجهيز البوستر...' : 'تحميل البوستر للطباعة (PNG)'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2A2A32] hover:bg-[#34343E] text-xs font-bold text-white transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#F5A61C]" />
              <span>طباعة الصفحة</span>
            </button>

            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2A2A32] hover:bg-[#34343E] text-xs font-bold text-white transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4 text-[#F5A61C]" />
              )}
              <span>{copied ? 'تم نسخ الرابط' : 'نسخ رابط المنيو'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Branded Poster Preview */}
      <div className="lg:col-span-7 flex justify-center">
        <div
          id="qr-poster-preview"
          className="w-full max-w-md bg-[#161618] border-2 border-[#F5A61C]/60 rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-2xl"
        >
          <div className="flex flex-col items-center gap-2">
            <div className="p-2 rounded-2xl bg-[#202024] border border-[#F5A61C]/30">
              <BrandLogo size="md" />
            </div>
            <p className="font-latin text-xs font-extrabold tracking-[0.22em] text-[#F5A61C]">
              {settings.nameEn}
            </p>
            <h4 className="text-2xl sm:text-3xl font-black text-white">
              {settings.nameAr}
            </h4>
            <p className="text-xs text-zinc-400">{settings.workingHours}</p>
            {tableLabel.trim() && (
              <p className="text-sm font-extrabold text-[#F5A61C] pt-1">
                {tableLabel.trim()}
              </p>
            )}
          </div>

          <div className="mx-auto w-56 h-56 sm:w-64 sm:h-64 rounded-2xl bg-white p-3.5 border-2 border-[#F5A61C]/50 flex items-center justify-center shadow-lg">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`رمز QR لمنيو ${settings.nameAr}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-xs text-zinc-500 font-bold">جاري إنشاء الكود...</div>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-lg font-black text-white">امسح الكود لتصفح المنيو</p>
            <p className="text-sm font-extrabold text-[#F5A61C]">
              واطلب مباشرة عبر واتساب
            </p>
          </div>

          <div className="rounded-xl bg-[#202024] border border-white/[0.08] p-3.5 space-y-1.5 text-xs">
            {settings.address && (
              <p className="inline-flex items-center justify-center gap-1.5 text-zinc-300">
                <MapPin className="w-3.5 h-3.5 text-[#F5A61C] shrink-0" />
                <span>{settings.address}</span>
              </p>
            )}
            <p className="font-latin font-extrabold text-[#F5A61C] tabular-nums" dir="ltr">
              {[settings.whatsapp, settings.phone].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
