import { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { ShoppingBag } from 'lucide-react';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL } from './firebase';
import {
  INITIAL_CATEGORIES,
  INITIAL_MENU_ITEMS,
  INITIAL_OFFERS,
  INITIAL_SETTINGS,
} from './data/seedMenu';
import {
  checkIsRegisteredAdmin,
  claimInitialAdminIfUnclaimed,
  deleteCategoryFromCloud,
  deleteMenuItemFromCloud,
  deleteOfferFromCloud,
  fetchMenuData,
  saveCategoryToCloud,
  saveLocalDraft,
  saveMenuItemToCloud,
  saveOfferToCloud,
  saveSettingsToCloud,
  syncFullMenuToCloud,
} from './services/menuStore';
import {
  buildCartItemKey,
  calculateCartTotals,
  parseSavedCart,
  shouldPromptCompleteOrder,
} from './utils/menuLogic';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { DailyOffersSection } from './components/DailyOffersSection';
import { FeaturedSection } from './components/FeaturedSection';
import { MenuCatalog } from './components/MenuCatalog';
import { SocialFooter } from './components/SocialFooter';
import { CartDrawer } from './components/CartDrawer';
import { CompleteOrderModal } from './components/CompleteOrderModal';
import { DishCustomizeModal } from './components/DishCustomizeModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { AdminDashboard } from './components/admin/AdminDashboard';
import type {
  AppView,
  CartItem,
  DailyOffer,
  MenuCategory,
  MenuItem,
  RestaurantSettings,
} from './types/menu';

const CART_STORAGE_KEY = 'mr_food_cart_v1';

function readInitialViewFromHash(): AppView {
  if (typeof window !== 'undefined' && window.location.hash.toLowerCase() === '#admin') {
    return 'admin';
  }
  return 'menu';
}

function loadInitialCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    return parseSavedCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return [];
  }
}

function AppContent() {
  const [activeView, setActiveView] = useState<AppView>(readInitialViewFromHash);
  const [user, setUser] = useState<User | null>(null);
  const [isDbAdmin, setIsDbAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const [settings, setSettings] = useState<RestaurantSettings>(INITIAL_SETTINGS);
  const [categories, setCategories] = useState<MenuCategory[]>(INITIAL_CATEGORIES);
  const [items, setItems] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [offers, setOffers] = useState<DailyOffer[]>(INITIAL_OFFERS);
  const [dataSource, setDataSource] = useState<'cloud' | 'local' | 'seed'>('seed');
  const [isLoading, setIsLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCompleteOrderOpen, setIsCompleteOrderOpen] = useState(false);
  const [customizingTarget, setCustomizingTarget] = useState<{
    item: MenuItem;
    variantIndex: number;
  } | null>(null);
  const [lastAddedItem, setLastAddedItem] = useState<{
    itemId: string;
    nameAr: string;
    variantLabel: string;
  } | null>(null);

  // Persist cart automatically so customers never lose their order on refresh
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [cart]);

  // Support direct #admin bookmark / URL hash navigation
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash.toLowerCase() === '#admin') {
        setActiveView('admin');
      } else if (window.location.hash === '') {
        setActiveView('menu');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateToView = (view: AppView) => {
    setActiveView(view);
    try {
      if (view === 'admin') {
        if (window.location.hash.toLowerCase() !== '#admin') {
          window.history.replaceState(null, '', '#admin');
        }
      } else if (window.location.hash.toLowerCase() === '#admin') {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}`
        );
      }
    } catch {
      // Ignore history API errors in restricted frames
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isAuthorizedAdmin = Boolean(
    user &&
      (isDbAdmin ||
        (user.emailVerified &&
          user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()))
  );

  // Subscribe to Firebase Auth state & verify/claim UID in /admins collection atomically
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;
      setUser(firebaseUser);
      if (firebaseUser) {
        let registered = await checkIsRegisteredAdmin(firebaseUser.uid);
        if (!registered && firebaseUser.email) {
          const claimStatus = await claimInitialAdminIfUnclaimed(
            firebaseUser.uid,
            firebaseUser.email
          );
          registered = claimStatus === 'already-admin' || claimStatus === 'claimed';
        }
        if (!active) return;
        setIsDbAdmin(registered);
      } else {
        setIsDbAdmin(false);
      }
      setAuthReady(true);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Load menu data from Firestore (or fallback to local draft / authentic seed)
  useEffect(() => {
    if (!authReady) return;
    let active = true;
    setIsLoading(true);

    fetchMenuData(isAuthorizedAdmin)
      .then((snapshot) => {
        if (!active) return;
        setSettings(snapshot.settings);
        setCategories(snapshot.categories);
        setItems(snapshot.items);
        setOffers(snapshot.offers);
        setDataSource(snapshot.source);
      })
      .catch(() => {
        // Keep seeded menu data available cleanly
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, isAuthorizedAdmin]);

  // Keep local draft persisted whenever updated
  const persistLocalSnapshot = (
    nextSettings: RestaurantSettings,
    nextCategories: MenuCategory[],
    nextItems: MenuItem[],
    nextOffers: DailyOffer[],
    hasLocalEdits: boolean
  ) => {
    saveLocalDraft({
      settings: nextSettings,
      categories: nextCategories,
      items: nextItems,
      offers: nextOffers,
      hasLocalEdits,
    });
  };

  // Cart handlers
  const addItemToCart = (
    item: MenuItem,
    variantLabel: string,
    unitPrice: number,
    options?: { quantity?: number; customizations?: string[] }
  ) => {
    const qtyToAdd = Math.max(1, options?.quantity ?? 1);
    const customizations =
      options?.customizations && options.customizations.length > 0
        ? options.customizations
        : undefined;
    const key = buildCartItemKey(item.id, variantLabel, customizations);

    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) =>
          c.key === key ? { ...c, quantity: c.quantity + qtyToAdd } : c
        );
      }
      return [
        ...prev,
        {
          key,
          itemId: item.id,
          nameAr: item.nameAr,
          variantLabel,
          unitPrice,
          quantity: qtyToAdd,
          customizations,
        },
      ];
    });
  };

  const handleAddToCart = (item: MenuItem, variantLabel: string, unitPrice: number) => {
    addItemToCart(item, variantLabel, unitPrice);
    if (shouldPromptCompleteOrder(item, items)) {
      setLastAddedItem({ itemId: item.id, nameAr: item.nameAr, variantLabel });
      setIsCompleteOrderOpen(true);
    }
  };

  const handleConfirmCustomizedAdd = (params: {
    item: MenuItem;
    variantLabel: string;
    unitPrice: number;
    quantity: number;
    customizations: string[];
  }) => {
    addItemToCart(params.item, params.variantLabel, params.unitPrice, {
      quantity: params.quantity,
      customizations: params.customizations,
    });
    if (shouldPromptCompleteOrder(params.item, items)) {
      setLastAddedItem({
        itemId: params.item.id,
        nameAr: params.item.nameAr,
        variantLabel: params.variantLabel,
      });
      setIsCompleteOrderOpen(true);
    }
  };

  const handleUpdateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  };

  // Admin mutation handlers
  const handleSaveItem = async (updatedItem: MenuItem) => {
    const exists = items.some((i) => i.id === updatedItem.id);
    const nextItems = exists
      ? items.map((i) => (i.id === updatedItem.id ? updatedItem : i))
      : [...items, updatedItem];

    setItems(nextItems);
    persistLocalSnapshot(settings, categories, nextItems, offers, !isAuthorizedAdmin);

    if (isAuthorizedAdmin) {
      if (dataSource !== 'cloud') {
        await syncFullMenuToCloud({ settings, categories, items: nextItems, offers });
        setDataSource('cloud');
      } else {
        await saveMenuItemToCloud(updatedItem);
      }
    } else {
      setDataSource('local');
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    const nextItems = items.filter((i) => i.id !== itemId);
    setItems(nextItems);
    persistLocalSnapshot(settings, categories, nextItems, offers, !isAuthorizedAdmin);

    if (isAuthorizedAdmin && dataSource === 'cloud') {
      await deleteMenuItemFromCloud(itemId);
    } else if (!isAuthorizedAdmin) {
      setDataSource('local');
    }
  };

  const handleSaveCategory = async (updatedCat: MenuCategory) => {
    const exists = categories.some((c) => c.id === updatedCat.id);
    const nextCategories = exists
      ? categories.map((c) => (c.id === updatedCat.id ? updatedCat : c))
      : [...categories, updatedCat];

    setCategories(nextCategories);
    persistLocalSnapshot(settings, nextCategories, items, offers, !isAuthorizedAdmin);

    if (isAuthorizedAdmin) {
      if (dataSource !== 'cloud') {
        await syncFullMenuToCloud({ settings, categories: nextCategories, items, offers });
        setDataSource('cloud');
      } else {
        await saveCategoryToCloud(updatedCat);
      }
    } else {
      setDataSource('local');
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    const nextCategories = categories.filter((c) => c.id !== categoryId);
    setCategories(nextCategories);
    persistLocalSnapshot(settings, nextCategories, items, offers, !isAuthorizedAdmin);

    if (isAuthorizedAdmin && dataSource === 'cloud') {
      await deleteCategoryFromCloud(categoryId);
    } else if (!isAuthorizedAdmin) {
      setDataSource('local');
    }
  };

  const handleSaveOffer = async (updatedOffer: DailyOffer) => {
    const exists = offers.some((o) => o.id === updatedOffer.id);
    const nextOffers = exists
      ? offers.map((o) => (o.id === updatedOffer.id ? updatedOffer : o))
      : [...offers, updatedOffer];

    setOffers(nextOffers);
    persistLocalSnapshot(settings, categories, items, nextOffers, !isAuthorizedAdmin);

    if (isAuthorizedAdmin) {
      await saveOfferToCloud(updatedOffer);
      setDataSource('cloud');
      persistLocalSnapshot(settings, categories, items, nextOffers, false);
    } else {
      setDataSource('local');
    }
  };

  const handleDeleteOffer = async (offerId: string) => {
    const nextOffers = offers.filter((o) => o.id !== offerId);
    setOffers(nextOffers);
    persistLocalSnapshot(settings, categories, items, nextOffers, !isAuthorizedAdmin);

    if (isAuthorizedAdmin && dataSource === 'cloud') {
      await deleteOfferFromCloud(offerId);
    } else if (!isAuthorizedAdmin) {
      setDataSource('local');
    }
  };

  const handleSaveSettings = async (updatedSettings: RestaurantSettings) => {
    setSettings(updatedSettings);
    persistLocalSnapshot(updatedSettings, categories, items, offers, !isAuthorizedAdmin);

    if (isAuthorizedAdmin) {
      await saveSettingsToCloud(updatedSettings);
      setDataSource('cloud');
      persistLocalSnapshot(updatedSettings, categories, items, offers, false);
    } else {
      setDataSource('local');
    }
  };

  const handleSignInEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const status = await claimInitialAdminIfUnclaimed(
      cred.user.uid,
      cred.user.email || email
    );
    if (status === 'already-admin' || status === 'claimed') {
      setIsDbAdmin(true);
    } else {
      setIsDbAdmin(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setIsDbAdmin(false);
  };

  const handleSyncAllToCloud = async () => {
    await syncFullMenuToCloud({ settings, categories, items, offers });
    persistLocalSnapshot(settings, categories, items, offers, false);
    setDataSource('cloud');
  };

  const { itemCount, subtotal } = calculateCartTotals(cart);
  const availableItemsCount = items.filter((i) => i.isAvailable).length;
  const activeCategoriesCount = categories.filter((c) => c.isActive).length;
  const showOffersAndDiscounts = Boolean(settings.showOffersAndDiscounts);
  const hasVisibleOffers =
    showOffersAndDiscounts && offers.some((o) => o.isActive);
  const heroDish =
    items.find((i) => i.id === 'shawarma-arabi-chicken') ||
    items.find((i) => i.isAvailable && i.isFeatured) ||
    items[0];

  return (
    <div dir="rtl" className="min-h-screen bg-[#2B2B2D] text-[#FAFAFA] flex flex-col overflow-x-clip">
      <Header
        settings={settings}
        activeView={activeView}
        cartCount={itemCount}
        showOffersLink={hasVisibleOffers}
        onNavigateView={navigateToView}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <main className="flex-1 min-w-0">
        {activeView === 'menu' ? (
          <>
            <HeroSection
              settings={settings}
              totalItemsCount={availableItemsCount}
              categoriesCount={activeCategoriesCount}
              heroDishName={heroDish?.nameAr || 'وجبة شاورما عربي فراخ'}
              heroDishPrice={heroDish?.variants?.[0]?.price ?? 130}
            />
            {showOffersAndDiscounts && (
              <DailyOffersSection
                offers={offers}
                onAddOfferToCart={handleAddToCart}
              />
            )}
            <FeaturedSection
              items={items}
              categories={categories}
              showDiscounts={showOffersAndDiscounts}
              onAddToCart={handleAddToCart}
              onCustomizeItem={(item, variantIndex) =>
                setCustomizingTarget({ item, variantIndex })
              }
            />
            <MenuCatalog
              categories={categories}
              items={items}
              cart={cart}
              showDiscounts={showOffersAndDiscounts}
              onAddToCart={handleAddToCart}
              onCustomizeItem={(item, variantIndex) =>
                setCustomizingTarget({ item, variantIndex })
              }
              onUpdateCartQty={handleUpdateCartQty}
            />
            {isLoading && (
              <div className="sr-only" role="status">
                جاري تحديث قائمة الطعام
              </div>
            )}
          </>
        ) : (
          <AdminDashboard
            user={user}
            isAuthorizedAdmin={isAuthorizedAdmin}
            dataSource={dataSource}
            settings={settings}
            categories={categories}
            items={items}
            offers={offers}
            onSignInEmail={handleSignInEmail}
            onSignOut={handleSignOut}
            onSyncAllToCloud={handleSyncAllToCloud}
            onSaveItem={handleSaveItem}
            onDeleteItem={handleDeleteItem}
            onSaveCategory={handleSaveCategory}
            onDeleteCategory={handleDeleteCategory}
            onSaveOffer={handleSaveOffer}
            onDeleteOffer={handleDeleteOffer}
            onSaveSettings={handleSaveSettings}
            onBackToMenu={() => navigateToView('menu')}
          />
        )}
      </main>

      {activeView === 'menu' && (
        <SocialFooter
          settings={settings}
          onOpenAdmin={() => navigateToView('admin')}
        />
      )}

      {/* Subtle Floating Cart Summary on Mobile when items are added */}
      {activeView === 'menu' &&
        itemCount > 0 &&
        !isCartOpen &&
        !isCompleteOrderOpen &&
        !customizingTarget && (
          <div className="fixed bottom-3 inset-x-3 sm:hidden z-30">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-[#D8A446] text-[#1F1F20] font-extrabold text-sm shadow-xl cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <ShoppingBag className="w-4 h-4" />
                <span>مراجعة الطلب ({itemCount})</span>
              </span>
              <span className="tabular-nums font-black">{subtotal} ج.م</span>
            </button>
          </div>
        )}

      <DishCustomizeModal
        key={
          customizingTarget
            ? `${customizingTarget.item.id}-${customizingTarget.variantIndex}`
            : 'closed'
        }
        item={customizingTarget?.item ?? null}
        initialVariantIndex={customizingTarget?.variantIndex ?? 0}
        onConfirmAdd={handleConfirmCustomizedAdd}
        onClose={() => setCustomizingTarget(null)}
      />

      <CompleteOrderModal
        isOpen={isCompleteOrderOpen}
        lastAddedItem={lastAddedItem}
        items={items}
        cart={cart}
        onAddAddon={(addon, label, price) => addItemToCart(addon, label, price)}
        onUpdateCartQty={handleUpdateCartQty}
        onProceedToCart={() => {
          setIsCompleteOrderOpen(false);
          setIsCartOpen(true);
        }}
        onClose={() => setIsCompleteOrderOpen(false)}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        settings={settings}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onOpenCompleteOrder={() => {
          setLastAddedItem(null);
          setIsCartOpen(false);
          setIsCompleteOrderOpen(true);
        }}
      />

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
