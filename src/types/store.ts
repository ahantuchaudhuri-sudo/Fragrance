export type CollectionHandle =
  | 'for-him'
  | 'for-her'
  | 'mountain-meets-river'
  | 'high-ground'
  | 'the-golden-hour'
  | 'a-fresh-start'
  | 'spice-smoke'
  | 'sacred-romance';

export type ScentFamily =
  | 'Spiced Citrus'
  | 'Amber Floral'
  | 'Mineral Woody'
  | 'Coastal Floral'
  | 'Incense Vetiver'
  | 'Himalayan Cedar'
  | 'Smoked Oud';

export type Audience = 'For Him' | 'For Her' | 'Unisex';

export interface ProductVariant {
  id: string;
  size: '30 ml' | '50 ml' | '100 ml';
  sku: string;
  price: number;
  compareAtPrice?: number;
  inventoryQty: number;
}

export interface OlfactoryNotes {
  top: string[];
  heart: string[];
  base: string[];
}

export interface Product {
  id: string;
  handle: string;
  title: string;
  subtitle: string;
  vendor: string;
  creator: string;
  concentration: string;
  scentFamily: ScentFamily;
  audience: Audience;
  collections: CollectionHandle[];
  origin: string;
  longevity: string;
  sillage: string;
  season: string;
  description: string;
  story: string;
  notes: OlfactoryNotes;
  ingredients: string;
  imageUrl: string;
  imageAlt: string;
  featured: boolean;
  isNew: boolean;
  releaseOrder: number;
  edition?: 'classic' | 'black';
  variants: ProductVariant[];
}

export interface Collection {
  handle: CollectionHandle;
  title: string;
  subtitle: string;
  description: string;
  mood: string;
  accentTone: string;
  previewImage: string;
}

export interface CartItem {
  productId: string;
  handle: string;
  title: string;
  imageUrl: string;
  variantId: string;
  size: ProductVariant['size'];
  sku: string;
  price: number;
  quantity: number;
}

export type ThemeMode = 'light' | 'dark';

export interface ShippingDetails {
  fullName: string;
  email: string;
  phone: string;
  whatsappPhone?: string;
  whatsappUpdates?: boolean;
  address: string;
  apartment?: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
  paymentMethod: 'razorpay' | 'cod';
  paymentRef?: string;
  razorpayChannel?: 'UPI' | 'Card' | 'Netbanking' | 'Wallet' | 'EMI' | 'Pay Later';
}

export interface BillingAddress {
  fullName: string;
  address: string;
  apartment?: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
}

export interface Order {
  orderNumber: string;
  createdAt: string;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  discountCode?: string;
  discountAmount?: number;
  total: number;
  taxIncluded?: number;
  shipping: ShippingDetails;
  billingAddress?: BillingAddress;
  status: 'Accepted' | 'Confirmed' | 'Preparing Shipment';
  paymentStatus?: 'paid' | 'cod_pending' | 'pending';
  paymentMode?: 'live' | 'test' | 'sandbox' | 'cod';
  paymentVerified?: boolean;
  razorpayOrderId?: string;
  labName?: string;
  labStatus?: string;
  labBatchCode?: string;
  labAcceptedAt?: string;
}

export interface CustomerAccount {
  id: string;
  name: string;
  email: string;
  joinedAt: string;
}

export type PolicyType = 'privacy' | 'terms' | 'returns' | null;

export type RouteView =
  | { page: 'home' }
  | { page: 'products' }
  | { page: 'collections' }
  | { page: 'collection'; handle: CollectionHandle }
  | { page: 'product'; handle: string }
  | { page: 'search'; query?: string }
  | { page: 'account'; tab?: 'profile' | 'orders' | 'wishlist' | 'drops' }
  | { page: 'login' }
  | { page: 'register' }
  | { page: 'forgot-password' }
  | { page: 'checkout' }
  | { page: 'order-confirmation'; orderNumber: string };
