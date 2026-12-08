import React, { useState } from 'react';
import { Flame, Plus, UtensilsCrossed } from 'lucide-react';
import { calculateDiscountPercent, offerToCartPayload } from '../utils/menuLogic';
import type { DailyOffer, MenuItem } from '../types/menu';

interface DailyOffersSectionProps {
  offers: DailyOffer[];
  onAddOfferToCart: (item: MenuItem, variantLabel: string, unitPrice: number) => void;
}

export const DailyOffersSection: React.FC<DailyOffersSectionProps> = ({
  offers,
  onAddOfferToCart,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const activeOffers = offers
    .filter((o) => o.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (activeOffers.length === 0) return null;

  const [featuredOffer, ...secondaryOffers] = activeOffers;

  const handleAdd = (offer: DailyOffer) => {
    const payload = offerToCartPayload(offer);
    onAddOfferToCart(payload.item, payload.variantLabel, payload.unitPrice);
  };

  const featuredDiscount = calculateDiscountPercent(
    featuredOffer.originalPrice,
    featuredOffer.offerPrice
  );

  return (
    <section
      id="daily-offers"
      aria-label="عروض اليوم والـ Combo"
      className="py-10 sm:py-14 border-b border-white/[0.06]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#F5A61C] shrink-0" aria-hidden="true" />
              <h2 className="text-2xl sm:text-3xl font-black text-white text-balance">
                عروض اليوم والـ Combo
              </h2>
            </div>
            <p className="text-sm text-zinc-400 mt-1">
              بوكسات ووجبات مجمّعة بأسعار أوفر — اطلب العرض مباشرة بضغطة واحدة
            </p>
          </div>
          <span className="text-xs font-bold text-zinc-400 tabular-nums">
            {activeOffers.length} عروض متاحة اليوم
          </span>
        </div>

        {/* Primary Featured Combo Banner */}
        <article className="bg-[#202024] border border-[#F5A61C]/30 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative aspect-[16/10] lg:aspect-auto lg:min-h-[250px] bg-[#18181B] overflow-hidden">
            {featuredOffer.imageUrl && !failedImages[featuredOffer.id] ? (
              <img
                src={featuredOffer.imageUrl}
                alt={featuredOffer.titleAr}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [featuredOffer.id]: true }))
                }
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#232328] to-[#17171A]">
                <UtensilsCrossed className="w-10 h-10 text-[#F5A61C]/70" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#202024]/75 via-transparent to-transparent lg:bg-gradient-to-l lg:from-[#202024]/45 lg:via-transparent pointer-events-none" />
          </div>

          <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold">
                {featuredOffer.badgeText && (
                  <span className="text-[#F5A61C]">{featuredOffer.badgeText}</span>
                )}
                {featuredOffer.badgeText && featuredDiscount !== null && (
                  <span className="text-zinc-600" aria-hidden="true">
                    ·
                  </span>
                )}
                {featuredDiscount !== null && (
                  <span className="text-red-400 tabular-nums">
                    وفر {featuredDiscount}% ({featuredOffer.originalPrice - featuredOffer.offerPrice} ج.م)
                  </span>
                )}
              </div>

              <h3 className="text-xl sm:text-2xl font-black text-white leading-snug text-balance">
                {featuredOffer.titleAr}
              </h3>

              {featuredOffer.description && (
                <p className="text-sm text-zinc-300 leading-relaxed max-w-2xl">
                  {featuredOffer.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/[0.08]">
              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl sm:text-3xl font-black text-[#F5A61C]">
                  {featuredOffer.offerPrice} ج.م
                </span>
                {featuredOffer.originalPrice > featuredOffer.offerPrice && (
                  <span className="text-sm sm:text-base font-semibold text-zinc-500 line-through">
                    {featuredOffer.originalPrice} ج.م
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleAdd(featuredOffer)}
                aria-label={`أضف عرض ${featuredOffer.titleAr} للسلة`}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F5A61C] hover:bg-[#E0920D] text-[#141416] text-sm font-extrabold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>أضف العرض للسلة</span>
              </button>
            </div>
          </div>
        </article>

        {/* Secondary Compact Offer Cards */}
        {secondaryOffers.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {secondaryOffers.map((offer) => {
              const pct = calculateDiscountPercent(offer.originalPrice, offer.offerPrice);
              return (
                <article
                  key={offer.id}
                  className="bg-[#202024] border border-white/[0.08] hover:border-[#F5A61C]/35 rounded-2xl p-3.5 sm:p-4 flex items-center gap-4 transition-colors"
                >
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-[#18181B] shrink-0 flex items-center justify-center">
                    {offer.imageUrl && !failedImages[offer.id] ? (
                      <img
                        src={offer.imageUrl}
                        alt={offer.titleAr}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [offer.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UtensilsCrossed className="w-7 h-7 text-[#F5A61C]/65" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs font-bold">
                        {offer.badgeText && (
                          <span className="text-[#F5A61C] truncate">{offer.badgeText}</span>
                        )}
                        {pct !== null && (
                          <span className="text-red-400 tabular-nums shrink-0">
                            -{pct}%
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug line-clamp-1">
                        {offer.titleAr}
                      </h3>
                      {offer.description && (
                        <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                          {offer.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="text-base sm:text-lg font-black text-[#F5A61C]">
                          {offer.offerPrice} ج.م
                        </span>
                        {offer.originalPrice > offer.offerPrice && (
                          <span className="text-xs text-zinc-500 line-through">
                            {offer.originalPrice} ج.م
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAdd(offer)}
                        aria-label={`أضف عرض ${offer.titleAr} للسلة`}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#2B2B33] hover:bg-[#F5A61C] text-white hover:text-[#141416] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>أضف</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
