import React, { useState } from 'react';
import { Image as ImageIcon, Plus, Trash2, UtensilsCrossed, X } from 'lucide-react';
import { PRESET_DISH_IMAGES } from '../../data/seedMenu';
import { generateSafeId, validateMenuItemInput } from '../../utils/menuLogic';
import type { MenuCategory, MenuItem, MenuVariant } from '../../types/menu';

interface ItemEditorModalProps {
  item: MenuItem | null;
  categories: MenuCategory[];
  nextSortOrder: number;
  onSave: (item: MenuItem) => Promise<void> | void;
  onClose: () => void;
}

export const ItemEditorModal: React.FC<ItemEditorModalProps> = ({
  item,
  categories,
  nextSortOrder,
  onSave,
  onClose,
}) => {
  const [nameAr, setNameAr] = useState(item?.nameAr ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [imageUrl, setImageUrl] = useState(item?.imageUrl ?? '');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [categoryId, setCategoryId] = useState(
    item?.categoryId ?? categories[0]?.id ?? 'shawarma-meals'
  );
  const [variants, setVariants] = useState<MenuVariant[]>(
    item?.variants?.length ? item.variants.map((v) => ({ ...v })) : [{ label: 'عادي', price: 0 }]
  );
  const [isAvailable, setIsAvailable] = useState(item?.isAvailable ?? true);
  const [isFeatured, setIsFeatured] = useState(item?.isFeatured ?? false);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const handleVariantChange = (
    index: number,
    field: 'label' | 'price' | 'originalPrice',
    raw: string
  ) => {
    setVariants((prev) =>
      prev.map((v, idx) => {
        if (idx !== index) return v;
        if (field === 'price') {
          const parsed = raw === '' ? Number.NaN : Number(raw);
          return { ...v, price: parsed };
        }
        if (field === 'originalPrice') {
          const trimmed = raw.trim();
          if (!trimmed) {
            const { originalPrice: _removed, ...rest } = v;
            return rest;
          }
          return { ...v, originalPrice: Number(trimmed) };
        }
        return { ...v, label: raw };
      })
    );
  };

  const handleAddVariant = () => {
    if (variants.length >= 6) return;
    setVariants((prev) => [...prev, { label: '', price: 0 }]);
  };

  const handleRemoveVariant = (index: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateMenuItemInput({
      nameAr,
      description,
      imageUrl,
      categoryId,
      variants,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors([]);
    setSaving(true);
    try {
      const payload: MenuItem = {
        id: item?.id ?? generateSafeId('item'),
        categoryId,
        nameAr: nameAr.trim(),
        description: description.trim(),
        imageUrl: validation.normalizedImageUrl,
        variants: variants.map((v) => {
          const entry: MenuVariant = {
            label: v.label.trim(),
            price: Number(v.price),
          };
          if (
            typeof v.originalPrice === 'number' &&
            !Number.isNaN(v.originalPrice) &&
            v.originalPrice > entry.price
          ) {
            entry.originalPrice = Number(v.originalPrice);
          }
          return entry;
        }),
        isAvailable,
        isFeatured,
        sortOrder: item?.sortOrder ?? nextSortOrder,
      };
      await onSave(payload);
      onClose();
    } catch (err) {
      setErrors([
        err instanceof Error
          ? err.message
          : 'تعذر حفظ الصنف. تأكد من الصلاحيات وحاول مرة أخرى.',
      ]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={item ? `تعديل ${item.nameAr}` : 'إضافة صنف جديد'}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-xl bg-[#313134] border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-white">
            {item ? 'تعديل الصنف والسعر' : 'إضافة صنف جديد'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التعديل"
            className="w-9 h-9 rounded-xl bg-[#434347] text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {errors.length > 0 && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200 space-y-1"
            >
              {errors.map((err, i) => (
                <p key={i}>• {err}</p>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="item-name" className="block text-xs font-bold text-zinc-300 mb-1.5">
                اسم الصنف *
              </label>
              <input
                id="item-name"
                type="text"
                maxLength={100}
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="مثال: وجبة شاورما عربي فراخ"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="item-category" className="block text-xs font-bold text-zinc-300 mb-1.5">
                القسم *
              </label>
              <select
                id="item-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="item-desc" className="block text-xs font-bold text-zinc-300 mb-1.5">
                الوصف أو المكونات (اختياري)
              </label>
              <textarea
                id="item-desc"
                rows={2}
                maxLength={240}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="مثال: أرز + تومية + مخلل + بطاطس"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
              />
            </div>

            {/* Dish Photo Editor */}
            <div className="sm:col-span-2 space-y-2.5 pt-2 border-t border-white/[0.08]">
              <label htmlFor="item-image-url" className="flex items-center gap-1.5 text-xs font-bold text-zinc-300">
                <ImageIcon className="w-4 h-4 text-[#D8A446]" />
                <span>صورة المنتج</span>
              </label>

              <div className="flex items-start gap-3">
                <div className="w-20 h-14 rounded-xl overflow-hidden bg-[#262628] border border-white/10 shrink-0 flex items-center justify-center">
                  {imageUrl && !previewFailed ? (
                    <img
                      src={imageUrl}
                      alt={nameAr || 'معاينة صورة الصنف'}
                      referrerPolicy="no-referrer"
                      onError={() => setPreviewFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UtensilsCrossed className="w-5 h-5 text-[#D8A446]/60" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <input
                    id="item-image-url"
                    type="text"
                    dir="ltr"
                    maxLength={300}
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setPreviewFailed(false);
                    }}
                    placeholder="https://... أو اختر من الصور الجاهزة أدناه"
                    className="w-full px-3 py-2 rounded-xl bg-[#262628] border border-white/10 text-xs text-white focus:outline-none focus:border-[#D8A446]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_DISH_IMAGES.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => {
                          setImageUrl(preset.url);
                          setPreviewFailed(false);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                          imageUrl === preset.url
                            ? 'bg-[#D8A446] text-[#1F1F20]'
                            : 'bg-[#434347] text-zinc-300 hover:text-white'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Variants / Sizes & Prices */}
          <div className="space-y-3 pt-2 border-t border-white/[0.08]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-extrabold text-white">الأحجام والأسعار *</p>
                <p className="text-xs text-zinc-400">
                  يمكنك إضافة سعر واحد أو عدة أحجام (مثل: M / L / XL أو فينو / سوري)
                </p>
              </div>
              {variants.length < 6 && (
                <button
                  type="button"
                  onClick={handleAddVariant}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#434347] hover:bg-[#545458] text-xs font-bold text-[#D8A446] whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة حجم</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {variants.map((variant, idx) => (
                <div key={idx} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <div className="flex-1 min-w-[120px]">
                    <label htmlFor={`variant-label-${idx}`} className="sr-only">
                      اسم الحجم أو النوع {idx + 1}
                    </label>
                    <input
                      id={`variant-label-${idx}`}
                      type="text"
                      maxLength={40}
                      value={variant.label}
                      onChange={(e) => handleVariantChange(idx, 'label', e.target.value)}
                      placeholder="الحجم/النوع (سوري، L)"
                      className="w-full px-3 py-2 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
                    />
                  </div>

                  <div className="w-24 sm:w-28">
                    <label htmlFor={`variant-price-${idx}`} className="sr-only">
                      السعر الحالي بالجنيه {idx + 1}
                    </label>
                    <input
                      id={`variant-price-${idx}`}
                      type="number"
                      min={0}
                      max={50000}
                      step="1"
                      value={Number.isNaN(variant.price) ? '' : variant.price}
                      onChange={(e) => handleVariantChange(idx, 'price', e.target.value)}
                      placeholder="السعر"
                      className="w-full px-3 py-2 rounded-xl bg-[#262628] border border-white/10 text-sm text-[#D8A446] font-bold tabular-nums focus:outline-none focus:border-[#D8A446]"
                    />
                  </div>

                  <div className="w-28 sm:w-32">
                    <label htmlFor={`variant-orig-price-${idx}`} className="sr-only">
                      السعر قبل الخصم (اختياري) {idx + 1}
                    </label>
                    <input
                      id={`variant-orig-price-${idx}`}
                      type="number"
                      min={0}
                      max={50000}
                      step="1"
                      value={
                        variant.originalPrice === undefined || Number.isNaN(variant.originalPrice)
                          ? ''
                          : variant.originalPrice
                      }
                      onChange={(e) =>
                        handleVariantChange(idx, 'originalPrice', e.target.value)
                      }
                      placeholder="قبل الخصم"
                      className="w-full px-3 py-2 rounded-xl bg-[#262628] border border-white/10 text-xs sm:text-sm text-zinc-400 tabular-nums focus:outline-none focus:border-[#D8A446]"
                    />
                  </div>

                  {variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveVariant(idx)}
                      aria-label={`حذف الحجم رقم ${idx + 1}`}
                      className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-white/[0.08]">
            <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm text-zinc-200">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="w-4 h-4 accent-[#D8A446] rounded"
              />
              <span>متوفر حالياً في المنيو</span>
            </label>

            <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm text-zinc-200">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 accent-[#D8A446] rounded"
              />
              <span>عرض في قسم الأكثر طلباً</span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-[#434347] hover:bg-[#545458] text-sm font-bold text-zinc-200 transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-[#D8A446] hover:bg-[#C49033] disabled:opacity-60 text-[#1F1F20] text-sm font-extrabold transition-colors cursor-pointer"
            >
              {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
