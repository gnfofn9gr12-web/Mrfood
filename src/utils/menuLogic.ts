import type {
  CartItem,
  DailyOffer,
  DeliveryZone,
  DishCustomizationOption,
  FulfillmentType,
  MenuItem,
  MenuVariant,
  RestaurantSettings,
} from '../types/menu';

/**
 * Normalizes Arabic text for forgiving search (alef variants, teh marbuta, alef maksura).
 */
export function normalizeArabicText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '');
}

/**
 * Filters menu items by category, availability, and Arabic-normalized search query.
 */
export function filterMenuItems(
  items: MenuItem[],
  options: {
    query?: string;
    categoryId?: string;
    onlyAvailable?: boolean;
  }
): MenuItem[] {
  const { query = '', categoryId = 'all', onlyAvailable = false } = options;
  const normalizedQuery = normalizeArabicText(query);

  return items
    .filter((item) => {
      if (onlyAvailable && !item.isAvailable) return false;
      if (categoryId !== 'all' && item.categoryId !== categoryId) return false;
      if (!normalizedQuery) return true;
      const hay = normalizeArabicText(`${item.nameAr} ${item.description}`);
      return hay.includes(normalizedQuery);
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Normalizes Egyptian/international phone digits for WhatsApp wa.me links.
 * Converts local Egyptian 01XXXXXXXXX -> 201XXXXXXXXX.
 */
export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('01')) {
    return `2${digits}`;
  }
  return digits;
}

/**
 * Calculates rounded discount percentage when originalPrice > currentPrice.
 */
export function calculateDiscountPercent(
  originalPrice?: number,
  currentPrice?: number
): number | null {
  if (
    typeof originalPrice !== 'number' ||
    typeof currentPrice !== 'number' ||
    Number.isNaN(originalPrice) ||
    Number.isNaN(currentPrice) ||
    originalPrice <= 0 ||
    currentPrice < 0 ||
    originalPrice <= currentPrice
  ) {
    return null;
  }
  const pct = Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
  return pct > 0 ? pct : null;
}

/**
 * Formats a 24-hour integer (0-23) into readable Egyptian Arabic clock text.
 */
export function formatHourAr(hour: number): string {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  if (normalized === 0) return '12:00 منتصف الليل';
  if (normalized === 12) return '12:00 ظهراً';
  if (normalized < 12) return `${normalized}:00 صباحاً`;
  return `${normalized - 12}:00 مساءً`;
}

/**
 * Determines whether the restaurant is currently open based on daily openHour & closeHour (0-23).
 * Properly handles overnight schedules (e.g. 12:00 PM -> 2:00 AM next day).
 */
export function getRestaurantOpenStatus(
  openHour = 12,
  closeHour = 2,
  now: Date = new Date()
): {
  isOpen: boolean;
  labelAr: string;
  detailAr: string;
} {
  const safeOpen = ((Math.floor(openHour) % 24) + 24) % 24;
  const safeClose = ((Math.floor(closeHour) % 24) + 24) % 24;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = safeOpen * 60;
  const closeMinutes = safeClose * 60;

  if (safeOpen === safeClose) {
    return {
      isOpen: true,
      labelAr: 'مفتوح الآن',
      detailAr: 'مفتوح على مدار 24 ساعة',
    };
  }

  let isOpen = false;
  if (safeClose > safeOpen) {
    isOpen = currentMinutes >= openMinutes && currentMinutes < closeMinutes;
  } else {
    // Overnight window: e.g. 12:00 -> 02:00
    isOpen = currentMinutes >= openMinutes || currentMinutes < closeMinutes;
  }

  return isOpen
    ? {
        isOpen: true,
        labelAr: 'مفتوح الآن',
        detailAr: `يغلق الساعة ${formatHourAr(safeClose)}`,
      }
    : {
        isOpen: false,
        labelAr: 'مغلق حالياً',
        detailAr: `يفتح الساعة ${formatHourAr(safeOpen)}`,
      };
}

/**
 * Validates and normalizes optional social media URLs (Facebook, Instagram, TikTok).
 * Matches firebase-blueprint.json: maxLength 300, empty or ^https?://.+
 */
export function validateOptionalSocialUrl(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalized: '' };
  }

  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return { valid: false, normalized: '', error: 'الرابط غير صالح، يرجى إدخال رابط يبدأ بـ https://' };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  if (withProtocol.length > 300) {
    return { valid: false, normalized: '', error: 'الرابط طويل جداً (الحد الأقصى 300 حرف)' };
  }

  try {
    const parsed = new URL(withProtocol);
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || !parsed.hostname.includes('.')) {
      return { valid: false, normalized: '', error: 'يرجى إدخال رابط صحيح مثل https://instagram.com/...' };
    }
    return { valid: true, normalized: withProtocol };
  } catch {
    return { valid: false, normalized: '', error: 'صيغة الرابط غير صحيحة' };
  }
}

/**
 * Validates optional menu item image URL or local asset path.
 * Matches firestore.rules isValidOptionalImagePath: empty, https?://..., /src/assets/..., or /assets/... (max 300 chars).
 */
export function validateOptionalImagePath(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalized: '' };
  }

  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return {
      valid: false,
      normalized: '',
      error: 'رابط الصورة غير صالح، استخدم رابطاً يبدأ بـ https:// أو اختر صورة جاهزة',
    };
  }

  if (trimmed.length > 300) {
    return {
      valid: false,
      normalized: '',
      error: 'رابط الصورة طويل جداً (الحد الأقصى 300 حرف)',
    };
  }

  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return { valid: true, normalized: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        normalized: '',
        error: 'يرجى إدخال رابط صورة صحيح يبدأ بـ https://',
      };
    }
    return { valid: true, normalized: trimmed };
  } catch {
    return {
      valid: false,
      normalized: '',
      error: 'صيغة رابط الصورة غير صحيحة',
    };
  }
}

/**
 * Validates MenuItem payload against firebase-blueprint.json boundaries verbatim.
 */
export function validateMenuItemInput(input: {
  nameAr: string;
  description: string;
  imageUrl?: string;
  categoryId: string;
  variants: MenuVariant[];
}): { valid: boolean; normalizedImageUrl: string; errors: string[] } {
  const errors: string[] = [];
  const name = input.nameAr.trim();
  const desc = input.description.trim();

  if (name.length < 1 || name.length > 100) {
    errors.push('اسم الصنف مطلوب ويجب ألا يتجاوز 100 حرف');
  }
  if (desc.length > 240) {
    errors.push('الوصف يجب ألا يتجاوز 240 حرف');
  }
  const imgCheck = validateOptionalImagePath(input.imageUrl ?? '');
  if (!imgCheck.valid && imgCheck.error) {
    errors.push(imgCheck.error);
  }
  if (!input.categoryId || !/^[a-zA-Z0-9_\-]+$/.test(input.categoryId) || input.categoryId.length > 64) {
    errors.push('يرجى اختيار قسم صحيح للصنف');
  }
  if (!Array.isArray(input.variants) || input.variants.length < 1 || input.variants.length > 6) {
    errors.push('يجب إضافة سعر واحد على الأقل (وبحد أقصى 6 أحجام/أنواع)');
  } else {
    input.variants.forEach((v, idx) => {
      const label = v.label.trim();
      if (label.length < 1 || label.length > 40) {
        errors.push(`اسم الحجم أو النوع رقم ${idx + 1} مطلوب (حتى 40 حرف)`);
      }
      if (typeof v.price !== 'number' || Number.isNaN(v.price) || v.price < 0 || v.price > 50000) {
        errors.push(`السعر رقم ${idx + 1} يجب أن يكون رقماً صحيحاً بين 0 و 50000`);
      }
      if (
        v.originalPrice !== undefined &&
        (typeof v.originalPrice !== 'number' ||
          Number.isNaN(v.originalPrice) ||
          v.originalPrice < 0 ||
          v.originalPrice > 50000)
      ) {
        errors.push(`السعر قبل الخصم رقم ${idx + 1} يجب أن يكون رقماً بين 0 و 50000`);
      }
    });
  }

  return { valid: errors.length === 0, normalizedImageUrl: imgCheck.normalized, errors };
}

/**
 * Validates DailyOffer payload against firebase-blueprint.json boundaries verbatim.
 */
export function validateOfferInput(input: {
  titleAr: string;
  description: string;
  imageUrl?: string;
  originalPrice: number;
  offerPrice: number;
  badgeText?: string;
}): { valid: boolean; normalizedImageUrl: string; errors: string[] } {
  const errors: string[] = [];
  const title = input.titleAr.trim();
  const desc = input.description.trim();
  const badge = (input.badgeText ?? '').trim();

  if (title.length < 1 || title.length > 100) {
    errors.push('عنوان العرض مطلوب (حتى 100 حرف)');
  }
  if (desc.length > 240) {
    errors.push('وصف العرض يجب ألا يتجاوز 240 حرف');
  }
  if (badge.length > 30) {
    errors.push('نص الشارة يجب ألا يتجاوز 30 حرف');
  }
  const imgCheck = validateOptionalImagePath(input.imageUrl ?? '');
  if (!imgCheck.valid && imgCheck.error) {
    errors.push(imgCheck.error);
  }
  if (
    typeof input.originalPrice !== 'number' ||
    Number.isNaN(input.originalPrice) ||
    input.originalPrice < 1 ||
    input.originalPrice > 50000
  ) {
    errors.push('السعر قبل الخصم يجب أن يكون أكبر من 0 وحتى 50000');
  }
  if (
    typeof input.offerPrice !== 'number' ||
    Number.isNaN(input.offerPrice) ||
    input.offerPrice < 0 ||
    input.offerPrice > 50000
  ) {
    errors.push('سعر العرض يجب أن يكون بين 0 و 50000');
  }
  if (
    !Number.isNaN(input.originalPrice) &&
    !Number.isNaN(input.offerPrice) &&
    input.offerPrice >= input.originalPrice
  ) {
    errors.push('سعر العرض يجب أن يكون أقل من السعر الأصلي قبل الخصم');
  }

  return { valid: errors.length === 0, normalizedImageUrl: imgCheck.normalized, errors };
}

/**
 * Validates bounded list (0-12) of DeliveryZone entries matching firestore.rules.
 */
export function validateDeliveryZones(zones: DeliveryZone[]): {
  valid: boolean;
  sanitized: DeliveryZone[];
  errors: string[];
} {
  const errors: string[] = [];
  if (!Array.isArray(zones)) {
    return { valid: true, sanitized: [], errors: [] };
  }
  if (zones.length > 12) {
    errors.push('الحد الأقصى لمناطق التوصيل هو 12 منطقة');
  }

  const sanitized: DeliveryZone[] = [];
  zones.slice(0, 12).forEach((z, idx) => {
    const id = (z.id || '').trim();
    const nameAr = (z.nameAr || '').trim();
    const fee = Number(z.fee);
    const estimatedMinutes = Number(z.estimatedMinutes ?? 30);

    if (!id || !/^[a-zA-Z0-9_\-]+$/.test(id) || id.length > 64) {
      errors.push(`معرّف منطقة التوصيل رقم ${idx + 1} غير صالح`);
    }
    if (nameAr.length < 1 || nameAr.length > 60) {
      errors.push(`اسم منطقة التوصيل رقم ${idx + 1} مطلوب (حتى 60 حرف)`);
    }
    if (Number.isNaN(fee) || fee < 0 || fee > 500) {
      errors.push(`رسوم التوصيل للمنطقة "${nameAr || idx + 1}" يجب أن تكون بين 0 و 500 ج.م`);
    }
    if (Number.isNaN(estimatedMinutes) || estimatedMinutes < 5 || estimatedMinutes > 180) {
      errors.push(`وقت التوصيل للمنطقة "${nameAr || idx + 1}" يجب أن يكون بين 5 و 180 دقيقة`);
    }

    sanitized.push({
      id,
      nameAr,
      fee: Number.isNaN(fee) ? 0 : Math.round(fee),
      estimatedMinutes: Number.isNaN(estimatedMinutes) ? 30 : Math.round(estimatedMinutes),
    });
  });

  return { valid: errors.length === 0, sanitized, errors };
}

/**
 * Converts Arabic-Indic (٠-٩) and Extended Arabic-Indic (۰-۹) digits to standard ASCII 0-9.
 */
export function normalizePhoneDigits(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .trim();
}

/**
 * Validates RestaurantSettings against firebase-blueprint.json boundaries verbatim.
 */
export function validateSettingsInput(settings: RestaurantSettings): {
  valid: boolean;
  sanitized: RestaurantSettings;
  errors: string[];
} {
  const errors: string[] = [];
  const nameAr = settings.nameAr.trim();
  const nameEn = settings.nameEn.trim();
  const tagline = settings.tagline.trim();
  const heroSubtitle = (settings.heroSubtitle ?? '').trim();
  const heroDescription = (settings.heroDescription ?? '').trim();
  const address = settings.address.trim();
  const workingHours = settings.workingHours.trim();
  const phone = normalizePhoneDigits(settings.phone);
  const whatsapp = normalizePhoneDigits(settings.whatsapp);
  const openHour = typeof settings.openHour === 'number' ? Math.floor(settings.openHour) : 12;
  const closeHour = typeof settings.closeHour === 'number' ? Math.floor(settings.closeHour) : 2;

  if (nameAr.length < 1 || nameAr.length > 80) {
    errors.push('اسم المطعم بالعربي مطلوب (حتى 80 حرف)');
  }
  if (nameEn.length < 1 || nameEn.length > 60) {
    errors.push('اسم المطعم بالإنجليزي مطلوب (حتى 60 حرف)');
  }
  if (tagline.length > 100) {
    errors.push('الشعار النصي يجب ألا يتجاوز 100 حرف');
  }
  if (heroSubtitle.length > 140) {
    errors.push('العنوان الترحيبي الرئيسي يجب ألا يتجاوز 140 حرف');
  }
  if (heroDescription.length > 360) {
    errors.push('الوصف الترحيبي يجب ألا يتجاوز 360 حرف');
  }
  if (address.length > 200) {
    errors.push('العنوان يجب ألا يتجاوز 200 حرف');
  }
  if (workingHours.length > 120) {
    errors.push('مواعيد العمل يجب ألا تتجاوز 120 حرف');
  }
  if (!/^[0-9+\-\s]{0,30}$/.test(phone)) {
    errors.push('رقم الهاتف يحتوي على رموز غير صالحة');
  }
  if (!/^[0-9+\-\s]{0,30}$/.test(whatsapp)) {
    errors.push('رقم الواتساب يحتوي على رموز غير صالحة');
  }
  if (Number.isNaN(openHour) || openHour < 0 || openHour > 23) {
    errors.push('ساعة الفتح يجب أن تكون بين 0 و 23');
  }
  if (Number.isNaN(closeHour) || closeHour < 0 || closeHour > 23) {
    errors.push('ساعة الإغلاق يجب أن تكون بين 0 و 23');
  }

  const fb = validateOptionalSocialUrl(settings.facebookUrl);
  if (!fb.valid) errors.push(`رابط فيسبوك: ${fb.error}`);

  const ig = validateOptionalSocialUrl(settings.instagramUrl);
  if (!ig.valid) errors.push(`رابط إنستجرام: ${ig.error}`);

  const tt = validateOptionalSocialUrl(settings.tiktokUrl);
  if (!tt.valid) errors.push(`رابط تيك توك: ${tt.error}`);

  const maps = validateOptionalSocialUrl(settings.googleMapsUrl ?? '');
  if (!maps.valid) errors.push(`رابط خرائط جوجل: ${maps.error}`);

  const heroImg = validateOptionalImagePath(settings.heroImageUrl ?? '');
  if (!heroImg.valid) errors.push(`صورة الواجهة الرئيسية: ${heroImg.error}`);

  const zonesCheck = validateDeliveryZones(settings.deliveryZones ?? []);
  if (!zonesCheck.valid) {
    errors.push(...zonesCheck.errors);
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      nameAr,
      nameEn,
      tagline,
      heroSubtitle,
      heroDescription,
      address,
      workingHours,
      phone,
      whatsapp,
      facebookUrl: fb.normalized,
      instagramUrl: ig.normalized,
      tiktokUrl: tt.normalized,
      googleMapsUrl: maps.normalized,
      heroImageUrl: heroImg.normalized,
      openHour,
      closeHour,
      deliveryZones: zonesCheck.sanitized,
      showOffersAndDiscounts: Boolean(settings.showOffersAndDiscounts),
    },
  };
}

/**
 * Builds a safe Google Maps directions URL using the configured branch link,
 * or falls back to a Google Maps search query for the branch address.
 */
export function buildGoogleMapsDirectionsUrl(
  googleMapsUrl: string | undefined,
  address: string
): string {
  const checked = validateOptionalSocialUrl(googleMapsUrl ?? '');
  if (checked.valid && checked.normalized) {
    return checked.normalized;
  }
  const cleanAddr = address.trim();
  if (!cleanAddr) return '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanAddr)}`;
}

/**
 * Builds a deterministic cart item key including optional dish customizations.
 */
export function buildCartItemKey(
  itemId: string,
  variantLabel: string,
  customizations?: string[]
): string {
  const cleanNotes = (customizations ?? [])
    .map((c) => c.trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'ar'));
  return cleanNotes.length > 0
    ? `${itemId}__${variantLabel}__${cleanNotes.join('|')}`
    : `${itemId}__${variantLabel}`;
}

/**
 * Calculates unit price including any paid customization options (e.g. extra mozzarella).
 */
export function calculateCustomizedUnitPrice(
  basePrice: number,
  selectedOptions: DishCustomizationOption[]
): number {
  const extras = selectedOptions.reduce((sum, opt) => sum + Math.max(0, opt.priceDelta), 0);
  return Math.max(0, basePrice + extras);
}

/**
 * Calculates total item quantity and price subtotal in the customer cart.
 */
export function calculateCartTotals(cart: CartItem[]): {
  itemCount: number;
  subtotal: number;
} {
  return cart.reduce(
    (acc, item) => ({
      itemCount: acc.itemCount + item.quantity,
      subtotal: acc.subtotal + item.unitPrice * item.quantity,
    }),
    { itemCount: 0, subtotal: 0 }
  );
}

/**
 * Computes delivery fee and grand total based on fulfillment mode and selected zone.
 */
export function calculateOrderGrandTotal(
  subtotal: number,
  fulfillmentType: FulfillmentType,
  selectedZone?: DeliveryZone | null
): {
  subtotal: number;
  deliveryFee: number;
  grandTotal: number;
} {
  const deliveryFee =
    fulfillmentType === 'delivery' && selectedZone ? Math.max(0, selectedZone.fee) : 0;
  return {
    subtotal,
    deliveryFee,
    grandTotal: subtotal + deliveryFee,
  };
}

export interface OrderSummaryParams {
  restaurantName: string;
  cart: CartItem[];
  fulfillmentType?: FulfillmentType;
  selectedZone?: DeliveryZone | null;
  branchAddress?: string;
  customerName?: string;
  customerAddress?: string;
  notes?: string;
  isClosedPreOrder?: boolean;
  nextOpenDetailAr?: string;
}

/**
 * Formats a clean Arabic order summary including dish customizations, delivery zone fee, fulfillment type, and pre-order status.
 */
export function formatOrderSummaryText(params: OrderSummaryParams): string {
  const { subtotal } = calculateCartTotals(params.cart);
  const fulfillment: FulfillmentType = params.fulfillmentType ?? 'delivery';
  const { deliveryFee, grandTotal } = calculateOrderGrandTotal(
    subtotal,
    fulfillment,
    params.selectedZone
  );

  const lines: string[] = [
    `مرحباً ${params.restaurantName}، أريد تأكيد هذا الطلب:`,
  ];

  if (params.isClosedPreOrder) {
    const detailSuffix = params.nextOpenDetailAr ? ` (${params.nextOpenDetailAr})` : '';
    lines.push(`⏰ ملاحظة: طلب حجز مسبق خارج مواعيد العمل الحالية${detailSuffix}`);
  }

  lines.push(
    '',
    ...params.cart.map((c) => {
      const variantText =
        c.variantLabel && c.variantLabel !== 'عادي' && c.variantLabel !== 'وجبة'
          ? ` (${c.variantLabel})`
          : '';
      const customText =
        c.customizations && c.customizations.length > 0
          ? ` [${c.customizations.join('، ')}]`
          : '';
      return `• ${c.quantity} × ${c.nameAr}${variantText}${customText} — ${c.unitPrice * c.quantity} ج.م`;
    }),
    ''
  );

  if (fulfillment === 'delivery' && params.selectedZone) {
    lines.push(`المجموع الفرعي: ${subtotal} ج.م`);
    lines.push(
      `منطقة التوصيل: ${params.selectedZone.nameAr} (${deliveryFee === 0 ? 'مجاناً' : `+${deliveryFee} ج.م`})`
    );
    lines.push(`الإجمالي النهائي: ${grandTotal} ج.م`);
  } else {
    lines.push(`الإجمالي: ${subtotal} ج.م`);
  }

  lines.push(
    fulfillment === 'pickup'
      ? 'طريقة الاستلام: الاستلام من الفرع'
      : 'طريقة الاستلام: توصيل للمنزل'
  );

  if (fulfillment === 'pickup' && params.branchAddress?.trim()) {
    lines.push(`الفرع: ${params.branchAddress.trim()}`);
  }
  if (params.customerName?.trim()) {
    lines.push(`الاسم: ${params.customerName.trim()}`);
  }
  if (fulfillment === 'delivery' && params.customerAddress?.trim()) {
    lines.push(`العنوان: ${params.customerAddress.trim()}`);
  }
  if (params.notes?.trim()) {
    lines.push(`ملاحظات: ${params.notes.trim()}`);
  }

  return lines.join('\n');
}

/**
 * Formats an Arabic WhatsApp order message and returns a ready wa.me URL.
 */
export function buildWhatsAppOrderUrl(
  params: OrderSummaryParams & { whatsapp: string }
): string {
  const normalizedPhone = normalizeWhatsAppNumber(params.whatsapp);
  const encoded = encodeURIComponent(formatOrderSummaryText(params));
  return normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

/**
 * Generates a Firestore-safe document ID matching ^[a-zA-Z0-9_\-]+$ (max 64 chars).
 */
export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'item';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${cleanPrefix}-${Date.now().toString(36)}-${rand}`.slice(0, 64);
}

const SIDE_UPSELL_IDS = ['pot-syrian', 'pot-cheddar', 'pot-mozzarella', 'pot-coleslaw'];

/**
 * Computes available add-on and quick-side suggestions for the "كمّل طلبك" prompt.
 * Core add-ons dynamically mirror the restaurant's "الإضافات" category so Admin edits apply automatically.
 */
export function getUpsellAddonGroups(
  items: MenuItem[],
  excludeItemId?: string
): {
  coreAddons: MenuItem[];
  drinkSuggestions: MenuItem[];
  sideSuggestions: MenuItem[];
} {
  const available = items
    .filter((i) => i.isAvailable && i.id !== excludeItemId && i.variants.length > 0)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const coreAddons = available.filter((i) => i.categoryId === 'addons');
  const drinkSuggestions = available.filter((i) => i.categoryId === 'drinks');
  const sideSuggestions = SIDE_UPSELL_IDS.map((id) =>
    available.find((i) => i.id === id)
  ).filter((item): item is MenuItem => Boolean(item));

  return { coreAddons, drinkSuggestions, sideSuggestions };
}

/**
 * Determines whether adding a given menu item should open the "كمّل طلبك" add-ons prompt.
 */
export function shouldPromptCompleteOrder(item: MenuItem, allItems: MenuItem[]): boolean {
  if (item.categoryId === 'addons' || item.categoryId === 'drinks') return false;
  const { coreAddons, drinkSuggestions, sideSuggestions } = getUpsellAddonGroups(
    allItems,
    item.id
  );
  return coreAddons.length > 0 || drinkSuggestions.length > 0 || sideSuggestions.length > 0;
}

export interface SavedCustomerPrefs {
  fulfillmentType: FulfillmentType;
  selectedZoneId: string;
  customerName: string;
  customerAddress: string;
}

/**
 * Safely parses persisted cart items from localStorage JSON, discarding malformed entries.
 */
export function parseSavedCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: CartItem[] = [];
    for (const entry of parsed.slice(0, 60)) {
      if (typeof entry !== 'object' || entry === null) continue;
      const obj = entry as Record<string, unknown>;
      const key = typeof obj.key === 'string' ? obj.key.trim() : '';
      const itemId = typeof obj.itemId === 'string' ? obj.itemId.trim() : '';
      const nameAr = typeof obj.nameAr === 'string' ? obj.nameAr.trim() : '';
      const variantLabel = typeof obj.variantLabel === 'string' ? obj.variantLabel.trim() : '';
      const unitPrice = typeof obj.unitPrice === 'number' && !Number.isNaN(obj.unitPrice) ? obj.unitPrice : -1;
      const quantity = typeof obj.quantity === 'number' && Number.isInteger(obj.quantity) ? obj.quantity : 0;
      if (!key || !itemId || !nameAr || unitPrice < 0 || unitPrice > 50000 || quantity < 1 || quantity > 99) {
        continue;
      }
      const customizations = Array.isArray(obj.customizations)
        ? obj.customizations
            .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
            .slice(0, 12)
        : undefined;
      valid.push({
        key,
        itemId,
        nameAr,
        variantLabel,
        unitPrice,
        quantity,
        ...(customizations && customizations.length > 0 ? { customizations } : {}),
      });
    }
    return valid;
  } catch {
    return [];
  }
}

/**
 * Safely parses saved customer delivery preferences from localStorage JSON.
 */
export function parseSavedCustomerPrefs(raw: string | null): SavedCustomerPrefs {
  const defaults: SavedCustomerPrefs = {
    fulfillmentType: 'delivery',
    selectedZoneId: '',
    customerName: '',
    customerAddress: '',
  };
  if (!raw) return defaults;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return defaults;
    const obj = parsed as Record<string, unknown>;
    return {
      fulfillmentType: obj.fulfillmentType === 'pickup' ? 'pickup' : 'delivery',
      selectedZoneId: typeof obj.selectedZoneId === 'string' ? obj.selectedZoneId.slice(0, 64) : '',
      customerName: typeof obj.customerName === 'string' ? obj.customerName.slice(0, 100) : '',
      customerAddress: typeof obj.customerAddress === 'string' ? obj.customerAddress.slice(0, 240) : '',
    };
  } catch {
    return defaults;
  }
}

/**
 * Validates admin email and password inputs before calling Firebase Email/Password Sign-In.
 */
export function validateAdminCredentials(input: {
  email: string;
  password: string;
}): { valid: boolean; email: string; error?: string } {
  const email = input.email.trim().toLowerCase();
  if (!email) {
    return { valid: false, email, error: 'يرجى إدخال البريد الإلكتروني.' };
  }
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      valid: false,
      email,
      error: 'يرجى إدخال بريد إلكتروني صحيح (مثال: admin@mrfood.com).',
    };
  }
  if (!input.password || input.password.length < 6) {
    return {
      valid: false,
      email,
      error: 'كلمة المرور يجب أن تكون 6 أحرف أو أرقام على الأقل.',
    };
  }
  if (input.password.length > 128) {
    return {
      valid: false,
      email,
      error: 'كلمة المرور طويلة جداً (الحد الأقصى 128 حرف).',
    };
  }
  return { valid: true, email };
}

/**
 * Maps Firebase Auth error codes into clear Arabic messages for the manager login screen.
 */
export function mapFirebaseAuthError(code: string): string {
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'تسجيل الدخول بالإيميل وكلمة المرور غير مفعّل بعد في Firebase Console. يرجى تفعيل خيار "Email/Password" من Authentication ← Sign-in method ثم إعادة المحاولة.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة. يرجى التأكد من البيانات والمحاولة مرة أخرى.';
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صحيحة.';
    case 'auth/too-many-requests':
      return 'تم إيقاف المحاولات مؤقتاً بسبب كثرة المحاولات الخاطئة. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.';
    case 'auth/network-request-failed':
      return 'تعذر الاتصال بالإنترنت. تحقق من الشبكة وحاول مرة أخرى.';
    default:
      return 'تعذر تسجيل الدخول حالياً. يرجى التأكد من البريد الإلكتروني وكلمة المرور والمحاولة مرة أخرى.';
  }
}

/**
 * Converts a DailyOffer into a MenuItem-compatible cart addition.
 */
export function offerToCartPayload(offer: DailyOffer): {
  item: MenuItem;
  variantLabel: string;
  unitPrice: number;
} {
  return {
    item: {
      id: offer.id,
      categoryId: 'offers',
      nameAr: offer.titleAr,
      description: offer.description,
      imageUrl: offer.imageUrl,
      variants: [
        {
          label: 'عرض',
          price: offer.offerPrice,
          originalPrice: offer.originalPrice,
        },
      ],
      isAvailable: offer.isActive,
      isFeatured: true,
      sortOrder: offer.sortOrder,
    },
    variantLabel: 'عرض',
    unitPrice: offer.offerPrice,
  };
}
