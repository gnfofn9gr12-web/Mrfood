import React, { useMemo, useState } from 'react';
import {
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  buildCartItemKey,
  calculateDiscountPercent,
  filterMenuItems,
} from '../utils/menuLogic';
import type { CartItem, MenuCategory, MenuItem } from '../types/menu';

interface MenuCatalogProps {
  categories: MenuCategory[];
  items: MenuItem[];
  cart: CartItem[];
  showDiscounts?: boolean;
  onAddToCart: (item: MenuItem, variantLabel: string, unitPrice: number) => void;
  onCustomizeItem: (item: MenuItem, variantIndex: number) => void;
  onUpdateCartQty: (key: string, delta: number) => void;
}

interface MenuItemCardProps {
  item: MenuItem;
  cart: CartItem[];
  showDiscounts?: boolean;
  onAddToCart: (item: MenuItem, variantLabel: string, unitPrice: number) => void;
  onCustomizeItem: (item: MenuItem, variantIndex: number) => void;
  onUpdateCartQty: (key: string, delta: number) => void;
}

const MenuItemCard: React.FC<MenuItemCardProps> = ({
  item,
  cart,
  showDiscounts = false,
  onAddToCart,
  onCustomizeItem,
  onUpdateCartQty,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const safeIdx = selectedIdx < item.variants.length ? selectedIdx : 0;
  const activeVariant = item.variants[safeIdx] || { label: 'عادي', price: 0 };
  const cartKey = buildCartItemKey(item.id, activeVariant.label);
  const cartEntry = cart.find((c) => c.key === cartKey);
  const discountPct = showDiscounts
    ? calculateDiscountPercent(activeVariant.originalPrice, activeVariant.price)
    : null;
  const canCustomize = item.categoryId !== 'addons' && item.categoryId !== 'drinks';

  return (
    <article className="group min-w-0 bg-[#363639] border border-white/[0.08] hover:border-[#D8A446]/35 rounded-2xl overflow-hidden flex flex-row md:flex-col transition-colors">
      {/* Product Photo: Compact Square Thumbnail on Mobile, Wide 16:10 Header on Desktop */}
      <div className="relative w-26 sm:w-32 md:w-full self-stretch md:self-auto md:aspect-[16/10] bg-[#2B2B2D] overflow-hidden shrink-0">
        {item.imageUrl && !imgFailed ? (
          <img
            src={item.imageUrl}
            alt={item.nameAr}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full min-h-[104px] flex items-center justify-center bg-gradient-to-br from-[#3A3A3D] to-[#2B2B2D] text-zinc-500">
            <UtensilsCrossed className="w-7 h-7 md:w-9 md:h-9 text-[#D8A446]/65" />
          </div>
        )}
        <div className="hidden md:block absolute inset-0 bg-gradient-to-t from-[#363639]/70 via-transparent to-transparent pointer-events-none" />
      </div>

      {/* Card Content */}
      <div className="p-3 sm:p-4 md:p-5 flex-1 flex flex-col justify-between gap-2.5 md:gap-4 min-w-0">
        <div className="space-y-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm sm:text-base font-extrabold text-white leading-snug min-w-0 line-clamp-2">
              {item.nameAr}
            </h4>
            <div className="flex flex-col items-end shrink-0 tabular-nums">
              <span className="text-sm sm:text-base font-black text-[#D8A446] whitespace-nowrap">
                {activeVariant.price} ج.م
              </span>
              {discountPct !== null && activeVariant.originalPrice && (
                <span className="text-[11px] font-semibold text-zinc-500 line-through whitespace-nowrap">
                  {activeVariant.originalPrice} ج.م
                </span>
              )}
            </div>
          </div>

          {item.description && (
            <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
              {item.description}
            </p>
          )}

          {discountPct !== null && (
            <p className="text-[11px] font-bold text-red-400 tabular-nums">
              خصم {discountPct}%
            </p>
          )}
        </div>

        <div className="space-y-2 md:space-y-3 pt-2 border-t border-white/[0.06]">
          {/* Multi-variant selector (e.g. M / L / XL or فينو / سوري) */}
          {item.variants.length > 1 && (
            <div
              role="group"
              aria-label={`اختر الحجم أو النوع لصنف ${item.nameAr}`}
              className="flex flex-wrap gap-1.5"
            >
              {item.variants.map((variant, idx) => {
                const isSelected = idx === safeIdx;
                return (
                  <button
                    key={`${variant.label}-${idx}`}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    aria-pressed={isSelected}
                    className={`px-2.5 py-1 md:px-3 md:py-1.5 rounded-lg text-[11px] md:text-xs font-bold transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                      isSelected
                        ? 'bg-[#D8A446] text-[#1F1F20]'
                        : 'bg-[#2B2B2D] text-zinc-300 border border-white/10 hover:border-[#D8A446]/40'
                    }`}
                  >
                    {variant.label} · {variant.price}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            {canCustomize ? (
              <button
                type="button"
                onClick={() => onCustomizeItem(item, safeIdx)}
                aria-label={`تخصيص ${item.nameAr}`}
                className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-zinc-400 hover:text-[#D8A446] transition-colors whitespace-nowrap py-1 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>تخصيص</span>
              </button>
            ) : (
              <span className="text-[11px] sm:text-xs text-zinc-500 truncate">
                {activeVariant.label !== 'عادي'
                  ? activeVariant.label
                  : item.categoryId === 'drinks'
                    ? 'مشروب بارد'
                    : 'إضافة جانبية'}
              </span>
            )}

            {cartEntry ? (
              <div className="inline-flex items-center gap-1.5 bg-[#2B2B2D] border border-[#D8A446]/40 rounded-xl p-0.5 sm:p-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateCartQty(cartKey, 1)}
                  aria-label={`زيادة كمية ${item.nameAr}`}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#D8A446] text-[#1F1F20] flex items-center justify-center hover:bg-[#C49033] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <span className="min-w-[20px] sm:min-w-[24px] text-center text-xs sm:text-sm font-extrabold text-white tabular-nums">
                  {cartEntry.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateCartQty(cartKey, -1)}
                  aria-label={`تقليل كمية ${item.nameAr}`}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#454549] text-zinc-200 flex items-center justify-center hover:bg-zinc-700 transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onAddToCart(item, activeVariant.label, activeVariant.price)
                }
                aria-label={`أضف ${item.nameAr} (${activeVariant.label}) إلى السلة`}
                className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-[#D8A446] md:bg-[#454549] hover:bg-[#D8A446] text-[#1F1F20] md:text-white hover:text-[#1F1F20] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">أضف للسلة</span>
                <span className="sm:hidden">أضف</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

export const MenuCatalog: React.FC<MenuCatalogProps> = ({
  categories,
  items,
  cart,
  showDiscounts = false,
  onAddToCart,
  onCustomizeItem,
  onUpdateCartQty,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const filteredItems = useMemo(
    () =>
      filterMenuItems(items, {
        query: searchQuery,
        categoryId: selectedCategory,
        onlyAvailable: true,
      }),
    [items, searchQuery, selectedCategory]
  );

  const groupedSections = useMemo(() => {
    const visibleCategories =
      selectedCategory === 'all'
        ? activeCategories
        : activeCategories.filter((c) => c.id === selectedCategory);

    return visibleCategories
      .map((cat) => ({
        category: cat,
        items: filteredItems.filter((item) => item.categoryId === cat.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [activeCategories, filteredItems, selectedCategory]);

  return (
    <section id="menu-catalog" className="py-10 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading + Search Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              منيو مطعم مستر فود الكامل
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              تنقل سريعاً بين الأقسام أو خصّص طلبك حسب رغبتك
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <label htmlFor="menu-search" className="sr-only">
              ابحث في المنيو
            </label>
            <Search className="w-4 h-4 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="menu-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث... شاورما، فتة، كريب، كبدة"
              className="w-full pr-10 pl-9 py-2.5 rounded-xl bg-[#363639] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D8A446] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Sticky Horizontal Category Bar (stays pinned under Header while scrolling) */}
        <div className="sticky top-16 z-30 -mx-4 px-4 sm:mx-0 sm:px-0 py-2.5 mb-7 bg-[#2B2B2D]/95 backdrop-blur-md border-b border-white/[0.08]">
          <div
            role="tablist"
            aria-label="أقسام المنيو"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#D8A446] text-[#1F1F20]'
                  : 'bg-[#363639] text-zinc-300 hover:text-white border border-white/[0.08]'
              }`}
            >
              كل الأقسام
            </button>

            {activeCategories.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#D8A446] text-[#1F1F20]'
                      : 'bg-[#363639] text-zinc-300 hover:text-white border border-white/[0.08]'
                  }`}
                >
                  {cat.nameAr}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grouped Menu Sections */}
        {groupedSections.length === 0 ? (
          <div className="bg-[#363639] border border-white/[0.08] rounded-2xl p-12 text-center space-y-3">
            <p className="text-lg font-bold text-white">لا توجد أصناف مطابقة لبحثك</p>
            <p className="text-sm text-zinc-400">
              جرب كتابة كلمة أخرى أو استعرض جميع أقسام المنيو.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="mt-2 inline-flex items-center px-5 py-2.5 rounded-xl bg-[#D8A446] text-[#1F1F20] text-sm font-extrabold hover:bg-[#C49033] transition-colors cursor-pointer"
            >
              عرض كل المنيو
            </button>
          </div>
        ) : (
          <div className="space-y-10 sm:space-y-14">
            {groupedSections.map(({ category, items: sectionItems }) => (
              <div key={category.id} id={`cat-${category.id}`} className="scroll-mt-32">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 pb-3.5 mb-5 border-b border-white/[0.08]">
                  <div className="flex items-baseline gap-3">
                    <h3 className="text-lg sm:text-2xl font-black text-white">
                      {category.nameAr}
                    </h3>
                    <span className="text-xs font-semibold text-zinc-500 tabular-nums">
                      {sectionItems.length} أصناف
                    </span>
                  </div>
                  {category.subtitle && (
                    <p className="text-xs sm:text-sm font-medium text-[#D8A446]">
                      {category.subtitle}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-5">
                  {sectionItems.map((item) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      cart={cart}
                      showDiscounts={showDiscounts}
                      onAddToCart={onAddToCart}
                      onCustomizeItem={onCustomizeItem}
                      onUpdateCartQty={onUpdateCartQty}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
