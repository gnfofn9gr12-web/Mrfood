import React, { useEffect, useRef, useState } from 'react';
import { Bike, Check, Clock, Image as ImageIcon, MapPin, Plus, Save, Trash2 } from 'lucide-react';
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from '../SocialIcons';
import { DEFAULT_DELIVERY_ZONES, HERO_IMAGE_URL, HERO_PRESET_IMAGES } from '../../data/seedMenu';
import {
  formatHourAr,
  generateSafeId,
  getRestaurantOpenStatus,
  validateSettingsInput,
} from '../../utils/menuLogic';
import type { DeliveryZone, RestaurantSettings } from '../../types/menu';

interface SocialSettingsFormProps {
  settings: RestaurantSettings;
  onSave: (updated: RestaurantSettings) => Promise<void> | void;
}

const HOURS_LIST = Array.from({ length: 24 }, (_, h) => h);

export const SocialSettingsForm: React.FC<SocialSettingsFormProps> = ({
  settings,
  onSave,
}) => {
  const [form, setForm] = useState<RestaurantSettings>(() => ({
    ...settings,
    googleMapsUrl: settings.googleMapsUrl ?? '',
    heroImageUrl: settings.heroImageUrl ?? '',
    openHour: settings.openHour ?? 12,
    closeHour: settings.closeHour ?? 2,
    deliveryZones:
      settings.deliveryZones && settings.deliveryZones.length > 0
        ? settings.deliveryZones
        : DEFAULT_DELIVERY_ZONES,
    showOffersAndDiscounts: Boolean(settings.showOffersAndDiscounts),
  }));
  const [isDirty, setIsDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const errorBannerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isDirty) {
      setForm({
        ...settings,
        googleMapsUrl: settings.googleMapsUrl ?? '',
        heroImageUrl: settings.heroImageUrl ?? '',
        openHour: settings.openHour ?? 12,
        closeHour: settings.closeHour ?? 2,
        deliveryZones:
          settings.deliveryZones && settings.deliveryZones.length > 0
            ? settings.deliveryZones
            : DEFAULT_DELIVERY_ZONES,
        showOffersAndDiscounts: Boolean(settings.showOffersAndDiscounts),
      });
    }
  }, [settings, isDirty]);

  const updateField = (key: keyof RestaurantSettings, value: string | number) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
    setSavedNotice(false);
  };

  const zones: DeliveryZone[] = form.deliveryZones ?? [];

  const updateZone = (
    idx: number,
    field: 'nameAr' | 'fee' | 'estimatedMinutes',
    raw: string
  ) => {
    setForm((prev) => {
      const nextZones = (prev.deliveryZones ?? []).map((z, i) => {
        if (i !== idx) return z;
        if (field === 'nameAr') return { ...z, nameAr: raw };
        return { ...z, [field]: raw === '' ? 0 : Number(raw) };
      });
      return { ...prev, deliveryZones: nextZones };
    });
    setIsDirty(true);
    setSavedNotice(false);
  };

  const handleAddZone = () => {
    if (zones.length >= 12) return;
    setForm((prev) => ({
      ...prev,
      deliveryZones: [
        ...(prev.deliveryZones ?? []),
        {
          id: generateSafeId('zone'),
          nameAr: '',
          fee: 15,
          estimatedMinutes: 30,
        },
      ],
    }));
    setIsDirty(true);
    setSavedNotice(false);
  };

  const handleRemoveZone = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      deliveryZones: (prev.deliveryZones ?? []).filter((_, i) => i !== idx),
    }));
    setIsDirty(true);
    setSavedNotice(false);
  };

  const liveOpenPreview = getRestaurantOpenStatus(
    form.openHour ?? 12,
    form.closeHour ?? 2
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateSettingsInput(form);
    if (!result.valid) {
      setErrors(result.errors);
      setTimeout(() => {
        errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 0);
      return;
    }

    setErrors([]);
    setSaving(true);
    try {
      await onSave(result.sanitized);
      setForm(result.sanitized);
      setIsDirty(false);
      setSavedNotice(true);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      const friendlyError = rawMsg.includes('permission-denied') || rawMsg.includes('Missing or insufficient permissions')
        ? 'تعذر الحفظ في السحابة لعدم توفر صلاحية المدير لهذا الحساب. يرجى تسجيل الخروج وإعادة تسجيل الدخول بحساب المدير.'
        : 'حدث خطأ أثناء حفظ الإعدادات. يرجى المحاولة مرة أخرى.';
      setErrors([friendlyError]);
      setTimeout(() => {
        errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 0);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {errors.length > 0 && (
        <div
          ref={errorBannerRef}
          role="alert"
          className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200 space-y-1"
        >
          {errors.map((err, i) => (
            <p key={i}>• {err}</p>
          ))}
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-200 flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>تم حفظ نصوص الواجهة، مناطق التوصيل، مواعيد العمل، وروابط السوشيال ميديا فوراً.</span>
        </div>
      )}

      {/* Editable Hero Headline & Intro Copy */}
      <div className="bg-[#363639] border border-white/[0.08] rounded-2xl p-6 space-y-5">
        <div>
          <h3 className="text-lg font-extrabold text-white">
            نصوص الواجهة الرئيسية (العنوان والوصف الترحيبي)
          </h3>
          <p className="text-sm text-zinc-400 mt-1">
            عدّل اسم المطعم والعنوان الذهبي والوصف الذي يظهر للعملاء في أعلى الصفحة الرئيسية.
          </p>
        </div>

        {/* Live Hero Text Preview */}
        <div className="rounded-xl bg-[#262628] border border-white/[0.06] p-4 sm:p-5 space-y-1.5">
          <p className="text-xs font-semibold text-zinc-500">معاينة مباشرة لشكل النص في المنيو:</p>
          <p className="text-xl sm:text-2xl font-black text-white leading-snug">
            {form.nameAr || 'اسم المطعم'}
            {form.heroSubtitle && (
              <span className="block text-[#D8A446] mt-0.5">{form.heroSubtitle}</span>
            )}
          </p>
          {form.heroDescription && (
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed pt-1">
              {form.heroDescription}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-name-ar" className="block text-xs font-bold text-zinc-200 mb-1.5">
              اسم المطعم الرئيسي (باللون الأبيض) *
            </label>
            <input
              id="settings-name-ar"
              type="text"
              maxLength={80}
              value={form.nameAr}
              onChange={(e) => updateField('nameAr', e.target.value)}
              placeholder="مطعم مستر فود"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
            />
          </div>

          <div>
            <label htmlFor="settings-hero-subtitle" className="block text-xs font-bold text-zinc-200 mb-1.5">
              العنوان الترحيبي (باللون الذهبي)
            </label>
            <input
              id="settings-hero-subtitle"
              type="text"
              maxLength={140}
              value={form.heroSubtitle}
              onChange={(e) => updateField('heroSubtitle', e.target.value)}
              placeholder="طعم الشاورما والغربي على أصوله"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-[#D8A446] font-bold focus:outline-none focus:border-[#D8A446]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="settings-hero-description" className="flex items-center justify-between text-xs font-bold text-zinc-200 mb-1.5">
              <span>الوصف الترحيبي أسفل العنوان</span>
              <span className="text-zinc-500 font-normal tabular-nums">
                {form.heroDescription.length} / 360
              </span>
            </label>
            <textarea
              id="settings-hero-description"
              rows={3}
              maxLength={360}
              value={form.heroDescription}
              onChange={(e) => updateField('heroDescription', e.target.value)}
              placeholder="اكتب نبذة جذابة عن أصناف المطعم وطريقة الطلب..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white leading-relaxed focus:outline-none focus:border-[#D8A446]"
            />
          </div>

          {/* Editable Hero Showcase Image */}
          <div className="md:col-span-2 pt-3 border-t border-white/[0.06] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="settings-hero-image"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-200"
              >
                <ImageIcon className="w-4 h-4 text-[#D8A446]" />
                <span>صورة الواجهة الرئيسية للمطعم (اختياري)</span>
              </label>
              {form.heroImageUrl && (
                <button
                  type="button"
                  onClick={() => updateField('heroImageUrl', '')}
                  className="text-[11px] font-bold text-zinc-400 hover:text-[#D8A446] cursor-pointer"
                >
                  استعادة الصورة الافتراضية
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-4 h-28 rounded-xl overflow-hidden bg-[#262628] border border-white/10">
                <img
                  src={form.heroImageUrl?.trim() || HERO_IMAGE_URL}
                  alt="معاينة صورة الواجهة الرئيسية"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-8 space-y-2.5">
                <input
                  id="settings-hero-image"
                  type="text"
                  dir="ltr"
                  maxLength={300}
                  value={form.heroImageUrl ?? ''}
                  onChange={(e) => updateField('heroImageUrl', e.target.value)}
                  placeholder="https://... أو اختر من الصور الجاهزة بالأسفل"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-xs text-white focus:outline-none focus:border-[#D8A446]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {HERO_PRESET_IMAGES.map((preset) => {
                    const isSelected =
                      (preset.url === HERO_IMAGE_URL && !form.heroImageUrl) ||
                      form.heroImageUrl === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() =>
                          updateField(
                            'heroImageUrl',
                            preset.url === HERO_IMAGE_URL ? '' : preset.url
                          )
                        }
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#D8A446] border-[#D8A446] text-[#1F1F20]'
                            : 'bg-[#262628] border-white/10 text-zinc-300 hover:border-white/25'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
          <span className="text-xs font-semibold text-zinc-400">
            {isDirty
              ? 'اضغط حفظ لتطبيق تعديلات النص على المنيو فوراً'
              : savedNotice
                ? 'تم حفظ التعديلات بنجاح'
                : 'جميع النصوص محفوظة'}
          </span>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D8A446] hover:bg-[#C49033] disabled:opacity-60 text-[#1F1F20] text-sm font-extrabold transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ نصوص الواجهة'}</span>
          </button>
        </div>
      </div>

      {/* Delivery Zones & Fees Manager */}
      <div className="bg-[#363639] border border-white/[0.08] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Bike className="w-5 h-5 text-[#D8A446]" />
              <h3 className="text-lg font-extrabold text-white">
                مناطق التوصيل ورسومها
              </h3>
            </div>
            <p className="text-sm text-zinc-400 mt-1">
              يختار العميل منطقته داخل السلة ليحسب الموقع رسوم التوصيل والإجمالي تلقائياً في فاتورة الواتساب.
            </p>
          </div>
          {zones.length < 12 && (
            <button
              type="button"
              onClick={handleAddZone}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#454549] hover:bg-[#58585C] text-xs font-bold text-[#D8A446] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة منطقة</span>
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {zones.map((zone, idx) => (
            <div
              key={zone.id}
              className="grid grid-cols-12 gap-2 items-center bg-[#262628] border border-white/[0.07] rounded-xl p-2.5"
            >
              <div className="col-span-12 sm:col-span-6">
                <label htmlFor={`zone-name-${idx}`} className="sr-only">
                  اسم منطقة التوصيل {idx + 1}
                </label>
                <input
                  id={`zone-name-${idx}`}
                  type="text"
                  maxLength={60}
                  value={zone.nameAr}
                  onChange={(e) => updateZone(idx, 'nameAr', e.target.value)}
                  placeholder="اسم المنطقة (مثال: المنشية)"
                  className="w-full px-3 py-2 rounded-lg bg-[#363639] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
                />
              </div>

              <div className="col-span-5 sm:col-span-3">
                <label htmlFor={`zone-fee-${idx}`} className="sr-only">
                  رسوم التوصيل بالجنيه {idx + 1}
                </label>
                <div className="relative">
                  <input
                    id={`zone-fee-${idx}`}
                    type="number"
                    min={0}
                    max={500}
                    value={zone.fee}
                    onChange={(e) => updateZone(idx, 'fee', e.target.value)}
                    placeholder="الرسوم"
                    className="w-full px-3 py-2 rounded-lg bg-[#363639] border border-white/10 text-sm text-[#D8A446] font-bold tabular-nums focus:outline-none focus:border-[#D8A446]"
                  />
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-zinc-500 pointer-events-none">
                    ج.م
                  </span>
                </div>
              </div>

              <div className="col-span-5 sm:col-span-2">
                <label htmlFor={`zone-min-${idx}`} className="sr-only">
                  وقت التوصيل بالدقائق {idx + 1}
                </label>
                <div className="relative">
                  <input
                    id={`zone-min-${idx}`}
                    type="number"
                    min={5}
                    max={180}
                    value={zone.estimatedMinutes}
                    onChange={(e) => updateZone(idx, 'estimatedMinutes', e.target.value)}
                    placeholder="دقيقة"
                    className="w-full px-3 py-2 rounded-lg bg-[#363639] border border-white/10 text-sm text-zinc-200 tabular-nums focus:outline-none focus:border-[#D8A446]"
                  />
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-zinc-500 pointer-events-none">
                    د
                  </span>
                </div>
              </div>

              <div className="col-span-2 sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleRemoveZone(idx)}
                  aria-label={`حذف منطقة ${zone.nameAr || idx + 1}`}
                  className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Automatic Open / Closed Schedule */}
      <div className="bg-[#363639] border border-white/[0.08] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#D8A446]" />
              <h3 className="text-lg font-extrabold text-white">
                مواعيد الفتح والإغلاق التلقائية
              </h3>
            </div>
            <p className="text-sm text-zinc-400 mt-1">
              يظهر للعملاء مؤشر تلقائي «مفتوح الآن» أو «مغلق حالياً» بناءً على هذه المواعيد.
            </p>
          </div>
          <span
            className={`text-xs font-extrabold ${
              liveOpenPreview.isOpen ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            الحالة الآن: {liveOpenPreview.labelAr} ({liveOpenPreview.detailAr})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-open-hour" className="block text-xs font-bold text-zinc-300 mb-1.5">
              ساعة الفتح اليومية
            </label>
            <select
              id="settings-open-hour"
              value={form.openHour ?? 12}
              onChange={(e) => updateField('openHour', Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
            >
              {HOURS_LIST.map((h) => (
                <option key={h} value={h}>
                  {formatHourAr(h)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="settings-close-hour" className="block text-xs font-bold text-zinc-300 mb-1.5">
              ساعة الإغلاق اليومية
            </label>
            <select
              id="settings-close-hour"
              value={form.closeHour ?? 2}
              onChange={(e) => updateField('closeHour', Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
            >
              {HOURS_LIST.map((h) => (
                <option key={h} value={h}>
                  {formatHourAr(h)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Social Media Links Section */}
      <div className="bg-[#363639] border border-white/[0.08] rounded-2xl p-6 space-y-6">
        <div>
          <h3 className="text-lg font-extrabold text-white">
            روابط السوشيال ميديا والتواصل المباشر
          </h3>
          <p className="text-sm text-zinc-400 mt-1">
            عدّل رقم الواتساب ورابط الفيسبوك، ويمكنك إضافة رابط إنستجرام أو تيك توك في أي وقت ليظهر تلقائياً للعملاء في المنيو.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* WhatsApp */}
          <div className="space-y-1.5">
            <label
              htmlFor="settings-whatsapp"
              className="flex items-center justify-between text-xs font-bold text-zinc-200"
            >
              <span className="inline-flex items-center gap-2">
                <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                <span>رقم الواتساب (لاستلام الطلبات)</span>
              </span>
              <span className="text-zinc-400 font-normal">
                {form.whatsapp.trim() ? 'يظهر في المنيو' : 'غير مضاف'}
              </span>
            </label>
            <input
              id="settings-whatsapp"
              type="text"
              dir="ltr"
              maxLength={30}
              value={form.whatsapp}
              onChange={(e) => updateField('whatsapp', e.target.value)}
              placeholder="01098224657"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white tabular-nums focus:outline-none focus:border-[#D8A446]"
            />
          </div>

          {/* Facebook */}
          <div className="space-y-1.5">
            <label
              htmlFor="settings-facebook"
              className="flex items-center justify-between text-xs font-bold text-zinc-200"
            >
              <span className="inline-flex items-center gap-2">
                <FacebookIcon className="w-4 h-4 text-[#1877F2]" />
                <span>رابط صفحة فيسبوك</span>
              </span>
              <span className="text-zinc-400 font-normal">
                {form.facebookUrl.trim() ? 'مُفعّل في المنيو' : 'مخفي حتى إضافة رابط'}
              </span>
            </label>
            <input
              id="settings-facebook"
              type="text"
              dir="ltr"
              maxLength={300}
              value={form.facebookUrl}
              onChange={(e) => updateField('facebookUrl', e.target.value)}
              placeholder="https://facebook.com/mrfood"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
            />
          </div>

          {/* Instagram */}
          <div className="space-y-1.5">
            <label
              htmlFor="settings-instagram"
              className="flex items-center justify-between text-xs font-bold text-zinc-200"
            >
              <span className="inline-flex items-center gap-2">
                <InstagramIcon className="w-4 h-4 text-[#E4405F]" />
                <span>رابط إنستجرام (اختياري)</span>
              </span>
              <span
                className={
                  form.instagramUrl.trim()
                    ? 'text-[#D8A446] font-semibold'
                    : 'text-zinc-400 font-normal'
                }
              >
                {form.instagramUrl.trim() ? 'مُفعّل ويظهر للعملاء' : 'أضف الرابط ليظهر'}
              </span>
            </label>
            <input
              id="settings-instagram"
              type="text"
              dir="ltr"
              maxLength={300}
              value={form.instagramUrl}
              onChange={(e) => updateField('instagramUrl', e.target.value)}
              placeholder="https://instagram.com/mrfood.eg"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
            />
          </div>

          {/* TikTok */}
          <div className="space-y-1.5">
            <label
              htmlFor="settings-tiktok"
              className="flex items-center justify-between text-xs font-bold text-zinc-200"
            >
              <span className="inline-flex items-center gap-2">
                <TikTokIcon className="w-4 h-4 text-white" />
                <span>رابط تيك توك (اختياري)</span>
              </span>
              <span
                className={
                  form.tiktokUrl.trim()
                    ? 'text-[#D8A446] font-semibold'
                    : 'text-zinc-400 font-normal'
                }
              >
                {form.tiktokUrl.trim() ? 'مُفعّل ويظهر للعملاء' : 'أضف الرابط ليظهر'}
              </span>
            </label>
            <input
              id="settings-tiktok"
              type="text"
              dir="ltr"
              maxLength={300}
              value={form.tiktokUrl}
              onChange={(e) => updateField('tiktokUrl', e.target.value)}
              placeholder="https://tiktok.com/@mrfood.eg"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
            />
          </div>
        </div>
      </div>

      {/* Restaurant Identity & Branch Details */}
      <div className="bg-[#363639] border border-white/[0.08] rounded-2xl p-6 space-y-5">
        <div>
          <h3 className="text-lg font-extrabold text-white">بيانات وهوية المطعم</h3>
          <p className="text-sm text-zinc-400 mt-1">
            تظهر هذه البيانات في أعلى وأسفل المنيو الإلكتروني وعلى بوستر الـ QR.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-name-en" className="block text-xs font-bold text-zinc-300 mb-1.5">
              اسم المطعم بالإنجليزي *
            </label>
            <input
              id="settings-name-en"
              type="text"
              dir="ltr"
              maxLength={60}
              value={form.nameEn}
              onChange={(e) => updateField('nameEn', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white font-latin focus:outline-none focus:border-[#D8A446]"
            />
          </div>

          <div>
            <label htmlFor="settings-tagline" className="block text-xs font-bold text-zinc-300 mb-1.5">
              الشعار النصي (Tagline)
            </label>
            <input
              id="settings-tagline"
              type="text"
              dir="ltr"
              maxLength={100}
              value={form.tagline}
              onChange={(e) => updateField('tagline', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white font-latin focus:outline-none focus:border-[#D8A446]"
            />
          </div>

          <div>
            <label htmlFor="settings-phone" className="block text-xs font-bold text-zinc-300 mb-1.5">
              رقم التليفون للاتصال المباشر
            </label>
            <input
              id="settings-phone"
              type="text"
              dir="ltr"
              maxLength={30}
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white tabular-nums focus:outline-none focus:border-[#D8A446]"
            />
          </div>

          <div>
            <label htmlFor="settings-address" className="block text-xs font-bold text-zinc-300 mb-1.5">
              العنوان
            </label>
            <input
              id="settings-address"
              type="text"
              maxLength={200}
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="settings-hours" className="block text-xs font-bold text-zinc-300 mb-1.5">
              نص مواعيد العمل المعروض للعملاء
            </label>
            <input
              id="settings-hours"
              type="text"
              maxLength={120}
              value={form.workingHours}
              onChange={(e) => updateField('workingHours', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="settings-google-maps"
              className="flex items-center justify-between text-xs font-bold text-zinc-300 mb-1.5"
            >
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#D8A446]" />
                <span>رابط موقع الفرع على خرائط جوجل (Google Maps)</span>
              </span>
              <span className="text-zinc-500 font-normal">
                اختياري — يظهر في الفوتر وبطاقة الاستلام من الفرع
              </span>
            </label>
            <input
              id="settings-google-maps"
              type="text"
              dir="ltr"
              maxLength={300}
              value={form.googleMapsUrl ?? ''}
              onChange={(e) => updateField('googleMapsUrl', e.target.value)}
              placeholder="https://maps.app.goo.gl/..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D8A446] hover:bg-[#C49033] disabled:opacity-60 text-[#1F1F20] text-sm font-extrabold transition-colors cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'جاري الحفظ...' : 'حفظ جميع الإعدادات ومناطق التوصيل'}</span>
        </button>
      </div>
    </form>
  );
};
