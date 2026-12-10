import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import type { AppView, RestaurantSettings } from '../types/menu';

interface HeaderProps {
  settings: RestaurantSettings;
  activeView: AppView;
  cartCount: number;
  showOffersLink?: boolean;
  onNavigateView: (view: AppView) => void;
  onOpenCart: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  activeView,
  cartCount,
  showOffersLink = false,
  onNavigateView,
  onOpenCart,
}) => {
  const scrollToSection = (sectionId: string) => {
    if (activeView !== 'menu') {
      onNavigateView('menu');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#2B2B2D]/92 backdrop-blur-md border-b border-white/[0.08]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
        {/* Zone 1: Single-line Brand Mark */}
        <button
          type="button"
          onClick={() => {
            onNavigateView('menu');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2 text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8A446] rounded-lg"
        >
          <span className="w-10 h-10 rounded-xl bg-[#737373] border border-[#D8A446]/40 flex items-center justify-center p-1 shrink-0">
            <BrandLogo size="sm" />
          </span>
          <span className="text-base sm:text-lg font-extrabold tracking-tight text-white">
            {settings.nameAr}
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-7 text-sm font-semibold text-zinc-300"
        >
          {showOffersLink && (
            <button
              type="button"
              onClick={() => scrollToSection('daily-offers')}
              className="hover:text-[#D8A446] transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer"
            >
              عروض اليوم
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollToSection('featured')}
            className="hover:text-[#D8A446] transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer"
          >
            الأكثر طلباً
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('menu-catalog')}
            className={`transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer ${
              activeView === 'menu'
                ? 'text-[#D8A446]'
                : 'hover:text-[#D8A446]'
            }`}
          >
            المنيو الكامل
          </button>
        </nav>

        {/* Zone 3: Optional Install Action + Single Primary CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {activeView === 'menu' && <PWAInstallButton variant="header" />}

          {activeView === 'admin' ? (
            <button
              type="button"
              onClick={() => onNavigateView('menu')}
              className="px-3.5 sm:px-4 py-2 rounded-xl bg-[#D8A446] hover:bg-[#C49033] text-[#1F1F20] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              عرض المنيو
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`فتح سلة الطلب (${cartCount} أصناف)`}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl bg-[#D8A446] hover:bg-[#C49033] text-[#1F1F20] text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>سلة الطلب</span>
              {cartCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md bg-[#1F1F20] text-[#D8A446] text-xs font-bold tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
