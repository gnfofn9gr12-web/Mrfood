import React, { useState } from 'react';
import { Plus, SlidersHorizontal, UtensilsCrossed } from 'lucide-react';
import { CATEGORY_IMAGES } from '../data/seedMenu';
import { calculateDiscountPercent } from '../utils/menuLogic';
import type { MenuCategory, MenuItem } from '../types/menu';

interface FeaturedSectionProps {
  items: MenuItem[];
  categories: MenuCategory[];
  showDiscounts?: boolean;
  onAddToCart: (item: MenuItem, variantLabel: string, unitPrice: number) => void;
  onCustomizeItem: (item: MenuItem, variantIndex: number) => void;
}

export const FeaturedSection: React.FC<FeaturedSectionProps> = ({
  items,
  categories,
  showDiscounts = false,
  onAddToCart,
  onCustomizeItem,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const featuredItems = items.filter((i) => i.isAvailable && i.isFeatured).slice(0, 6);

  if (featuredItems.length === 0) return null;

  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  return (
    <section id="featured" className="py-10 sm:py-16 border-b border-white/[0.06]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-white text-balance">
              الأكثر طلباً في مستر فود
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              مختارات العملاء المفضلة من الشاورما والفتة والكريب والوجبات
            </p>
          </div>
          <a
            href="#menu-catalog"
            className="text-sm font-bold text-[#D8A446] hover:underline whitespace-nowrap"
          >
            عرض جميع الأقسام ←
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {featuredItems.map((item) => {
            const category = categoryMap.get(item.categoryId);
            const imgSrc =
              item.imageUrl ||
              CATEGORY_IMAGES[category?.imageKey || 'shawarma'] ||
              CATEGORY_IMAGES.shawarma;
            const defaultVariant = item.variants[0];
            const minPrice = Math.min(...item.variants.map((v) => v.price));
            const hasMultiple = item.variants.length > 1;
            const discountPct = showDiscounts
              ? calculateDiscountPercent(
                  defaultVariant?.originalPrice,
                  defaultVariant?.price
                )
              : null;

            return (
              <article
                key={item.id}
                className="group bg-[#363639] border border-white/[0.08] rounded-2xl overflow-hidden flex flex-row sm:flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#D8A446]/35"
              >
                <div className="relative w-28 sm:w-full self-stretch sm:self-auto sm:aspect-[4/3] bg-[#2B2B2D] overflow-hidden shrink-0">
                  {!failedImages[item.id] ? (
                    <img
                      src={imgSrc}
                      alt={item.nameAr}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-500">
                      <UtensilsCrossed className="w-8 h-8 sm:w-10 sm:h-10 text-[#D8A446]/70" />
                    </div>
                  )}
                  <div className="hidden sm:block absolute inset-0 bg-gradient-to-t from-[#363639]/70 via-transparent to-transparent pointer-events-none" />
                </div>

                <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between gap-3 sm:gap-4 min-w-0">
                  <div className="space-y-1">
                    <p className="text-[11px] sm:text-xs font-semibold text-zinc-400 truncate">
                      {category?.nameAr || 'مستر فود'}
                      {hasMultiple && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{item.variants.map((v) => v.label).join(' / ')}</span>
                        </>
                      )}
                      {discountPct !== null && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-red-400 font-bold">خصم {discountPct}%</span>
                        </>
                      )}
                    </p>
                    <h3 className="text-sm sm:text-lg font-extrabold text-white leading-snug line-clamp-2">
                      {item.nameAr}
                    </h3>
                    {item.description && (
                      <p className="text-xs sm:text-sm text-zinc-400 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 sm:pt-3 border-t border-white/[0.06]">
                    <div className="tabular-nums min-w-0">
                      {hasMultiple && (
                        <span className="text-[11px] text-zinc-400 ml-1 hidden sm:inline">
                          يبدأ من
                        </span>
                      )}
                      <span className="text-base sm:text-lg font-black text-[#D8A446]">
                        {minPrice} ج.م
                      </span>
                      {discountPct !== null && defaultVariant?.originalPrice && (
                        <span className="text-xs text-zinc-500 line-through mr-1.5">
                          {defaultVariant.originalPrice}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onCustomizeItem(item, 0)}
                        aria-label={`تخصيص ${item.nameAr}`}
                        className="p-2 rounded-xl bg-[#2B2B2D] border border-white/10 hover:border-[#D8A446]/50 text-zinc-300 hover:text-[#D8A446] transition-colors cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onAddToCart(item, defaultVariant.label, defaultVariant.price)
                        }
                        aria-label={`أضف ${item.nameAr} (${defaultVariant.label}) إلى السلة`}
                        className="inline-flex items-center gap-1 px-3 sm:px-4 py-2 rounded-xl bg-[#D8A446] hover:bg-[#C49033] text-[#1F1F20] text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        <span className="hidden sm:inline">أضف للطلب</span>
                        <span className="sm:hidden">أضف</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
