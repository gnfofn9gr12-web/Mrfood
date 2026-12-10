export interface MenuVariant {
  label: string;
  price: number;
  originalPrice?: number;
}

export interface MenuCategory {
  id: string;
  nameAr: string;
  subtitle: string;
  imageKey: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  nameAr: string;
  description: string;
  imageUrl: string;
  variants: MenuVariant[];
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
}

export interface DailyOffer {
  id: string;
  titleAr: string;
  description: string;
  imageUrl: string;
  originalPrice: number;
  offerPrice: number;
  badgeText: string;
  isActive: boolean;
  sortOrder: number;
}

export interface DeliveryZone {
  id: string;
  nameAr: string;
  fee: number;
  estimatedMinutes: number;
}

export interface DishCustomizationOption {
  id: string;
  label: string;
  priceDelta: number;
  group: 'spice' | 'exclude' | 'extra';
}

export interface RestaurantSettings {
  nameAr: string;
  nameEn: string;
  tagline: string;
  heroSubtitle: string;
  heroDescription: string;
  address: string;
  workingHours: string;
  phone: string;
  whatsapp: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  googleMapsUrl?: string;
  heroImageUrl?: string;
  openHour?: number;
  closeHour?: number;
  deliveryZones?: DeliveryZone[];
  showOffersAndDiscounts?: boolean;
}

export interface CartItem {
  key: string;
  itemId: string;
  nameAr: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  customizations?: string[];
}

export type AppView = 'menu' | 'admin';

export type FulfillmentType = 'delivery' | 'pickup';
