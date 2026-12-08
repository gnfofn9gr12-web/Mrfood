import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, UtensilsCrossed, X } from 'lucide-react';
import { DISH_CUSTOMIZATION_OPTIONS } from '../data/seedMenu';
import { calculateCustomizedUnitPrice } from '../utils/menuLogic';
import type { DishCustomizationOption, MenuItem } from '../types/menu';

interface DishCustomizeModalProps {
  item: MenuItem | null;
  initialVariantIndex?: number;
  onConfirmAdd: (params: {
    item: MenuItem;
    variantLabel: string;
    unitPrice: number;
    quantity: number;
    customizations: string[];
  }) => void;
  onClose: () => void;
}

export const DishCustomizeModal: React.FC<DishCustomizeModalProps> = ({
  item,
  initialVariantIndex = 0,
  onConfirmAdd,
  onClose,
}) => {
  const [variantIdx, setVariantIdx] = useState(initialVariantIndex);
  const [spiceId, setSpiceId] = useState<string>('opt-regular');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [imgFailed, setImgFailed] = useState(false);

  const spiceOptions = useMemo(
    () => DISH_CUSTOMIZATION_OPTIONS.filter((o) => o.group === 'spice'),
    []
  );
  const excludeOptions = useMemo(
    () => DISH_CUSTOMIZATION_OPTIONS.filter((o) => o.group === 'exclude'),
    []
  );
  const extraOptions = useMemo(
    () => DISH_CUSTOMIZATION_OPTIONS.filter((o) => o.group === 'extra'),
    []
  );

  if (!item) return null;

  const safeIdx = variantIdx < item.variants.length ? variantIdx : 0;
  const activeVariant = item.variants[safeIdx] || { label: 'عادي', price: 0 };

  const selectedOptionObjects: DishCustomizationOption[] = [
    ...spiceOptions.filter((o) => o.id === spiceId),
    ...DISH_CUSTOMIZATION_OPTIONS.filter(
      (o) => o.group !== 'spice' && selectedIds.includes(o.id)
    ),
  ];

  const unitPrice = calculateCustomizedUnitPrice(
    activeVariant.price,
    selectedOptionObjects
  );
  const lineTotal = unitPrice * quantity;

  const toggleOption = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    const labels: string[] = [];
    const chosenSpice = spiceOptions.find((o) => o.id === spiceId);
    if (chosenSpice && chosenSpice.id !== 'opt-regular') {
      labels.push(chosenSpice.label);
    }
    for (const opt of DISH_CUSTOMIZATION_OPTIONS) {
      if (opt.group !== 'spice' && selectedIds.includes(opt.id)) {
        labels.push(opt.label);
      }
    }
    const cleanNote = customNote.trim().slice(0, 60);
    if (cleanNote) {
      labels.push(cleanNote);
    }

    onConfirmAdd({
      item,
      variantLabel: activeVariant.label,
      unitPrice,
      quantity,
      customizations: labels,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`تخصيص ${item.nameAr}`}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full sm:max-w-lg bg-[#1B1B1F] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#151518] border border-white/[0.08] shrink-0 flex items-center justify-center">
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
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-white truncate">
                {item.nameAr}
              </h2>
              <p className="text-xs text-zinc-400 truncate mt-0.5">
                {item.description || 'خصّص طلبك ليصل للمطبخ تماماً كما تحب'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التخصيص"
            className="w-9 h-9 rounded-xl bg-[#26262C] text-zinc-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Size / Bread Variant Selector */}
          {item.variants.length > 1 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-extrabold text-zinc-300">اختر الحجم أو النوع</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {item.variants.map((v, idx) => {
                  const isActive = idx === safeIdx;
                  return (
                    <button
                      key={`${v.label}-${idx}`}
                      type="button"
                      onClick={() => setVariantIdx(idx)}
                      aria-pressed={isActive}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-extrabold transition-colors tabular-nums cursor-pointer ${
                        isActive
                          ? 'bg-[#F5A61C]/15 border-[#F5A61C] text-[#F5A61C]'
                          : 'bg-[#232328] border-white/10 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      {v.label} · {v.price} ج.م
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Spice Preference */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold text-zinc-300">درجة الشطة</h3>
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="درجة الشطة">
              {spiceOptions.map((opt) => {
                const isSelected = spiceId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSpiceId(opt.id)}
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F5A61C]/15 border-[#F5A61C] text-[#F5A61C]'
                        : 'bg-[#232328] border-white/10 text-zinc-200 hover:border-white/25'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Free Exclusions */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold text-zinc-300">
              تعديلات سريعة (بدون رسوم)
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {excludeOptions.map((opt) => {
                const isSelected = selectedIds.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleOption(opt.id)}
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F5A61C]/15 border-[#F5A61C] text-[#F5A61C]'
                        : 'bg-[#232328] border-white/10 text-zinc-200 hover:border-white/25'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paid Extras */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold text-zinc-300">إضافات داخل الصنف</h3>
            <div className="space-y-2">
              {extraOptions.map((opt) => {
                const isSelected = selectedIds.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleOption(opt.id)}
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F5A61C]/15 border-[#F5A61C] text-white'
                        : 'bg-[#232328] border-white/10 text-zinc-200 hover:border-white/25'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                          isSelected
                            ? 'bg-[#F5A61C] border-[#F5A61C] text-[#141416]'
                            : 'border-white/20 bg-[#161618]'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span>{opt.label}</span>
                    </span>
                    <span className="text-[#F5A61C] font-extrabold tabular-nums whitespace-nowrap">
                      +{opt.priceDelta} ج.م
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Custom Kitchen Note */}
          <div>
            <label
              htmlFor="dish-custom-note"
              className="block text-xs font-extrabold text-zinc-300 mb-1.5"
            >
              ملاحظة خاصة للمطبخ (اختياري)
            </label>
            <input
              id="dish-custom-note"
              type="text"
              maxLength={60}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="مثال: عيش محمص زيادة أو صوص جانبي"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#232328] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F5A61C]"
            />
          </div>
        </div>

        {/* Sticky Footer CTA */}
        <div className="p-4 sm:p-5 border-t border-white/[0.08] bg-[#161618] flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 bg-[#232328] border border-white/10 rounded-xl p-1 shrink-0">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              aria-label="زيادة الكمية"
              className="w-9 h-9 rounded-lg bg-[#F5A61C] text-[#141416] flex items-center justify-center hover:bg-[#E0920D] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <span className="min-w-[26px] text-center text-sm font-black text-white tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="تقليل الكمية"
              className="w-9 h-9 rounded-lg bg-[#2D2D35] text-zinc-200 flex items-center justify-center hover:bg-zinc-700 cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 flex items-center justify-between gap-2 px-5 py-3 rounded-xl bg-[#F5A61C] hover:bg-[#E0920D] text-[#141416] text-sm font-extrabold transition-colors cursor-pointer"
          >
            <span>إضافة للسلة</span>
            <span className="tabular-nums font-black">{lineTotal} ج.م</span>
          </button>
        </div>
      </div>
    </div>
  );
};
