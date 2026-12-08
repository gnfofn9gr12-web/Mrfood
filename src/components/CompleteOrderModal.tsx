import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, ShoppingBag, Sparkles, UtensilsCrossed, X } from 'lucide-react';
import { calculateCartTotals, getUpsellAddonGroups } from '../utils/menuLogic';
import type { CartItem, MenuItem } from '../types/menu';

interface CompleteOrderModalProps {
  isOpen: boolean;
  lastAddedItem: { nameAr: string; variantLabel: string; itemId: string } | null;
  items: MenuItem[];
  cart: CartItem[];
  onAddAddon: (item: MenuItem, variantLabel: string, unitPrice: number) => void;
  onUpdateCartQty: (key: string, delta: number) => void;
  onProceedToCart: () => void;
  onClose: () => void;
}

interface AddonRowProps {
  item: MenuItem;
  cart: CartItem[];
  onAddAddon: (item: MenuItem, variantLabel: string, unitPrice: number) => void;
  onUpdateCartQty: (key: string, delta: number) => void;
}

const AddonRow: React.FC<AddonRowProps> = ({
  item,
  cart,
  onAddAddon,
  onUpdateCartQty,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const defaultVariant = item.variants[0] || { label: 'عادي', price: 0 };
  const cartKey = `${item.id}__${defaultVariant.label}`;
  const cartEntry = cart.find((c) => c.key === cartKey);

  return (
    <div className="bg-[#232328] border border-white/[0.08] hover:border-[#F5A61C]/30 rounded-xl p-3 flex items-center gap-3 transition-colors">
      <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#18181B] border border-white/[0.06] shrink-0 flex items-center justify-center">
        {item.imageUrl && !imgFailed ? (
          <img
            src={item.imageUrl}
            alt={item.nameAr}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <UtensilsCrossed className="w-6 h-6 text-[#F5A61C]/65" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-extrabold text-white truncate">{item.nameAr}</p>
        {item.description && (
          <p className="text-xs text-zinc-400 line-clamp-1 mt-0.5">{item.description}</p>
        )}
        <p className="text-sm font-black text-[#F5A61C] tabular-nums mt-1">
          +{defaultVariant.price} ج.م
        </p>
      </div>

      <div className="shrink-0">
        {cartEntry ? (
          <div className="inline-flex items-center gap-1.5 bg-[#161618] border border-[#F5A61C]/40 rounded-xl p-1">
            <button
              type="button"
              onClick={() => onUpdateCartQty(cartKey, 1)}
              aria-label={`زيادة ${item.nameAr}`}
              className="w-7 h-7 rounded-lg bg-[#F5A61C] text-[#141416] flex items-center justify-center hover:bg-[#E0920D] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <span className="min-w-[20px] text-center text-xs font-extrabold text-white tabular-nums">
              {cartEntry.quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateCartQty(cartKey, -1)}
              aria-label={`تقليل ${item.nameAr}`}
              className="w-7 h-7 rounded-lg bg-[#28282E] text-zinc-200 flex items-center justify-center hover:bg-zinc-700 transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onAddAddon(item, defaultVariant.label, defaultVariant.price)}
            aria-label={`إضافة ${item.nameAr} إلى الطلب`}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#2B2B33] hover:bg-[#F5A61C] text-white hover:text-[#141416] text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة</span>
          </button>
        )}
      </div>
    </div>
  );
};

export const CompleteOrderModal: React.FC<CompleteOrderModalProps> = ({
  isOpen,
  lastAddedItem,
  items,
  cart,
  onAddAddon,
  onUpdateCartQty,
  onProceedToCart,
  onClose,
}) => {
  const { coreAddons, drinkSuggestions, sideSuggestions } = useMemo(
    () => getUpsellAddonGroups(items, lastAddedItem?.itemId),
    [items, lastAddedItem?.itemId]
  );

  if (!isOpen) return null;

  const { itemCount, subtotal } = calculateCartTotals(cart);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="كمّل طلبك بإضافات"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full sm:max-w-lg bg-[#1B1B1F] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[88vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            {lastAddedItem && (
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  تمت إضافة «{lastAddedItem.nameAr}» إلى سلتك
                </span>
              </p>
            )}
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#F5A61C] shrink-0" />
              <h2 className="text-lg sm:text-xl font-black text-white">كمّل طلبك</h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400">
              اختر من الإضافات الطازجة والمشروبات الباردة والمقرمشات الجانبية لتكمل وجبتك
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق قائمة الإضافات"
            className="w-9 h-9 rounded-xl bg-[#26262C] text-zinc-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Add-ons List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {coreAddons.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-extrabold text-[#F5A61C]">
                  إضافات مستر فود
                </h3>
                <span className="text-xs text-zinc-500">بطاطس وتومية طازجة</span>
              </div>
              <div className="space-y-2.5">
                {coreAddons.map((addon) => (
                  <AddonRow
                    key={addon.id}
                    item={addon}
                    cart={cart}
                    onAddAddon={onAddAddon}
                    onUpdateCartQty={onUpdateCartQty}
                  />
                ))}
              </div>
            </div>
          )}

          {drinkSuggestions.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-extrabold text-sky-400">
                  مشروبات باردة مع وجبتك
                </h3>
                <span className="text-xs text-zinc-500">مثلجة ومنعشة</span>
              </div>
              <div className="space-y-2.5">
                {drinkSuggestions.map((drink) => (
                  <AddonRow
                    key={drink.id}
                    item={drink}
                    cart={cart}
                    onAddAddon={onAddAddon}
                    onUpdateCartQty={onUpdateCartQty}
                  />
                ))}
              </div>
            </div>
          )}

          {sideSuggestions.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-extrabold text-white">
                  مقرمشات وساندوتشات جانبية
                </h3>
                <span className="text-xs text-zinc-500">تليق مع وجبتك</span>
              </div>
              <div className="space-y-2.5">
                {sideSuggestions.map((side) => (
                  <AddonRow
                    key={side.id}
                    item={side}
                    cart={cart}
                    onAddAddon={onAddAddon}
                    onUpdateCartQty={onUpdateCartQty}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-5 border-t border-white/[0.08] bg-[#161618] space-y-3">
          <button
            type="button"
            onClick={onProceedToCart}
            className="w-full flex items-center justify-between gap-3 px-5 py-3.5 rounded-xl bg-[#F5A61C] hover:bg-[#E0920D] text-[#141416] text-sm font-extrabold transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              <span>مراجعة وإرسال الطلب ({itemCount})</span>
            </span>
            <span className="tabular-nums font-black">{subtotal} ج.م</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[#232328] hover:bg-[#2C2C33] text-xs font-bold text-zinc-200 transition-colors cursor-pointer"
          >
            متابعة تصفح المنيو
          </button>
        </div>
      </div>
    </div>
  );
};
