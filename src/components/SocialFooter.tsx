import React from 'react';
import { Clock, MapPin, Navigation, Phone, Settings } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from './SocialIcons';
import {
  buildGoogleMapsDirectionsUrl,
  normalizeWhatsAppNumber,
} from '../utils/menuLogic';
import type { RestaurantSettings } from '../types/menu';

interface SocialFooterProps {
  settings: RestaurantSettings;
  onOpenAdmin: () => void;
}

export const SocialFooter: React.FC<SocialFooterProps> = ({
  settings,
  onOpenAdmin,
}) => {
  const waDigits = normalizeWhatsAppNumber(settings.whatsapp);
  const waUrl = waDigits ? `https://wa.me/${waDigits}` : '';
  const mapsUrl = buildGoogleMapsDirectionsUrl(settings.googleMapsUrl, settings.address);

  const socialChannels = [
    waUrl
      ? {
          id: 'whatsapp',
          label: 'واتساب',
          sublabel: settings.whatsapp,
          href: waUrl,
          icon: <WhatsAppIcon className="w-5 h-5 text-[#25D366]" />,
        }
      : null,
    settings.facebookUrl
      ? {
          id: 'facebook',
          label: 'فيسبوك',
          sublabel: 'تابع صفحتنا وعروضنا',
          href: settings.facebookUrl,
          icon: <FacebookIcon className="w-5 h-5 text-[#1877F2]" />,
        }
      : null,
    settings.instagramUrl
      ? {
          id: 'instagram',
          label: 'إنستجرام',
          sublabel: 'صور وأحدث الوجبات',
          href: settings.instagramUrl,
          icon: <InstagramIcon className="w-5 h-5 text-[#E4405F]" />,
        }
      : null,
    settings.tiktokUrl
      ? {
          id: 'tiktok',
          label: 'تيك توك',
          sublabel: 'فيديوهات التحضير اليومية',
          href: settings.tiktokUrl,
          icon: <TikTokIcon className="w-5 h-5 text-white" />,
        }
      : null,
  ].filter(Boolean) as Array<{
    id: string;
    label: string;
    sublabel: string;
    href: string;
    icon: React.ReactNode;
  }>;

  return (
    <footer
      id="contact-footer"
      className="bg-[#242426] border-t border-white/[0.08] pt-14 pb-10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-white/[0.08]">
          {/* Brand & Address Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-2xl bg-[#737373] border border-[#D8A446]/40 shrink-0">
                <BrandLogo size="md" />
              </div>
              <div>
                <h2 className="text-xl font-black text-white">{settings.nameAr}</h2>
                <p className="font-latin text-xs font-bold tracking-[0.18em] text-[#D8A446] mt-0.5">
                  {settings.nameEn} · {settings.tagline}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-sm text-zinc-300">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D8A446] shrink-0 mt-1" />
                <span>{settings.address}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#D8A446] shrink-0" />
                <span>{settings.workingHours}</span>
              </p>
              {settings.phone && (
                <p className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#D8A446] shrink-0" />
                  <a
                    href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                    className="hover:text-[#D8A446] transition-colors font-bold tabular-nums"
                    dir="ltr"
                  >
                    {settings.phone}
                  </a>
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-maps-link"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#313134] hover:bg-[#434347] border border-white/10 text-xs font-bold text-white hover:text-[#D8A446] transition-colors whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#D8A446]" />
                  <span>الاتجاهات على خرائط جوجل</span>
                </a>
              )}
              <PWAInstallButton variant="footer" />
            </div>
          </div>

          {/* Dynamic Social Media Channels Column */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <h3 className="text-lg font-extrabold text-white">
                تواصل معنا وتابعنا على السوشيال ميديا
              </h3>
              <p className="text-sm text-zinc-400 mt-1">
                اطلب مباشرة أو تابع أحدث العروض والوجبات الجديدة
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {socialChannels.map((channel) => (
                <a
                  key={channel.id}
                  href={channel.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`social-link-${channel.id}`}
                  className="flex items-center gap-3.5 p-4 rounded-2xl bg-[#313134] border border-white/[0.08] hover:border-[#D8A446]/50 transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#434347] flex items-center justify-center shrink-0">
                    {channel.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-white">{channel.label}</p>
                    <p className="text-xs text-zinc-400 truncate mt-0.5 tabular-nums">
                      {channel.sublabel}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Admin Link */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>
            © {new Date().getFullYear()} {settings.nameAr} ({settings.nameEn}) — جميع الحقوق محفوظة.
          </p>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-[#D8A446] transition-colors font-semibold cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>إدارة المنيو (لوحة المدير)</span>
          </button>
        </div>
      </div>
    </footer>
  );
};
