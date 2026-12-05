export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface ProductImage {
  id: string;
  url: string;
  alt?: string;
  isPrimary: boolean;
  sortOrder: number;
  mediaType?: 'image' | 'video';
}

export interface ProductVideo {
  id: string;
  url: string;
  title?: string;
  posterUrl?: string;
  sortOrder: number;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface ProductVariation {
  colors: string[];
  sizes: string[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  regularPrice: number;
  discountedPrice: number | null;
  categoryId: string;
  sku: string;
  stockQuantity: number;
  availability: 'in_stock' | 'low_stock' | 'out_of_stock' | 'preorder';
  status: 'active' | 'draft' | 'archived';
  specifications: ProductSpecification[];
  highlights: string[];
  tags: string[];
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  recommended: boolean;
  trending: boolean;
  saleBadge: string;
  variations: ProductVariation;
  images: ProductImage[];
  videos?: ProductVideo[];
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  sortOrder: number;
  enabled: boolean;
  accentColor: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  image: string;
  price: number;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  mobileNumber: string;
  whatsappNumber: string;
  deliveryAddress: string;
  city: string;
  notes: string;
  items: OrderItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  status: OrderStatus;
  source: 'whatsapp' | 'admin_manual';
  whatsappSentConfirmedByAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HomepageSectionConfig {
  id: string;
  type:
    | 'hero'
    | 'scroll_story'
    | 'categories'
    | 'featured'
    | 'best_sellers'
    | 'new_arrivals'
    | 'special_discounts'
    | 'trending'
    | 'recommended'
    | 'promo_banner'
    | 'why_choose_us'
    | 'reviews'
    | 'faq'
    | 'newsletter';
  title: string;
  subtitle: string;
  enabled: boolean;
  sortOrder: number;
  backgroundColor: string;
  layout: 'grid' | 'carousel' | 'split' | 'compact';
  imageUrl?: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export interface ReviewItem {
  id: string;
  customerName: string;
  city: string;
  rating: number;
  comment: string;
  productPurchased: string;
}

export interface WhyChooseItem {
  id: string;
  title: string;
  description: string;
  iconName: string;
}

export interface ThemeSettings {
  primaryColor: string;
  secondaryColor: string;
  accentOrange: string;
  accentPurple: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  buttonTextColor: string;
  displayFont: string;
  bodyFont: string;
  baseFontSize: number;
  borderRadius: number;
  headerStyle: 'clean-light' | 'royal-bar' | 'glass-float';
  footerStyle: 'deep-navy' | 'slate-minimal' | 'royal-accent';
  heroBackground: string;
}

export interface ContentSettings {
  topAnnouncementText: string;
  topAnnouncementEnabled: boolean;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImageUrl: string;
  heroVideoUrl?: string;
  promoBannerTitle: string;
  promoBannerSubtitle: string;
  promoBannerCta: string;
  promoBannerBadge: string;
  promoCountdownEnd: string;
  promoVideoUrl?: string;
  aboutTitle: string;
  aboutDescription: string;
  footerTagline: string;
  supportHeadline: string;
  newsletterTitle: string;
  newsletterSubtitle: string;
  whyChooseItems: WhyChooseItem[];
  reviews: ReviewItem[];
  faqs: FAQItem[];
}

export interface GeneralSettings {
  storeName: string;
  storeLogoUrl: string;
  faviconUrl: string;
  currencySymbol: string;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  storeDescription: string;
  shippingInfo: string;
  returnPolicy: string;
  privacyPolicy: string;
  termsAndConditions: string;
}

export interface ContactSettings {
  whatsappNumber: string;
  contactNumber: string;
  email: string;
  storeAddress: string;
  supportHours: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
}

export interface StoreSettings {
  general: GeneralSettings;
  contact: ContactSettings;
  theme: ThemeSettings;
  content: ContentSettings;
  sections: HomepageSectionConfig[];
}

export interface StoreDatabase {
  products: Product[];
  categories: Category[];
  orders: Order[];
  settings: StoreSettings;
  newsletterSubscribers: { email: string; subscribedAt: string }[];
  activityLog: { id: string; message: string; timestamp: string }[];
}

export interface CartItem {
  cartKey: string;
  productId: string;
  name: string;
  slug: string;
  image: string;
  price: number;
  regularPrice: number;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
  stockQuantity: number;
}

export interface AdminAuthStatus {
  configured: boolean;
  requiresSetup: boolean;
  envManaged: boolean;
  authenticated: boolean;
}
