import React, { useState } from 'react';
import { Eye, EyeOff, Flame, Plus, Trash2, UtensilsCrossed } from 'lucide-react';
import { PRESET_DISH_IMAGES } from '../../data/seedMenu';
import {
  calculateDiscountPercent,
  generateSafeId,
  validateOfferInput,
} from '../../utils/menuLogic';
import type { DailyOffer } from '../../types/menu';

interface OffersManagerProps {
  offers: DailyOffer[];
  showOffersAndDiscounts: boolean;
  onToggleOffersVisibility: (enabled: boolean) => Promise<void>;
  onSaveOffer: (offer: DailyOffer) => Promise<void>;
  onDeleteOffer: (offerId: string) => Promise<void>;
}

export const OffersManager: React.FC<OffersManagerProps> = ({
  offers,
  showOffersAndDiscounts,
  onToggleOffersVisibility,
  onSaveOffer,
  onDeleteOffer,
}) => {
  const [titleAr, setTitleAr] = useState('');
  const [description, setDescription] = useState('');
  const [originalPrice, setOriginalPrice] = useState('220');
  const [offerPrice, setOfferPrice] = useState('175');
  const [badgeText, setBadgeText] = useState('عرض اليوم');
  const [imageUrl, setImageUrl] = useState(PRESET_DISH_IMAGES[0]?.url ?? '');
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [togglingVisibility, setTogglingVisibility] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const handleToggleVisibility = async () => {
    setToggleError(null);
    setTogglingVisibility(true);
    try {
      await onToggleOffersVisibility(!showOffersAndDiscounts);
    } catch (err) {
      setToggleError(
        err instanceof Error
          ? err.message
          : 'تعذر تحديث حالة إظهار العروض والخصومات. يرجى المحاولة مرة أخرى.'
      );
    } finally {
      setTogglingVisibility(false);
    }
  };

  const previewDiscount = calculateDiscountPercent(
    Number(originalPrice),
    Number(offerPrice)
  );

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    const origNum = Number(originalPrice);
    const offerNum = Number(offerPrice);

    const check = validateOfferInput({
      titleAr,
      description,
      imageUrl,
      originalPrice: origNum,
      offerPrice: offerNum,
      badgeText,
    });

    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setErrors([]);
    setSaving(true);
    try {
      const nextOrder =
        offers.reduce((max, o) => Math.max(max, o.sortOrder), 0) + 1;

      await onSaveOffer({
        id: generateSafeId('offer'),
        titleAr: titleAr.trim(),
        description: description.trim(),
        imageUrl: check.normalizedImageUrl,
        originalPrice: origNum,
        offerPrice: offerNum,
        badgeText: badgeText.trim(),
        isActive: true,
        sortOrder: nextOrder,
      });

      setTitleAr('');
      setDescription('');
      setOriginalPrice('220');
      setOfferPrice('175');
      setBadgeText('عرض اليوم');
    } catch (err) {
      setErrors([
        err instanceof Error ? err.message : 'تعذر حفظ العرض. يرجى المحاولة مرة أخرى.',
      ]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Master Visibility Control Banner for Offers, Discounts & Combos */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          showOffersAndDiscounts
            ? 'bg-[#363639] border-[#D8A446]/40'
            : 'bg-[#363639] border-white/[0.10]'
        }`}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              showOffersAndDiscounts
                ? 'bg-[#D8A446]/15 text-[#D8A446]'
                : 'bg-[#262628] text-zinc-400'
            }`}
          >
            {showOffersAndDiscounts ? (
              <Eye className="w-5 h-5" />
            ) : (
              <EyeOff className="w-5 h-5" />
            )}
          </div>
          <div className="space-y-1 min-w-0">
            <h3 className="text-base sm:text-lg font-black text-white">
              {showOffersAndDiscounts
                ? 'العروض والخصومات والكومبو ظاهرة حالياً للعملاء'
                : 'العروض والخصومات والكومبو مخفية حالياً عن العملاء'}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              {showOffersAndDiscounts
                ? 'قسم «عروض اليوم والـ Combo» ونسب الخصومات على الأصناف يظهران في واجهة المنيو للزوار. يمكنك إخفاؤها جميعاً في أي وقت دون حذف أي عرض.'
                : 'تم إخفاء قسم «عروض اليوم والـ Combo» ورابط العروض وجميع نسب الخصومات عن العملاء. تبقى جميع عروضك محفوظة بالأسفل ويمكنك تفعيلها وإرجاعها للمنيو في أي وقت بضغطة واحدة.'}
            </p>
            {toggleError && (
              <p role="alert" className="text-xs font-semibold text-red-300 pt-1">
                {toggleError}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleVisibility}
          disabled={togglingVisibility}
          className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-extrabold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer ${
            showOffersAndDiscounts
              ? 'bg-[#262628] hover:bg-[#1F1F20] border border-white/15 text-zinc-200'
              : 'bg-[#D8A446] hover:bg-[#C49033] text-[#1F1F20]'
          }`}
        >
          {showOffersAndDiscounts ? (
            <>
              <EyeOff className="w-4 h-4 shrink-0" />
              <span>
                {togglingVisibility ? 'جاري التحديث...' : 'إخفاء العروض والخصومات عن العملاء'}
              </span>
            </>
          ) : (
            <>
              <Eye className="w-4 h-4 shrink-0" />
              <span>
                {togglingVisibility ? 'جاري التحديث...' : 'إظهار وتفعيل العروض والخصومات'}
              </span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Add Offer Form */}
      <form
        onSubmit={handleCreateOffer}
        className="lg:col-span-5 bg-[#363639] border border-white/[0.08] rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-[#D8A446]" />
          <h3 className="text-lg font-extrabold text-white">إضافة عرض أو Combo جديد</h3>
        </div>

        {errors.length > 0 && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200 space-y-1"
          >
            {errors.map((err, i) => (
              <p key={i}>• {err}</p>
            ))}
          </div>
        )}

        <div>
          <label htmlFor="offer-title" className="block text-xs font-bold text-zinc-300 mb-1.5">
            اسم العرض أو البوكس *
          </label>
          <input
            id="offer-title"
            type="text"
            maxLength={100}
            value={titleAr}
            onChange={(e) => setTitleAr(e.target.value)}
            placeholder="مثال: بوكس اللمة (3 شاورما + بطاطس + تومية)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
          />
        </div>

        <div>
          <label htmlFor="offer-desc" className="block text-xs font-bold text-zinc-300 mb-1.5">
            مكونات العرض
          </label>
          <textarea
            id="offer-desc"
            rows={2}
            maxLength={240}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="اذكر تفاصيل البوكس أو الوجبة المجمّعة..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="offer-orig" className="block text-xs font-bold text-zinc-300 mb-1.5">
              السعر قبل الخصم (ج.م) *
            </label>
            <input
              id="offer-orig"
              type="number"
              min={1}
              max={50000}
              value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-zinc-300 tabular-nums focus:outline-none focus:border-[#D8A446]"
            />
          </div>

          <div>
            <label htmlFor="offer-price" className="block text-xs font-bold text-zinc-300 mb-1.5">
              سعر العرض (ج.م) *
            </label>
            <input
              id="offer-price"
              type="number"
              min={0}
              max={50000}
              value={offerPrice}
              onChange={(e) => setOfferPrice(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-[#D8A446] font-bold tabular-nums focus:outline-none focus:border-[#D8A446]"
            />
          </div>
        </div>

        {previewDiscount !== null && (
          <p className="text-xs font-bold text-emerald-400 tabular-nums">
            نسبة التوفير التي ستظهر للعميل: خصم {previewDiscount}% (وفر{' '}
            {Number(originalPrice) - Number(offerPrice)} ج.م)
          </p>
        )}

        <div>
          <label htmlFor="offer-badge" className="block text-xs font-bold text-zinc-300 mb-1.5">
            عنوان قصير للعرض (اختياري)
          </label>
          <input
            id="offer-badge"
            type="text"
            maxLength={30}
            value={badgeText}
            onChange={(e) => setBadgeText(e.target.value)}
            placeholder="مثال: عرض اليوم، وفر أكثر"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="offer-img" className="block text-xs font-bold text-zinc-300">
            صورة العرض
          </label>
          <input
            id="offer-img"
            type="text"
            dir="ltr"
            maxLength={300}
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://... أو اختر من الصور أدناه"
            className="w-full px-3 py-2 rounded-xl bg-[#262628] border border-white/10 text-xs text-white focus:outline-none focus:border-[#D8A446]"
          />
          <div className="flex flex-wrap gap-1.5">
            {PRESET_DISH_IMAGES.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => setImageUrl(preset.url)}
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

        <button
          type="submit"
          disabled={saving}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#D8A446] hover:bg-[#C49033] disabled:opacity-60 text-[#1F1F20] text-sm font-extrabold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{saving ? 'جاري الحفظ...' : 'إضافة العرض للمنيو'}</span>
        </button>
      </form>

      {/* Active & Inactive Offers List */}
      <div className="lg:col-span-7 bg-[#363639] border border-white/[0.08] rounded-2xl divide-y divide-white/[0.06]">
        {offers.length === 0 ? (
          <div className="p-10 text-center text-sm text-zinc-400">
            لا توجد عروض مضافة حالياً. أضف أول بوكس أو عرض من النموذج المجاور.
          </div>
        ) : (
          offers.map((offer) => {
            const pct = calculateDiscountPercent(offer.originalPrice, offer.offerPrice);
            return (
              <div
                key={offer.id}
                className="p-4 sm:p-5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#262628] border border-white/[0.08] shrink-0 flex items-center justify-center">
                    {offer.imageUrl ? (
                      <img
                        src={offer.imageUrl}
                        alt={offer.titleAr}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UtensilsCrossed className="w-5 h-5 text-[#D8A446]/60" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-extrabold text-white truncate">
                        {offer.titleAr}
                      </p>
                      {pct !== null && (
                        <span className="text-[11px] font-bold text-red-400 tabular-nums shrink-0">
                          -{pct}%
                        </span>
                      )}
                    </div>
                    {offer.description && (
                      <p className="text-xs text-zinc-400 line-clamp-1 mt-0.5">
                        {offer.description}
                      </p>
                    )}
                    <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                      <span className="text-sm font-black text-[#D8A446]">
                        {offer.offerPrice} ج.م
                      </span>
                      <span className="text-xs text-zinc-500 line-through">
                        {offer.originalPrice} ج.م
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onSaveOffer({ ...offer, isActive: !offer.isActive })
                    }
                    aria-label={offer.isActive ? `إيقاف ${offer.titleAr}` : `تفعيل ${offer.titleAr}`}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      offer.isActive
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {offer.isActive ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>مفعّل</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>متوقف</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteOffer(offer.id)}
                    aria-label={`حذف ${offer.titleAr}`}
                    className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
      </div>
    </div>
  );
};
