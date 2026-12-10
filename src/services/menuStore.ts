import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_DELIVERY_ZONES,
  DISH_IMAGES,
  INITIAL_CATEGORIES,
  INITIAL_MENU_ITEMS,
  INITIAL_OFFERS,
  INITIAL_SETTINGS,
} from '../data/seedMenu';
import type {
  DailyOffer,
  MenuCategory,
  MenuItem,
  MenuVariant,
  RestaurantSettings,
} from '../types/menu';

function normalizeLoadedItems(items: MenuItem[]): MenuItem[] {
  return items.map((item) => ({
    ...item,
    imageUrl: item.imageUrl || DISH_IMAGES[item.id] || '',
  }));
}

function normalizeLoadedSettings(raw: Partial<RestaurantSettings>): RestaurantSettings {
  return {
    ...INITIAL_SETTINGS,
    ...raw,
    googleMapsUrl: typeof raw.googleMapsUrl === 'string' ? raw.googleMapsUrl : '',
    heroImageUrl: typeof raw.heroImageUrl === 'string' ? raw.heroImageUrl : '',
    openHour: typeof raw.openHour === 'number' ? raw.openHour : INITIAL_SETTINGS.openHour ?? 12,
    closeHour: typeof raw.closeHour === 'number' ? raw.closeHour : INITIAL_SETTINGS.closeHour ?? 2,
    deliveryZones:
      Array.isArray(raw.deliveryZones) && raw.deliveryZones.length > 0
        ? raw.deliveryZones
        : DEFAULT_DELIVERY_ZONES,
    showOffersAndDiscounts:
      typeof raw.showOffersAndDiscounts === 'boolean' ? raw.showOffersAndDiscounts : false,
  };
}

function serializeVariant(v: MenuVariant): Record<string, unknown> {
  const base: Record<string, unknown> = {
    label: v.label.trim(),
    price: Number(v.price),
  };
  if (typeof v.originalPrice === 'number' && !Number.isNaN(v.originalPrice) && v.originalPrice > 0) {
    base.originalPrice = Number(v.originalPrice);
  }
  return base;
}

function serializeSettingsPayload(settings: RestaurantSettings) {
  return {
    nameAr: settings.nameAr,
    nameEn: settings.nameEn,
    tagline: settings.tagline,
    heroSubtitle: settings.heroSubtitle ?? '',
    heroDescription: settings.heroDescription ?? '',
    address: settings.address,
    workingHours: settings.workingHours,
    phone: settings.phone,
    whatsapp: settings.whatsapp,
    facebookUrl: settings.facebookUrl,
    instagramUrl: settings.instagramUrl,
    tiktokUrl: settings.tiktokUrl,
    googleMapsUrl: settings.googleMapsUrl ?? '',
    heroImageUrl: settings.heroImageUrl ?? '',
    openHour: typeof settings.openHour === 'number' ? settings.openHour : 12,
    closeHour: typeof settings.closeHour === 'number' ? settings.closeHour : 2,
    deliveryZones: (settings.deliveryZones ?? DEFAULT_DELIVERY_ZONES).slice(0, 12).map((z) => ({
      id: z.id,
      nameAr: z.nameAr.trim(),
      fee: Number(z.fee),
      estimatedMinutes: Number(z.estimatedMinutes ?? 30),
    })),
    showOffersAndDiscounts: Boolean(settings.showOffersAndDiscounts),
  };
}

const LOCAL_STORAGE_KEY = 'mr_food_menu_state_v1';

export interface MenuSnapshot {
  settings: RestaurantSettings;
  categories: MenuCategory[];
  items: MenuItem[];
  offers: DailyOffer[];
  source: 'cloud' | 'local' | 'seed';
  hasLocalEdits?: boolean;
}

export function loadLocalDraft(): MenuSnapshot | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MenuSnapshot>;
    if (!parsed.settings || !Array.isArray(parsed.categories) || !Array.isArray(parsed.items)) {
      return null;
    }
    return {
      settings: normalizeLoadedSettings(parsed.settings),
      categories: parsed.categories,
      items: normalizeLoadedItems(parsed.items),
      offers: Array.isArray(parsed.offers) ? parsed.offers : INITIAL_OFFERS,
      source: 'local',
      hasLocalEdits: Boolean(parsed.hasLocalEdits),
    };
  } catch {
    return null;
  }
}

export function saveLocalDraft(data: {
  settings: RestaurantSettings;
  categories: MenuCategory[];
  items: MenuItem[];
  offers: DailyOffer[];
  hasLocalEdits?: boolean;
}): void {
  try {
    window.localStorage.setItem(
      LOCAL_STORAGE_KEY,
      JSON.stringify({
        settings: data.settings,
        categories: data.categories,
        items: data.items,
        offers: data.offers,
        hasLocalEdits: Boolean(data.hasLocalEdits),
      })
    );
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function clearLocalDraft(): void {
  try {
    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Loads restaurant menu data (settings, categories, items, offers) from Firestore.
 * Falls back cleanly to local draft or authentic MR. FOOD seed data if Firestore has not been seeded yet.
 */
export async function fetchMenuData(isAdmin: boolean): Promise<MenuSnapshot> {
  const localDraft = loadLocalDraft();

  if (!isAdmin && localDraft?.hasLocalEdits) {
    return localDraft;
  }

  try {
    const settingsRef = doc(db, 'settings', 'restaurant');
    const categoriesQuery = isAdmin
      ? query(collection(db, 'categories'), limit(50))
      : query(collection(db, 'categories'), where('isActive', '==', true), limit(50));
    const itemsQuery = isAdmin
      ? query(collection(db, 'menuItems'), limit(200))
      : query(collection(db, 'menuItems'), where('isAvailable', '==', true), limit(200));
    const offersQuery = isAdmin
      ? query(collection(db, 'offers'), limit(30))
      : query(collection(db, 'offers'), where('isActive', '==', true), limit(30));

    const [settingsSnap, categoriesSnap, itemsSnap, offersSnap] = await Promise.all([
      getDoc(settingsRef),
      getDocs(categoriesQuery),
      getDocs(itemsQuery),
      getDocs(offersQuery).catch(() => null),
    ]);

    const hasCloudData =
      settingsSnap.exists() ||
      !categoriesSnap.empty ||
      !itemsSnap.empty ||
      Boolean(offersSnap && !offersSnap.empty);

    if (hasCloudData) {
      const settingsData = settingsSnap.exists()
        ? normalizeLoadedSettings(settingsSnap.data() as Partial<RestaurantSettings>)
        : (localDraft?.settings ?? INITIAL_SETTINGS);

      const categoriesData = !categoriesSnap.empty
        ? categoriesSnap.docs
            .map((d) => d.data() as MenuCategory)
            .sort((a, b) => a.sortOrder - b.sortOrder)
        : INITIAL_CATEGORIES;

      const itemsData = !itemsSnap.empty
        ? normalizeLoadedItems(
            itemsSnap.docs
              .map((d) => d.data() as MenuItem)
              .sort((a, b) => a.sortOrder - b.sortOrder)
          )
        : INITIAL_MENU_ITEMS;

      const offersData =
        offersSnap && !offersSnap.empty
          ? offersSnap.docs
              .map((d) => d.data() as DailyOffer)
              .sort((a, b) => a.sortOrder - b.sortOrder)
          : INITIAL_OFFERS;

      return {
        settings: settingsData,
        categories: categoriesData,
        items: itemsData,
        offers: offersData,
        source: 'cloud',
      };
    }
  } catch (error) {
    if (isAdmin) {
      handleFirestoreError(error, OperationType.LIST, 'menuItems');
    }
  }

  if (localDraft) {
    return localDraft;
  }

  return {
    settings: INITIAL_SETTINGS,
    categories: INITIAL_CATEGORIES,
    items: INITIAL_MENU_ITEMS,
    offers: INITIAL_OFFERS,
    source: 'seed',
  };
}

/**
 * Seeds or syncs the full restaurant settings, categories, items, and offers into Firestore atomically.
 * Requires verified admin authentication.
 */
export async function syncFullMenuToCloud(data: {
  settings: RestaurantSettings;
  categories: MenuCategory[];
  items: MenuItem[];
  offers: DailyOffer[];
}): Promise<void> {
  const path = 'settings/restaurant';
  try {
    const batch = writeBatch(db);
    const ts = serverTimestamp();

    batch.set(doc(db, 'settings', 'restaurant'), {
      ...serializeSettingsPayload(data.settings),
      updatedAt: ts,
    });

    for (const cat of data.categories) {
      batch.set(doc(db, 'categories', cat.id), {
        id: cat.id,
        nameAr: cat.nameAr,
        subtitle: cat.subtitle,
        imageKey: cat.imageKey,
        sortOrder: cat.sortOrder,
        isActive: cat.isActive,
        updatedAt: ts,
      });
    }

    for (const item of data.items) {
      batch.set(doc(db, 'menuItems', item.id), {
        id: item.id,
        categoryId: item.categoryId,
        nameAr: item.nameAr,
        description: item.description,
        imageUrl: item.imageUrl ?? '',
        variants: item.variants.map(serializeVariant),
        isAvailable: item.isAvailable,
        isFeatured: item.isFeatured,
        sortOrder: item.sortOrder,
        updatedAt: ts,
      });
    }

    for (const offer of data.offers) {
      batch.set(doc(db, 'offers', offer.id), {
        id: offer.id,
        titleAr: offer.titleAr,
        description: offer.description,
        imageUrl: offer.imageUrl ?? '',
        originalPrice: Number(offer.originalPrice),
        offerPrice: Number(offer.offerPrice),
        badgeText: offer.badgeText ?? '',
        isActive: offer.isActive,
        sortOrder: offer.sortOrder,
        updatedAt: ts,
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSettingsToCloud(settings: RestaurantSettings): Promise<void> {
  const path = 'settings/restaurant';
  try {
    await setDoc(doc(db, 'settings', 'restaurant'), {
      ...serializeSettingsPayload(settings),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCategoryToCloud(category: MenuCategory): Promise<void> {
  const path = `categories/${category.id}`;
  try {
    await setDoc(doc(db, 'categories', category.id), {
      id: category.id,
      nameAr: category.nameAr,
      subtitle: category.subtitle,
      imageKey: category.imageKey,
      sortOrder: category.sortOrder,
      isActive: category.isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategoryFromCloud(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveMenuItemToCloud(item: MenuItem): Promise<void> {
  const path = `menuItems/${item.id}`;
  try {
    await setDoc(doc(db, 'menuItems', item.id), {
      id: item.id,
      categoryId: item.categoryId,
      nameAr: item.nameAr,
      description: item.description,
      imageUrl: item.imageUrl ?? '',
      variants: item.variants.map(serializeVariant),
      isAvailable: item.isAvailable,
      isFeatured: item.isFeatured,
      sortOrder: item.sortOrder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMenuItemFromCloud(itemId: string): Promise<void> {
  const path = `menuItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'menuItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveOfferToCloud(offer: DailyOffer): Promise<void> {
  const path = `offers/${offer.id}`;
  try {
    await setDoc(doc(db, 'offers', offer.id), {
      id: offer.id,
      titleAr: offer.titleAr,
      description: offer.description,
      imageUrl: offer.imageUrl ?? '',
      originalPrice: Number(offer.originalPrice),
      offerPrice: Number(offer.offerPrice),
      badgeText: offer.badgeText ?? '',
      isActive: offer.isActive,
      sortOrder: offer.sortOrder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteOfferFromCloud(offerId: string): Promise<void> {
  const path = `offers/${offerId}`;
  try {
    await deleteDoc(doc(db, 'offers', offerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Verifies whether the signed-in Firebase Auth UID exists in the authoritative /admins collection.
 */
export async function checkIsRegisteredAdmin(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch {
    return false;
  }
}

/**
 * Atomically claims the very first restaurant admin slot (/adminSetup/lock + /admins/{uid})
 * when no Email/Password admin has been initialized yet.
 * Subsequent users are rejected by Firestore rules because /adminSetup/lock is immutable.
 */
export async function claimInitialAdminIfUnclaimed(
  uid: string,
  email: string
): Promise<'already-admin' | 'claimed' | 'locked-by-other'> {
  const alreadyAdmin = await checkIsRegisteredAdmin(uid);
  if (alreadyAdmin) {
    return 'already-admin';
  }

  try {
    const lockSnap = await getDoc(doc(db, 'adminSetup', 'lock'));
    if (lockSnap.exists()) {
      return 'locked-by-other';
    }

    const batch = writeBatch(db);
    const ts = serverTimestamp();

    batch.set(doc(db, 'adminSetup', 'lock'), {
      initialized: true,
      ownerUid: uid,
      createdAt: ts,
    });

    batch.set(doc(db, 'admins', uid), {
      email,
      role: 'admin',
      createdAt: ts,
    });

    await batch.commit();
    return 'claimed';
  } catch {
    return 'locked-by-other';
  }
}
