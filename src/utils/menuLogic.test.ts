import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeArabicText,
  filterMenuItems,
  normalizeWhatsAppNumber,
  validateOptionalSocialUrl,
  validateOptionalImagePath,
  validateMenuItemInput,
  validateSettingsInput,
  calculateCartTotals,
  formatOrderSummaryText,
  buildWhatsAppOrderUrl,
  generateSafeId,
  getUpsellAddonGroups,
  shouldPromptCompleteOrder,
  validateAdminCredentials,
  mapFirebaseAuthError,
  calculateDiscountPercent,
  getRestaurantOpenStatus,
  buildCartItemKey,
  calculateCustomizedUnitPrice,
  calculateOrderGrandTotal,
  validateOfferInput,
  validateDeliveryZones,
  buildGoogleMapsDirectionsUrl,
  parseSavedCart,
  parseSavedCustomerPrefs,
} from './menuLogic';
import {
  DEFAULT_DELIVERY_ZONES,
  DISH_CUSTOMIZATION_OPTIONS,
  HERO_IMAGE_URL,
  INITIAL_MENU_ITEMS,
  INITIAL_OFFERS,
  INITIAL_SETTINGS,
} from '../data/seedMenu';

test('Arabic normalization matches alef and teh marbuta variants', () => {
  assert.equal(normalizeArabicText('كبدة إسكندراني'), normalizeArabicText('كبده اسكندراني'));
  assert.equal(normalizeArabicText('أوزان الشاورما'), normalizeArabicText('اوزان الشاورما'));
});

test('filterMenuItems finds items across Arabic spelling variations and categories', () => {
  const liverMatches = filterMenuItems(INITIAL_MENU_ITEMS, { query: 'كبده اسكندراني' });
  assert.equal(liverMatches.length, 1);
  assert.equal(liverMatches[0].id, 'pot-liver-alex');

  const fattaItems = filterMenuItems(INITIAL_MENU_ITEMS, { categoryId: 'fatta' });
  assert.equal(fattaItems.length, 3);
});

test('normalizeWhatsAppNumber converts Egyptian 01x numbers to 201x format', () => {
  assert.equal(normalizeWhatsAppNumber('010 9822 4657'), '201098224657');
  assert.equal(normalizeWhatsAppNumber('+20 109 822 4657'), '201098224657');
  assert.equal(normalizeWhatsAppNumber('00201098224657'), '201098224657');
});

test('validateOptionalSocialUrl accepts empty, normalizes bare domains, and rejects unsafe schemes', () => {
  assert.deepEqual(validateOptionalSocialUrl(''), { valid: true, normalized: '' });
  assert.equal(validateOptionalSocialUrl('instagram.com/mrfood').normalized, 'https://instagram.com/mrfood');
  assert.equal(validateOptionalSocialUrl('https://www.tiktok.com/@mrfood').valid, true);
  assert.equal(validateOptionalSocialUrl('javascript:alert(1)').valid, false);
  assert.equal(validateOptionalSocialUrl('not-a-domain').valid, false);
});

test('validateMenuItemInput enforces firebase-blueprint bounds', () => {
  const ok = validateMenuItemInput({
    nameAr: 'كريب مستر فود',
    description: 'حشوة مميزة',
    categoryId: 'crepe',
    variants: [{ label: 'كريب', price: 120 }],
  });
  assert.equal(ok.valid, true);

  const badEmpty = validateMenuItemInput({
    nameAr: '',
    description: '',
    categoryId: 'crepe',
    variants: [],
  });
  assert.equal(badEmpty.valid, false);

  const badPrice = validateMenuItemInput({
    nameAr: 'صنف تجريبي',
    description: '',
    categoryId: 'crepe',
    variants: [{ label: 'L', price: -10 }],
  });
  assert.equal(badPrice.valid, false);
});

test('validateSettingsInput accepts Instagram and TikTok links and rejects bad URLs', () => {
  const res = validateSettingsInput({
    ...INITIAL_SETTINGS,
    instagramUrl: 'instagram.com/mrfood.eg',
    tiktokUrl: 'https://www.tiktok.com/@mrfood.eg',
  });
  assert.equal(res.valid, true);
  assert.equal(res.sanitized.instagramUrl, 'https://instagram.com/mrfood.eg');
  assert.equal(res.sanitized.tiktokUrl, 'https://www.tiktok.com/@mrfood.eg');

  const bad = validateSettingsInput({
    ...INITIAL_SETTINGS,
    tiktokUrl: 'javascript:void(0)',
  });
  assert.equal(bad.valid, false);
});

test('calculateCartTotals and buildWhatsAppOrderUrl compute accurate totals and message', () => {
  const cart = [
    { key: 'fatta-shawarma__XL', itemId: 'fatta-shawarma', nameAr: 'فتة شاورما', variantLabel: 'XL', unitPrice: 140, quantity: 2 },
    { key: 'addon-fries__باكت', itemId: 'addon-fries', nameAr: 'باكت بطاطس', variantLabel: 'باكت', unitPrice: 20, quantity: 1 },
  ];
  assert.deepEqual(calculateCartTotals(cart), { itemCount: 3, subtotal: 300 });

  const url = buildWhatsAppOrderUrl({
    whatsapp: '01098224657',
    restaurantName: 'مطعم مستر فود',
    cart,
    customerAddress: 'المحمودية - المنشية',
  });
  assert.ok(url.startsWith('https://wa.me/201098224657?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.ok(decoded.includes('فتة شاورما (XL)'));
  assert.ok(decoded.includes('الإجمالي: 300 ج.م'));
  assert.ok(decoded.includes('المحمودية - المنشية'));
});

test('generateSafeId matches Firestore isValidId pattern', () => {
  const id = generateSafeId('item');
  assert.match(id, /^[a-zA-Z0-9_\-]+$/);
  assert.ok(id.length <= 64);
});

test('all 51 menu items (including drinks) have unique non-empty dish photos distinct from hero image', () => {
  assert.equal(INITIAL_MENU_ITEMS.length, 51);
  const urls = INITIAL_MENU_ITEMS.map((item) => item.imageUrl);
  for (const url of urls) {
    assert.ok(url && url.startsWith('/src/assets/images/'), `Invalid imageUrl: ${url}`);
    assert.notEqual(url, HERO_IMAGE_URL);
  }
  assert.equal(new Set(urls).size, INITIAL_MENU_ITEMS.length);
});

test('validateOptionalImagePath accepts local assets and https URLs and blocks dangerous schemes', () => {
  assert.deepEqual(validateOptionalImagePath(''), { valid: true, normalized: '' });
  assert.equal(
    validateOptionalImagePath('/src/assets/images/dishes/crepe-zinger.jpg').valid,
    true
  );
  assert.equal(
    validateOptionalImagePath('https://cdn.example.com/shawarma.jpg').valid,
    true
  );
  assert.equal(validateOptionalImagePath('javascript:alert(1)').valid, false);
  assert.equal(validateOptionalImagePath('data:image/svg+xml,<svg/>').valid, false);
});

test('validateSettingsInput validates and preserves editable heroSubtitle and heroDescription', () => {
  const ok = validateSettingsInput({
    ...INITIAL_SETTINGS,
    heroSubtitle: 'أحلى شاورما وكريب في المحمودية',
    heroDescription: 'عروض يومية طازجة وتوصيل سريع حتى باب البيت.',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized.heroSubtitle, 'أحلى شاورما وكريب في المحمودية');
  assert.equal(
    ok.sanitized.heroDescription,
    'عروض يومية طازجة وتوصيل سريع حتى باب البيت.'
  );

  const arabicDigits = validateSettingsInput({
    ...INITIAL_SETTINGS,
    phone: '٠١٠٩٧٣٩٢٩٥٤',
    whatsapp: '٠١٠٩٨٢٢٤٦٥٧',
  });
  assert.equal(arabicDigits.valid, true);
  assert.equal(arabicDigits.sanitized.phone, '01097392954');
  assert.equal(arabicDigits.sanitized.whatsapp, '01098224657');

  const tooLong = validateSettingsInput({
    ...INITIAL_SETTINGS,
    heroSubtitle: 'أ'.repeat(141),
  });
  assert.equal(tooLong.valid, false);
});

test('getUpsellAddonGroups returns live addons, drinks, and sides excluding triggering item', () => {
  const { coreAddons, drinkSuggestions, sideSuggestions } = getUpsellAddonGroups(
    INITIAL_MENU_ITEMS,
    'pot-cheddar'
  );
  assert.equal(coreAddons.length, 3);
  assert.equal(drinkSuggestions.length, 4);
  assert.ok(drinkSuggestions.some((i) => i.id === 'drink-cola'));
  assert.ok(coreAddons.some((i) => i.id === 'addon-fries'));
  assert.ok(coreAddons.some((i) => i.id === 'addon-toumeya-lg'));
  assert.ok(sideSuggestions.every((i) => i.id !== 'pot-cheddar'));
  assert.equal(sideSuggestions.length, 3);
});

test('shouldPromptCompleteOrder prompts for main dishes and skips addon and drink items', () => {
  const shawarma = INITIAL_MENU_ITEMS.find((i) => i.id === 'shawarma-arabi-chicken')!;
  const fries = INITIAL_MENU_ITEMS.find((i) => i.id === 'addon-fries')!;
  const cola = INITIAL_MENU_ITEMS.find((i) => i.id === 'drink-cola')!;
  assert.equal(shouldPromptCompleteOrder(shawarma, INITIAL_MENU_ITEMS), true);
  assert.equal(shouldPromptCompleteOrder(fries, INITIAL_MENU_ITEMS), false);
  assert.equal(shouldPromptCompleteOrder(cola, INITIAL_MENU_ITEMS), false);
});

test('formatOrderSummaryText supports both delivery and branch pickup fulfillment modes', () => {
  const cart = [
    {
      key: 'shawarma-arabi-chicken__وجبة',
      itemId: 'shawarma-arabi-chicken',
      nameAr: 'وجبة شاورما عربي فراخ',
      variantLabel: 'وجبة',
      unitPrice: 130,
      quantity: 1,
    },
  ];

  const deliveryMsg = formatOrderSummaryText({
    restaurantName: 'مطعم مستر فود',
    cart,
    fulfillmentType: 'delivery',
    customerName: 'أحمد',
    customerAddress: 'شارع البحر',
  });
  assert.ok(deliveryMsg.includes('طريقة الاستلام: توصيل للمنزل'));
  assert.ok(deliveryMsg.includes('العنوان: شارع البحر'));

  const pickupMsg = formatOrderSummaryText({
    restaurantName: 'مطعم مستر فود',
    cart,
    fulfillmentType: 'pickup',
    branchAddress: 'المحمودية - المنشية - أمام المركز الفني',
    customerName: 'أحمد',
    customerAddress: 'شارع البحر',
  });
  assert.ok(pickupMsg.includes('طريقة الاستلام: الاستلام من الفرع'));
  assert.ok(pickupMsg.includes('الفرع: المحمودية - المنشية - أمام المركز الفني'));
  assert.ok(!pickupMsg.includes('العنوان: شارع البحر'));
});

test('validateAdminCredentials validates email and password length for sign-in', () => {
  const okSignin = validateAdminCredentials({
    email: '  Admin@MrFood.com  ',
    password: 'secret123',
  });
  assert.equal(okSignin.valid, true);
  assert.equal(okSignin.email, 'admin@mrfood.com');

  const badEmail = validateAdminCredentials({
    email: 'not-an-email',
    password: 'secret123',
  });
  assert.equal(badEmail.valid, false);

  const shortPass = validateAdminCredentials({
    email: 'admin@mrfood.com',
    password: '123',
  });
  assert.equal(shortPass.valid, false);
});

test('mapFirebaseAuthError returns clear Arabic messages for key auth codes', () => {
  assert.ok(mapFirebaseAuthError('auth/operation-not-allowed').includes('Email/Password'));
  assert.ok(mapFirebaseAuthError('auth/invalid-credential').includes('غير صحيحة'));
  assert.ok(mapFirebaseAuthError('auth/invalid-email').includes('صيغة'));
});

test('calculateDiscountPercent computes accurate percentage and ignores invalid discounts', () => {
  assert.equal(calculateDiscountPercent(260, 215), 17);
  assert.equal(calculateDiscountPercent(160, 120), 25);
  assert.equal(calculateDiscountPercent(120, 120), null);
  assert.equal(calculateDiscountPercent(100, 120), null);
  assert.equal(calculateDiscountPercent(undefined, 100), null);
});

test('getRestaurantOpenStatus handles overnight schedules accurately (12:00 PM -> 2:00 AM)', () => {
  const at11AM = new Date(2026, 5, 1, 11, 30);
  const atNoon = new Date(2026, 5, 1, 12, 0);
  const at11PM = new Date(2026, 5, 1, 23, 45);
  const at1AM = new Date(2026, 5, 2, 1, 15);
  const at2AM = new Date(2026, 5, 2, 2, 0);

  assert.equal(getRestaurantOpenStatus(12, 2, at11AM).isOpen, false);
  assert.equal(getRestaurantOpenStatus(12, 2, atNoon).isOpen, true);
  assert.equal(getRestaurantOpenStatus(12, 2, at11PM).isOpen, true);
  assert.equal(getRestaurantOpenStatus(12, 2, at1AM).isOpen, true);
  assert.equal(getRestaurantOpenStatus(12, 2, at2AM).isOpen, false);
  assert.equal(getRestaurantOpenStatus(12, 12, at11AM).isOpen, true);
});

test('dish customization key, unit price, delivery zone total, and WhatsApp formatting work end-to-end', () => {
  const spicy = DISH_CUSTOMIZATION_OPTIONS.find((o) => o.id === 'opt-spicy')!;
  const noPickles = DISH_CUSTOMIZATION_OPTIONS.find((o) => o.id === 'opt-no-pickles')!;
  const extraMozz = DISH_CUSTOMIZATION_OPTIONS.find((o) => o.id === 'opt-extra-mozzarella')!;

  const customPrice = calculateCustomizedUnitPrice(95, [spicy, noPickles, extraMozz]);
  assert.equal(customPrice, 110);

  const keyA = buildCartItemKey('sandwich-shawarma', 'XL', ['سبايسي (حار)', 'بدون مخلل']);
  const keyB = buildCartItemKey('sandwich-shawarma', 'XL', ['بدون مخلل', 'سبايسي (حار)']);
  assert.equal(keyA, keyB);

  const zone = DEFAULT_DELIVERY_ZONES.find((z) => z.id === 'zone-mahmoudiya')!;
  assert.deepEqual(calculateOrderGrandTotal(220, 'delivery', zone), {
    subtotal: 220,
    deliveryFee: 15,
    grandTotal: 235,
  });
  assert.deepEqual(calculateOrderGrandTotal(220, 'pickup', zone), {
    subtotal: 220,
    deliveryFee: 0,
    grandTotal: 220,
  });

  const msg = formatOrderSummaryText({
    restaurantName: 'مطعم مستر فود',
    cart: [
      {
        key: keyA,
        itemId: 'sandwich-shawarma',
        nameAr: 'ساندوتش شاورما',
        variantLabel: 'XL',
        unitPrice: customPrice,
        quantity: 2,
        customizations: ['سبايسي (حار)', 'بدون مخلل', 'إضافة جبنة موتزاريلا'],
      },
    ],
    fulfillmentType: 'delivery',
    selectedZone: zone,
    customerAddress: 'شارع المركز الفني',
  });
  assert.ok(msg.includes('[سبايسي (حار)، بدون مخلل، إضافة جبنة موتزاريلا]'));
  assert.ok(msg.includes('منطقة التوصيل: المحمودية (البلد) (+15 ج.م)'));
  assert.ok(msg.includes('الإجمالي النهائي: 235 ج.م'));
});

test('validateOfferInput and validateDeliveryZones enforce blueprint bounds', () => {
  assert.equal(INITIAL_OFFERS.length, 3);
  const okOffer = validateOfferInput(INITIAL_OFFERS[0]);
  assert.equal(okOffer.valid, true);

  const badOffer = validateOfferInput({
    titleAr: 'عرض غير صالح',
    description: '',
    originalPrice: 100,
    offerPrice: 120,
  });
  assert.equal(badOffer.valid, false);

  const okZones = validateDeliveryZones(DEFAULT_DELIVERY_ZONES);
  assert.equal(okZones.valid, true);
  assert.equal(okZones.sanitized.length, 4);

  const badZones = validateDeliveryZones([
    { id: 'bad zone!', nameAr: '', fee: -5, estimatedMinutes: 2 },
  ]);
  assert.equal(badZones.valid, false);
});

test('validateSettingsInput validates googleMapsUrl and heroImageUrl and buildGoogleMapsDirectionsUrl falls back to address', () => {
  const ok = validateSettingsInput({
    ...INITIAL_SETTINGS,
    googleMapsUrl: 'maps.google.com/?q=31.18,30.52',
    heroImageUrl: '/src/assets/images/dishes/bonus-crepe-platter.jpg',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized.googleMapsUrl, 'https://maps.google.com/?q=31.18,30.52');
  assert.equal(ok.sanitized.heroImageUrl, '/src/assets/images/dishes/bonus-crepe-platter.jpg');

  const badMaps = validateSettingsInput({
    ...INITIAL_SETTINGS,
    googleMapsUrl: 'javascript:alert(1)',
  });
  assert.equal(badMaps.valid, false);

  const badHero = validateSettingsInput({
    ...INITIAL_SETTINGS,
    heroImageUrl: 'data:text/html,<script>alert(1)</script>',
  });
  assert.equal(badHero.valid, false);

  assert.equal(
    buildGoogleMapsDirectionsUrl('https://maps.app.goo.gl/abc123', 'المحمودية'),
    'https://maps.app.goo.gl/abc123'
  );
  assert.ok(
    buildGoogleMapsDirectionsUrl('', 'المحمودية - المنشية').startsWith(
      'https://www.google.com/maps/search/?api=1&query='
    )
  );
});

test('formatOrderSummaryText includes closed-hours pre-order notice when requested', () => {
  const msg = formatOrderSummaryText({
    restaurantName: 'مطعم مستر فود',
    cart: [
      {
        key: 'drink-cola__كانز',
        itemId: 'drink-cola',
        nameAr: 'كولا مثلجة',
        variantLabel: 'كانز',
        unitPrice: 20,
        quantity: 2,
      },
    ],
    isClosedPreOrder: true,
    nextOpenDetailAr: 'يفتح الساعة 12:00 ظهراً',
  });
  assert.ok(msg.includes('طلب حجز مسبق خارج مواعيد العمل الحالية'));
  assert.ok(msg.includes('يفتح الساعة 12:00 ظهراً'));
});

test('parseSavedCart and parseSavedCustomerPrefs safely hydrate valid entries and discard corrupt data', () => {
  const validCartJson = JSON.stringify([
    {
      key: 'drink-cola__كانز',
      itemId: 'drink-cola',
      nameAr: 'كولا مثلجة',
      variantLabel: 'كانز',
      unitPrice: 20,
      quantity: 2,
    },
    { key: '', itemId: '', nameAr: '', variantLabel: '', unitPrice: -5, quantity: 0 },
  ]);
  const parsedCart = parseSavedCart(validCartJson);
  assert.equal(parsedCart.length, 1);
  assert.equal(parsedCart[0].itemId, 'drink-cola');
  assert.deepEqual(parseSavedCart('{broken json'), []);

  const parsedPrefs = parseSavedCustomerPrefs(
    JSON.stringify({
      fulfillmentType: 'pickup',
      selectedZoneId: 'zone-manshia',
      customerName: 'محمد',
      customerAddress: 'شارع المركز',
    })
  );
  assert.equal(parsedPrefs.fulfillmentType, 'pickup');
  assert.equal(parsedPrefs.customerName, 'محمد');
  assert.equal(parseSavedCustomerPrefs('invalid').fulfillmentType, 'delivery');
});

test('showOffersAndDiscounts defaults to false and is preserved accurately by validateSettingsInput', () => {
  assert.equal(INITIAL_SETTINGS.showOffersAndDiscounts, false);

  const disabled = validateSettingsInput({ ...INITIAL_SETTINGS });
  assert.equal(disabled.valid, true);
  assert.equal(disabled.sanitized.showOffersAndDiscounts, false);

  const enabled = validateSettingsInput({
    ...INITIAL_SETTINGS,
    showOffersAndDiscounts: true,
  });
  assert.equal(enabled.valid, true);
  assert.equal(enabled.sanitized.showOffersAndDiscounts, true);
});

