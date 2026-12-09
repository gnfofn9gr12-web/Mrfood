import React, { useEffect, useState } from 'react';
import { ArrowDown, MapPin, Clock, Phone, UtensilsCrossed } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from './SocialIcons';
import { HERO_IMAGE_URL } from '../data/seedMenu';
import { getRestaurantOpenStatus, normalizeWhatsAppNumber } from '../utils/menuLogic';
import type { RestaurantSettings } from '../types/menu';

interface HeroSectionProps {
  settings: RestaurantSettings;
  totalItemsCount: number;
  categoriesCount: number;
  heroDishName: string;
  heroDishPrice: number;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  settings,
  totalItemsCount,
  categoriesCount,
  heroDishName,
  heroDishPrice,
}) => {
  const activeHeroImage = settings.heroImageUrl?.trim() || HERO_IMAGE_URL;
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setHeroImgFailed(false);
  }, [activeHeroImage]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const openStatus = getRestaurantOpenStatus(
    settings.openHour ?? 12,
    settings.closeHour ?? 2,
    now
  );

  const waDigits = normalizeWhatsAppNumber(settings.whatsapp);
  const waUrl = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`مرحباً ${settings.nameAr}، أريد الاستفسار عن الطلب.`)}`
    : '';

  return (
    <section className="relative pt-7 pb-12 sm:pt-12 sm:pb-16 border-b border-white/[0.06] overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Text & Brand Column */}
          <div className="lg:col-span-6 min-w-0 flex flex-col justify-center space-y-6">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="p-2 sm:p-2.5 rounded-2xl bg-[#737373] border border-[#D8A446]/45 shadow-md shrink-0">
                <BrandLogo size="md" />
              </div>
              <div className="min-w-0">
                <p className="font-latin text-sm font-bold tracking-[0.18em] text-[#D8A446] truncate">
                  {settings.nameEn}
                </p>
                <p className="font-latin text-xs tracking-[0.12em] text-zinc-400 mt-0.5 truncate">
                  {settings.tagline}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl font-black text-white leading-[1.18] text-balance">
                {settings.nameAr}
                {settings.heroSubtitle && (
                  <span className="block text-[#D8A446] mt-1">
                    {settings.heroSubtitle}
                  </span>
                )}
              </h1>
              {settings.heroDescription && (
                <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-xl">
                  {settings.heroDescription}
                </p>
              )}
            </div>

            {/* Clean unboxed location, live open/closed status & hours metadata */}
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-xs sm:text-sm text-zinc-300">
              <span
                className={`font-extrabold ${
                  openStatus.isOpen ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {openStatus.labelAr}
                <span className="font-medium text-zinc-400 mr-1.5">
                  ({openStatus.detailAr})
                </span>
              </span>
              <span className="text-zinc-600" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#D8A446] shrink-0" />
                <span>{settings.address}</span>
              </span>
              <span className="hidden sm:inline text-zinc-600" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#D8A446] shrink-0" />
                <span>{settings.workingHours}</span>
              </span>
            </div>

            {/* Primary CTA + Secondary Contact Action */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#menu-catalog"
                className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 rounded-xl bg-[#D8A446] hover:bg-[#C49033] text-[#1F1F20] font-extrabold text-sm transition-colors whitespace-nowrap"
              >
                <span>تصفح المنيو الآن</span>
                <ArrowDown className="w-4 h-4" />
              </a>

              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-xl bg-[#363639] hover:bg-[#454549] border border-white/10 text-white font-bold text-sm transition-colors whitespace-nowrap"
                >
                  <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                  <span>اطلب عبر واتساب</span>
                </a>
              )}

              {settings.phone && (
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center justify-center gap-2 px-3 py-3 text-sm font-bold text-zinc-300 hover:text-[#D8A446] transition-colors whitespace-nowrap tabular-nums"
                  dir="ltr"
                >
                  <Phone className="w-4 h-4 text-[#D8A446]" />
                  <span>{settings.phone}</span>
                </a>
              )}
            </div>

            {/* Quick Social Media Row (shows Facebook + optional Instagram / TikTok dynamically) */}
            {(settings.facebookUrl || settings.instagramUrl || settings.tiktokUrl) && (
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-semibold text-zinc-400">
                <span>تابعنا:</span>
                {settings.facebookUrl && (
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition-colors whitespace-nowrap"
                  >
                    <FacebookIcon className="w-4 h-4 text-[#1877F2]" />
                    <span>فيسبوك</span>
                  </a>
                )}
                {settings.instagramUrl && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition-colors whitespace-nowrap"
                  >
                    <InstagramIcon className="w-4 h-4 text-[#E4405F]" />
                    <span>إنستجرام</span>
                  </a>
                )}
                {settings.tiktokUrl && (
                  <a
                    href={settings.tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition-colors whitespace-nowrap"
                  >
                    <TikTokIcon className="w-4 h-4 text-white" />
                    <span>تيك توك</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Showcase Photography Column */}
          <div className="lg:col-span-6 min-w-0">
            <div className="relative h-64 sm:h-96 lg:h-full min-h-[260px] sm:min-h-[320px] rounded-2xl overflow-hidden bg-[#363639] border border-white/[0.08]">
              {!heroImgFailed ? (
                <img
                  src={activeHeroImage}
                  alt={`${heroDishName} من ${settings.nameAr}`}
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#3A3A3D] to-[#2B2B2D] text-zinc-400">
                  <UtensilsCrossed className="w-12 h-12 text-[#D8A446]" />
                  <span className="font-bold text-white">{settings.nameAr}</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#2B2B2D]/85 via-[#2B2B2D]/15 to-transparent pointer-events-none" />
              <div className="absolute bottom-4 right-4 left-4 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#D8A446]">
                    الأكثر طلباً في مستر فود
                  </p>
                  <p className="text-base sm:text-lg font-extrabold text-white mt-0.5 truncate">
                    {heroDishName}
                  </p>
                </div>
                <span className="font-latin text-base sm:text-lg font-extrabold text-[#D8A446] tabular-nums whitespace-nowrap shrink-0">
                  {heroDishPrice} ج.م
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Restaurant Summary Strip */}
        <div className="mt-10 pt-8 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="min-w-0">
            <p className="text-2xl font-black text-[#D8A446] tabular-nums">
              {totalItemsCount}+ صنف
            </p>
            <p className="text-sm text-zinc-400 mt-1">
              موزعة على {categoriesCount} أقسام متنوعة من الشاورما والكريب والغربي
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-black text-white">تحضير طازج يومياً</p>
            <p className="text-sm text-zinc-400 mt-1">
              تتبيلة مستر فود الأصلية وتومية كريمية تحضر طازجة لكل طلب
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-black text-white">طلب سريع بالواتساب</p>
            <p className="text-sm text-zinc-400 mt-1">
              اختر أصنافك وأحجامك وأرسل فاتورة طلبك كاملة بضغطة واحدة
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
