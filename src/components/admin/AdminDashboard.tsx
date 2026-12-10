import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CloudUpload,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  FolderPlus,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Plus,
  QrCode,
  Search,
  Share2,
  ShieldCheck,
  Star,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { ItemEditorModal } from './ItemEditorModal';
import { OffersManager } from './OffersManager';
import { QrPosterStudio } from './QrPosterStudio';
import { SocialSettingsForm } from './SocialSettingsForm';
import {
  filterMenuItems,
  generateSafeId,
  mapFirebaseAuthError,
  validateAdminCredentials,
} from '../../utils/menuLogic';
import type {
  DailyOffer,
  MenuCategory,
  MenuItem,
  RestaurantSettings,
} from '../../types/menu';

interface AdminDashboardProps {
  user: User | null;
  isAuthorizedAdmin: boolean;
  dataSource: 'cloud' | 'local' | 'seed';
  settings: RestaurantSettings;
  categories: MenuCategory[];
  items: MenuItem[];
  offers: DailyOffer[];
  onSignInEmail: (email: string, password: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onSyncAllToCloud: () => Promise<void>;
  onSaveItem: (item: MenuItem) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onSaveCategory: (category: MenuCategory) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onSaveOffer: (offer: DailyOffer) => Promise<void>;
  onDeleteOffer: (offerId: string) => Promise<void>;
  onSaveSettings: (settings: RestaurantSettings) => Promise<void>;
  onBackToMenu: () => void;
}

type AdminTab = 'items' | 'offers' | 'categories' | 'qr' | 'social';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  isAuthorizedAdmin,
  dataSource,
  settings,
  categories,
  items,
  offers,
  onSignInEmail,
  onSignOut,
  onSyncAllToCloud,
  onSaveItem,
  onDeleteItem,
  onSaveCategory,
  onDeleteCategory,
  onSaveOffer,
  onDeleteOffer,
  onSaveSettings,
  onBackToMenu,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('items');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Category creation state
  const [newCatName, setNewCatName] = useState('');
  const [newCatSubtitle, setNewCatSubtitle] = useState('');
  const [newCatImage, setNewCatImage] = useState('shawarma');
  const [catError, setCatError] = useState<string | null>(null);

  const hasAccess = isAuthorizedAdmin;

  const filteredItems = useMemo(
    () =>
      filterMenuItems(items, {
        query: searchQuery,
        categoryId: categoryFilter,
        onlyAvailable: false,
      }),
    [items, searchQuery, categoryFilter]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const validation = validateAdminCredentials({
      email: emailInput,
      password: passwordInput,
    });

    if (!validation.valid) {
      setAuthError(validation.error || 'يرجى التحقق من البيانات المدخلة.');
      return;
    }

    setIsSubmittingAuth(true);
    try {
      await onSignInEmail(validation.email, passwordInput);
      setPasswordInput('');
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      setAuthError(mapFirebaseAuthError(code));
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleCloudPublish = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      await onSyncAllToCloud();
      setSyncMessage('تم رفع ومزامنة المنيو بالكامل والروابط إلى السحابة بنجاح.');
    } catch (err) {
      setSyncMessage(
        err instanceof Error ? err.message : 'تعذر المزامنة مع السحابة.'
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newCatName.trim();
    if (cleanName.length < 1 || cleanName.length > 80) {
      setCatError('يرجى إدخال اسم القسم (حتى 80 حرف)');
      return;
    }
    setCatError(null);
    const nextOrder =
      categories.reduce((max, c) => Math.max(max, c.sortOrder), 0) + 1;

    await onSaveCategory({
      id: generateSafeId('cat'),
      nameAr: cleanName,
      subtitle: newCatSubtitle.trim().slice(0, 140),
      imageKey: newCatImage,
      sortOrder: nextOrder,
      isActive: true,
    });
    setNewCatName('');
    setNewCatSubtitle('');
  };

  if (!hasAccess) {
    return (
      <section className="max-w-lg mx-auto px-4 py-12 sm:py-20">
        <div className="bg-[#363639] border border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#D8A446]/15 text-[#D8A446] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl sm:text-2xl font-black text-white">
                لوحة مدير {settings.nameAr}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                سجّل الدخول بالبريد الإلكتروني وكلمة المرور مباشرة لتعديل الأصناف والأسعار وروابط السوشيال ميديا وحفظها سحابياً لجميع العملاء.
              </p>
            </div>
          </div>

          {user && !isAuthorizedAdmin && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs sm:text-sm text-amber-200 space-y-2">
              <p>
                الحساب الحالي ({user.email}) غير مسجل كمدير للمطعم في قاعدة البيانات.
              </p>
              <button
                type="button"
                onClick={onSignOut}
                className="text-xs font-bold underline hover:text-white cursor-pointer"
              >
                تسجيل الخروج وتبديل الحساب
              </button>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs leading-relaxed text-red-200"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleEmailAuthSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-bold text-zinc-300 mb-1.5"
              >
                البريد الإلكتروني
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="admin@mrfood.com"
                  className="w-full pr-10 pl-3.5 py-3 rounded-xl bg-[#262628] border border-white/10 text-sm text-white text-left placeholder:text-zinc-500 focus:outline-none focus:border-[#D8A446]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold text-zinc-300 mb-1.5"
              >
                كلمة المرور
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="current-password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pr-10 pl-11 py-3 rounded-xl bg-[#262628] border border-white/10 text-sm text-white text-left placeholder:text-zinc-500 focus:outline-none focus:border-[#D8A446]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmittingAuth}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#D8A446] hover:bg-[#C49033] disabled:opacity-60 text-[#1F1F20] text-sm font-extrabold transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>
                {isSubmittingAuth ? 'جاري التحقق...' : 'تسجيل الدخول للوحة المدير'}
              </span>
            </button>
          </form>

          <div className="pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onBackToMenu}
              className="w-full py-2.5 text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              العودة إلى المنيو الإلكتروني
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Top Admin Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            لوحة تحكم مدير {settings.nameAr}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            متصل بالسحابة ({user?.email}) · أي تعديل ينعكس فوراً لجميع العملاء
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCloudPublish}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#434347] hover:bg-[#545458] border border-white/10 text-xs font-bold text-[#D8A446] transition-colors whitespace-nowrap cursor-pointer"
          >
            <CloudUpload className="w-4 h-4" />
            <span>
              {isSyncing
                ? 'جاري الرفع...'
                : dataSource === 'cloud'
                  ? 'مزامنة شاملة للسحابة'
                  : 'نشر المنيو الأولي للسحابة'}
            </span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#363639] hover:bg-[#454549] border border-white/10 text-xs font-bold text-zinc-300 transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {syncMessage && (
        <div
          role="status"
          className="p-4 rounded-xl bg-[#D8A446]/10 border border-[#D8A446]/30 text-sm text-[#D8A446]"
        >
          {syncMessage}
        </div>
      )}

      {/* Admin Tabs */}
      <div
        role="tablist"
        aria-label="أقسام لوحة المدير"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'items'}
          onClick={() => setActiveTab('items')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'items'
              ? 'bg-[#D8A446] text-[#1F1F20]'
              : 'bg-[#363639] text-zinc-300 hover:text-white border border-white/[0.08]'
          }`}
        >
          <UtensilsCrossed className="w-4 h-4" />
          <span>الأصناف والأسعار ({items.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'offers'}
          onClick={() => setActiveTab('offers')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'offers'
              ? 'bg-[#D8A446] text-[#1F1F20]'
              : 'bg-[#363639] text-zinc-300 hover:text-white border border-white/[0.08]'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span>
            العروض والكومبو ({settings.showOffersAndDiscounts ? offers.length : 'مخفي'})
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'categories'}
          onClick={() => setActiveTab('categories')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'categories'
              ? 'bg-[#D8A446] text-[#1F1F20]'
              : 'bg-[#363639] text-zinc-300 hover:text-white border border-white/[0.08]'
          }`}
        >
          <FolderPlus className="w-4 h-4" />
          <span>الأقسام ({categories.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'qr'}
          onClick={() => setActiveTab('qr')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'qr'
              ? 'bg-[#D8A446] text-[#1F1F20]'
              : 'bg-[#363639] text-zinc-300 hover:text-white border border-white/[0.08]'
          }`}
        >
          <QrCode className="w-4 h-4" />
          <span>بوستر QR للطباعة</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'social'}
          onClick={() => setActiveTab('social')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'social'
              ? 'bg-[#D8A446] text-[#1F1F20]'
              : 'bg-[#363639] text-zinc-300 hover:text-white border border-white/[0.08]'
          }`}
        >
          <Share2 className="w-4 h-4" />
          <span>الواجهة والتوصيل والسوشيال</span>
        </button>
      </div>

      {/* Tab 1: Items & Prices Management */}
      {activeTab === 'items' && (
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-sm">
                <label htmlFor="admin-item-search" className="sr-only">
                  بحث في الأصناف
                </label>
                <Search className="w-4 h-4 text-zinc-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-item-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث عن صنف لتعديل سعره..."
                  className="w-full pr-10 pl-3 py-2.5 rounded-xl bg-[#363639] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#D8A446]"
                />
              </div>

              <label htmlFor="admin-cat-filter" className="sr-only">
                تصفية حسب القسم
              </label>
              <select
                id="admin-cat-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#363639] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
              >
                <option value="all">كل الأقسام ({items.length})</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D8A446] hover:bg-[#C49033] text-[#1F1F20] text-sm font-extrabold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة صنف جديد</span>
            </button>
          </div>

          <div className="bg-[#363639] border border-white/[0.08] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs text-zinc-400 bg-[#2B2B2D]">
                    <th className="py-3.5 px-4 font-bold">الصنف</th>
                    <th className="py-3.5 px-4 font-bold">القسم</th>
                    <th className="py-3.5 px-4 font-bold">الأسعار والأحجام</th>
                    <th className="py-3.5 px-4 font-bold">الحالة</th>
                    <th className="py-3.5 px-4 font-bold text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {filteredItems.map((item) => {
                    const cat = categoryMap.get(item.categoryId);
                    const isDeleting = confirmDeleteId === item.id;
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#262628] border border-white/[0.08] shrink-0 flex items-center justify-center">
                              {item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.nameAr}
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <UtensilsCrossed className="w-5 h-5 text-[#D8A446]/60" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-extrabold text-white">{item.nameAr}</div>
                              {item.description && (
                                <div className="text-xs text-zinc-400 mt-0.5 line-clamp-1 max-w-xs">
                                  {item.description}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-zinc-300 whitespace-nowrap">
                          {cat?.nameAr || item.categoryId}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums">
                          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-bold text-[#D8A446]">
                            {item.variants.map((v, i) => (
                              <span key={i} className="whitespace-nowrap">
                                {item.variants.length > 1 ? `${v.label}: ` : ''}
                                {v.price} ج.م
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                          <span
                            className={
                              item.isAvailable
                                ? 'text-emerald-400 font-bold'
                                : 'text-zinc-500 font-bold'
                            }
                          >
                            {item.isAvailable ? 'متوفر' : 'غير متوفر'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onSaveItem({
                                  ...item,
                                  isFeatured: !item.isFeatured,
                                })
                              }
                              aria-label={
                                item.isFeatured
                                  ? `إزالة ${item.nameAr} من الأكثر طلباً`
                                  : `تمييز ${item.nameAr} في الأكثر طلباً`
                              }
                              title="الأكثر طلباً"
                              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                item.isFeatured
                                  ? 'text-[#D8A446] bg-[#D8A446]/15'
                                  : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/5'
                              }`}
                            >
                              <Star className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onSaveItem({
                                  ...item,
                                  isAvailable: !item.isAvailable,
                                })
                              }
                              aria-label={
                                item.isAvailable
                                  ? `إخفاء ${item.nameAr}`
                                  : `إظهار ${item.nameAr}`
                              }
                              title={item.isAvailable ? 'متوفر' : 'مخفي'}
                              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                            >
                              {item.isAvailable ? (
                                <Eye className="w-4 h-4" />
                              ) : (
                                <EyeOff className="w-4 h-4" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setEditingItem(item);
                                setIsAddModalOpen(true);
                              }}
                              aria-label={`تعديل ${item.nameAr}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#47474B] hover:bg-[#D8A446] text-zinc-200 hover:text-[#1F1F20] text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>تعديل</span>
                            </button>

                            {isDeleting ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onDeleteItem(item.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                                >
                                  تأكيد
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1.5 rounded-lg bg-[#47474B] text-zinc-300 text-xs cursor-pointer"
                                >
                                  إلغاء
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                aria-label={`حذف ${item.nameAr}`}
                                className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-sm text-zinc-400">
                        لا توجد أصناف مطابقة للبحث الحالي.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Categories Management */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddCategory}
            className="lg:col-span-4 bg-[#363639] border border-white/[0.08] rounded-2xl p-6 space-y-4 h-fit"
          >
            <h3 className="text-lg font-extrabold text-white">إضافة قسم جديد</h3>
            {catError && (
              <p role="alert" className="text-xs text-red-300">
                {catError}
              </p>
            )}
            <div>
              <label htmlFor="new-cat-name" className="block text-xs font-bold text-zinc-300 mb-1.5">
                اسم القسم *
              </label>
              <input
                id="new-cat-name"
                type="text"
                maxLength={80}
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="مثال: المشروبات أو الحلويات"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
              />
            </div>
            <div>
              <label htmlFor="new-cat-sub" className="block text-xs font-bold text-zinc-300 mb-1.5">
                وصف مختصر للقسم (اختياري)
              </label>
              <input
                id="new-cat-sub"
                type="text"
                maxLength={140}
                value={newCatSubtitle}
                onChange={(e) => setNewCatSubtitle(e.target.value)}
                placeholder="مثال: تقدم ساخنة مع صوص خاص"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
              />
            </div>
            <div>
              <label htmlFor="new-cat-img" className="block text-xs font-bold text-zinc-300 mb-1.5">
                صورة القسم
              </label>
              <select
                id="new-cat-img"
                value={newCatImage}
                onChange={(e) => setNewCatImage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#262628] border border-white/10 text-sm text-white focus:outline-none focus:border-[#D8A446]"
              >
                <option value="shawarma">شاورما عربي</option>
                <option value="fatta">فتة</option>
                <option value="crepe">كريب</option>
                <option value="western">وجبات غربي</option>
                <option value="liver">كبدة وماريا</option>
                <option value="drinks">مشروبات باردة</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D8A446] hover:bg-[#C49033] text-[#1F1F20] text-sm font-extrabold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة القسم</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-[#363639] border border-white/[0.08] rounded-2xl divide-y divide-white/[0.06]">
            {categories.map((cat) => {
              const count = items.filter((i) => i.categoryId === cat.id).length;
              return (
                <div
                  key={cat.id}
                  className="p-4 sm:px-6 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-white">{cat.nameAr}</p>
                    <p className="text-xs text-zinc-400 mt-0.5 truncate">
                      {cat.subtitle || 'بدون وصف'} · {count} أصناف
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveCategory({ ...cat, isActive: !cat.isActive })
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        cat.isActive
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {cat.isActive ? 'ظاهر' : 'مخفي'}
                    </button>
                    {count === 0 && (
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat.id)}
                        aria-label={`حذف قسم ${cat.nameAr}`}
                        className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Daily Offers & Combos */}
      {activeTab === 'offers' && (
        <OffersManager
          offers={offers}
          showOffersAndDiscounts={Boolean(settings.showOffersAndDiscounts)}
          onToggleOffersVisibility={(enabled) =>
            onSaveSettings({ ...settings, showOffersAndDiscounts: enabled })
          }
          onSaveOffer={onSaveOffer}
          onDeleteOffer={onDeleteOffer}
        />
      )}

      {/* Tab 4: Printable QR Poster Studio */}
      {activeTab === 'qr' && <QrPosterStudio settings={settings} />}

      {/* Tab 5: Social Media, Delivery Zones & Restaurant Settings */}
      {activeTab === 'social' && (
        <SocialSettingsForm settings={settings} onSave={onSaveSettings} />
      )}

      {isAddModalOpen && (
        <ItemEditorModal
          item={editingItem}
          categories={categories}
          nextSortOrder={
            items.reduce((max, i) => Math.max(max, i.sortOrder), 0) + 1
          }
          onSave={onSaveItem}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingItem(null);
          }}
        />
      )}
    </section>
  );
};
