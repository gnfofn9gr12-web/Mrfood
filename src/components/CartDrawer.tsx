import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bike,
  Check,
  Clock,
  Copy,
  MapPin,
  Minus,
  Navigation,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { WhatsAppIcon } from './SocialIcons';
import { DEFAULT_DELIVERY_ZONES } from '../data/seedMenu';
import {
  buildGoogleMapsDirectionsUrl,
  buildWhatsAppOrderUrl,
  calculateCartTotals,
  calculateOrderGrandTotal,
  formatOrderSummaryText,
  getRestaurantOpenStatus,
  parseSavedCustomerPrefs,
} from '../utils/menuLogic';
import type {
  CartItem,
  DeliveryZone,
  FulfillmentType,
  RestaurantSettings,
} from '../types/menu';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  settings: RestaurantSettings;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onOpenCompleteOrder: () => void;
}

const CUSTOMER_STORAGE_KEY = 'mr_food_customer_v1';

function loadInitialCustomerPrefs() {
  if (typeof window === 'undefined') {
    return parseSavedCustomerPrefs(null);
  }
  try {
    return parseSavedCustomerPrefs(window.localStorage.getItem(CUSTOMER_STORAGE_KEY));
  } catch {
    return parseSavedCustomerPrefs(null);
  }
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  settings,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOpenCompleteOrder,
}) => {
  const deliveryZones: DeliveryZone[] = useMemo(
    () =>
      settings.deliveryZones && settings.deliveryZones.length > 0
        ? settings.deliveryZones
        : DEFAULT_DELIVERY_ZONES,
    [settings.deliveryZones]
  );

  const [initialPrefs] = useState(loadInitialCustomerPrefs);
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>(
    initialPrefs.fulfillmentType
  );
  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    initialPrefs.selectedZoneId || deliveryZones[0]?.id || ''
  );
  const [customerName, setCustomerName] = useState(initialPrefs.customerName);
  const [customerAddress, setCustomerAddress] = useState(initialPrefs.customerAddress);
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!deliveryZones.some((z) => z.id === selectedZoneId)) {
      setSelectedZoneId(deliveryZones[0]?.id ?? '');
    }
  }, [deliveryZones, selectedZoneId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CUSTOMER_STORAGE_KEY,
        JSON.stringify({
          fulfillmentType,
          selectedZoneId,
          customerName,
          customerAddress,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [fulfillmentType, selectedZoneId, customerName, customerAddress]);

  if (!isOpen) return null;

  const openStatus = getRestaurantOpenStatus(
    settings.openHour ?? 12,
    settings.closeHour ?? 2
  );
  const mapsUrl = buildGoogleMapsDirectionsUrl(settings.googleMapsUrl, settings.address);

  const selectedZone =
    fulfillmentType === 'delivery'
      ? deliveryZones.find((z) => z.id === selectedZoneId) ?? deliveryZones[0] ?? null
      : null;

  const { itemCount, subtotal } = calculateCartTotals(cart);
  const { deliveryFee, grandTotal } = calculateOrderGrandTotal(
    subtotal,
    fulfillmentType,
    selectedZone
  );

  const summaryParams = {
    restaurantName: settings.nameAr,
    cart,
    fulfillmentType,
    selectedZone,
    branchAddress: settings.address,
    customerName,
    customerAddress,
    notes,
    isClosedPreOrder: !openStatus.isOpen,
    nextOpenDetailAr: openStatus.detailAr,
  };
  const waUrl = buildWhatsAppOrderUrl({
    whatsapp: settings.whatsapp,
    ...summaryParams,
  });

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(formatOrderSummaryText(summaryParams));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="سلة الطلب"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-md bg-[#1B1B1F] border-r border-white/10 h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#F5A61C]" />
            <h2 className="text-lg font-extrabold text-white">
              سلة الطلب ({itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق سلة الطلب"
            className="w-9 h-9 rounded-xl bg-[#26262C] text-zinc-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#24242A] text-zinc-500 flex items-center justify-center mx-auto">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <p className="text-base font-bold text-white">سلة الطلب فارغة حالياً</p>
              <p className="text-sm text-zinc-400">
                أضف أصنافك المفضلة من المنيو وسنجهز لك رسالة الطلب مباشرة على واتساب.
              </p>
            </div>
          ) : (
            <>
              {!openStatus.isOpen && (
                <div
                  role="status"
                  className="rounded-xl bg-amber-500/12 border border-amber-500/35 p-3.5 flex items-start gap-2.5 text-xs text-amber-100 leading-relaxed"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-extrabold text-amber-300">
                      المطعم مغلق حالياً ({openStatus.detailAr})
                    </p>
                    <p className="text-amber-100/90">
                      يمكنك تجهيز وإرسال طلبك الآن كـ <strong>حجز مسبق</strong> وسنؤكده معك فور فتح الفرع.
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={item.key}
                    className="bg-[#232328] border border-white/[0.07] rounded-xl p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-white truncate">
                        {item.nameAr}
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5 tabular-nums">
                        {item.variantLabel} · {item.unitPrice} ج.م
                      </p>
                      {item.customizations && item.customizations.length > 0 && (
                        <p className="text-[11px] font-semibold text-[#F5A61C] mt-1 leading-relaxed">
                          {item.customizations.join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center gap-1.5 bg-[#161618] rounded-lg p-1 border border-white/10">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, 1)}
                          aria-label={`زيادة ${item.nameAr}`}
                          className="w-7 h-7 rounded-md bg-[#F5A61C] text-[#141416] flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <span className="min-w-[20px] text-center text-xs font-bold text-white tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, -1)}
                          aria-label={`تقليل ${item.nameAr}`}
                          className="w-7 h-7 rounded-md bg-[#28282E] text-zinc-200 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.key)}
                        aria-label={`حذف ${item.nameAr} من السلة`}
                        className="p-2 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Complete Your Order (Add-ons upsell trigger inside cart) */}
              <div className="bg-[#232328] border border-[#F5A61C]/30 rounded-xl p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-1.5 text-sm font-extrabold text-white">
                    <Sparkles className="w-4 h-4 text-[#F5A61C] shrink-0" />
                    <span>كمّل طلبك بإضافات</span>
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    بطاطس مقرمشة، تومية كريمية، ومشروبات باردة
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenCompleteOrder}
                  className="px-3.5 py-2 rounded-xl bg-[#F5A61C] hover:bg-[#E0920D] text-[#141416] text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  كمّل طلبك
                </button>
              </div>

              {/* Fulfillment Method: Delivery vs Branch Pickup */}
              <div className="space-y-4 pt-4 border-t border-white/[0.08]">
                <div className="space-y-2">
                  <h3 className="text-sm font-extrabold text-white">طريقة استلام الطلب</h3>
                  <div
                    role="radiogroup"
                    aria-label="طريقة استلام الطلب"
                    className="grid grid-cols-2 gap-2.5"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={fulfillmentType === 'delivery'}
                      onClick={() => setFulfillmentType('delivery')}
                      className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl border text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                        fulfillmentType === 'delivery'
                          ? 'bg-[#F5A61C] border-[#F5A61C] text-[#141416]'
                          : 'bg-[#232328] border-white/10 text-zinc-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <Bike className="w-4 h-4 shrink-0" />
                      <span>توصيل للمنزل</span>
                    </button>

                    <button
                      type="button"
                      role="radio"
                      aria-checked={fulfillmentType === 'pickup'}
                      onClick={() => setFulfillmentType('pickup')}
                      className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl border text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                        fulfillmentType === 'pickup'
                          ? 'bg-[#F5A61C] border-[#F5A61C] text-[#141416]'
                          : 'bg-[#232328] border-white/10 text-zinc-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <Store className="w-4 h-4 shrink-0" />
                      <span>الاستلام من الفرع</span>
                    </button>
                  </div>
                </div>

                {/* Delivery Zone Selector */}
                {fulfillmentType === 'delivery' && deliveryZones.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold text-zinc-300">
                        اختر منطقة التوصيل
                      </h4>
                      <span className="text-[11px] text-zinc-500">
                        تُضاف تلقائياً للفاتورة
                      </span>
                    </div>
                    <div
                      role="radiogroup"
                      aria-label="منطقة التوصيل"
                      className="space-y-2"
                    >
                      {deliveryZones.map((zone) => {
                        const isSelected = selectedZone?.id === zone.id;
                        return (
                          <button
                            key={zone.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => setSelectedZoneId(zone.id)}
                            className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-right transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#F5A61C]/12 border-[#F5A61C] text-white'
                                : 'bg-[#232328] border-white/10 text-zinc-300 hover:border-white/25'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold truncate">
                                {zone.nameAr}
                              </p>
                              <p className="text-[11px] text-zinc-400 tabular-nums">
                                خلال ~{zone.estimatedMinutes} دقيقة
                              </p>
                            </div>
                            <span className="text-xs sm:text-sm font-extrabold text-[#F5A61C] tabular-nums whitespace-nowrap shrink-0">
                              {zone.fee === 0 ? 'مجاناً' : `+${zone.fee} ج.م`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {fulfillmentType === 'pickup' && (
                  <div className="rounded-xl bg-[#232328] border border-white/[0.08] p-3.5 space-y-2 text-xs text-zinc-300">
                    <p className="font-extrabold text-[#F5A61C]">
                      عنوان الفرع للاستلام (بدون رسوم توصيل):
                    </p>
                    {settings.address && (
                      <p className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#F5A61C] shrink-0 mt-0.5" />
                        <span>{settings.address}</span>
                      </p>
                    )}
                    {settings.workingHours && (
                      <p className="flex items-start gap-1.5 text-zinc-400">
                        <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                        <span>{settings.workingHours}</span>
                      </p>
                    )}
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161618] hover:bg-[#2C2C33] border border-white/10 text-[#F5A61C] font-bold transition-colors"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>الاتجاهات على خرائط جوجل</span>
                      </a>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="cart-name" className="block text-xs text-zinc-400 mb-1">
                    الاسم (اختياري)
                  </label>
                  <input
                    id="cart-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={
                      fulfillmentType === 'pickup'
                        ? 'اكتب اسمك لتجهيز الطلب باسمك'
                        : 'اكتب اسمك'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#232328] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F5A61C]"
                  />
                </div>

                {fulfillmentType === 'delivery' && (
                  <div>
                    <label htmlFor="cart-address" className="block text-xs text-zinc-400 mb-1">
                      عنوان التوصيل بالتفصيل
                    </label>
                    <input
                      id="cart-address"
                      type="text"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      placeholder="مثال: شارع المركز الفني - بجوار..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#232328] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F5A61C]"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="cart-notes" className="block text-xs text-zinc-400 mb-1">
                    ملاحظات إضافية على الطلب
                  </label>
                  <input
                    id="cart-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      fulfillmentType === 'pickup'
                        ? 'مثال: سأصل خلال 20 دقيقة'
                        : 'مثال: رن على الموبايل عند الوصول'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#232328] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F5A61C]"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-white/[0.08] bg-[#161618] space-y-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-zinc-400 tabular-nums">
                <span>المجموع الفرعي</span>
                <span>{subtotal} ج.م</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400 tabular-nums">
                <span>
                  {fulfillmentType === 'pickup'
                    ? 'الاستلام من الفرع'
                    : `التوصيل (${selectedZone?.nameAr || 'المنطقة'})`}
                </span>
                <span className={deliveryFee === 0 ? 'text-emerald-400 font-bold' : ''}>
                  {deliveryFee === 0 ? 'مجاناً' : `+${deliveryFee} ج.م`}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
                <span className="text-sm font-bold text-white">الإجمالي النهائي</span>
                <span className="text-2xl font-black text-[#F5A61C] tabular-nums">
                  {grandTotal} ج.م
                </span>
              </div>
            </div>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-[#0D2114] font-extrabold text-sm transition-colors"
            >
              <WhatsAppIcon className="w-5 h-5" />
              <span>إرسال الطلب عبر واتساب</span>
            </a>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleCopySummary}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#232328] hover:bg-[#2C2C33] text-xs font-bold text-zinc-200 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-[#25D366]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'تم نسخ الطلب' : 'نسخ تفاصيل الطلب'}</span>
              </button>

              <button
                type="button"
                onClick={onClearCart}
                className="px-3 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
              >
                إفراغ السلة
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
