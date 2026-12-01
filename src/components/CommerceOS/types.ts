export interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  stock: number;
  emoji: string;
  sku: string;
  cost: number;
  supplier: string;
  status: 'ok' | 'low' | 'critical';
  expiry: string;
  imageUrl?: string;
  qrCodeUrl?: string;
  barcode?: string;
  availabilityStatus?: 'Available' | 'Low Stock' | 'Out of Stock' | 'Subject to Merchant Confirmation';
  isArchived?: boolean;
  description?: string;
}

export interface Order {
  id: string;
  customer: string;
  items: number;
  total: number;
  date: string;
  status: 'completed' | 'pending' | 'cancelled';
  type: string;
  store: string;
  itemsList?: Array<{ name: string; quantity: number; price: number; category?: string }>;
  subtotal?: number;
  marketplaceFee?: number;
  deliveryFee?: number;
  receiptNumber?: string;
  merchantLogoUrl?: string;
  merchantName?: string;
  fulfilmentMethod?: 'Collection' | 'Merchant Delivery';
  verificationCode?: string;
}

export interface MerchantProfile {
  id: string;
  businessName: string;
  tagline?: string;
  category: string;
  address: string;
  phone: string;
  email: string;
  taxNumber?: string;
  ciproNumber?: string;
  logoUrl?: string;
  status: 'pending_approval' | 'active' | 'suspended';
  activeProductLimit: number;
  marketplaceFeeRate: number; // R2.50 per unit sold
  fulfilmentOptions: Array<'collection' | 'merchant_delivery' | 'nationwide'>;
  qrPaymentCode?: string;
  ownerId?: string;
  createdAt?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  spent: number;
  ordersCount: number;
  tier: 'Gold' | 'Silver' | 'Bronze';
  lastVisit: string;
}

export type RoleType = 
  | 'admin' 
  | 'merchant' 
  | 'manager' 
  | 'cashier' 
  | 'inventory' 
  | 'driver' 
  | 'customer'
  | 'public_visitor'
  | 'merchant_owner'
  | 'merchant_staff'
  | 'famhub_admin';

export type TabType = 
  | 'dashboard'
  | 'pos'
  | 'inventory'
  | 'orders'
  | 'crm'
  | 'marketplace'
  | 'tryon'
  | 'beauty'
  | 'appointments'
  | 'delivery'
  | 'rewards'
  | 'wallet'
  | 'profile'
  | 'analytics'
  | 'suppliers'
  | 'purchase_orders'
  | 'reports'
  | 'workspace_explorer'
  | 'sync_monitor'
  | 'security_audit'
  | 'ai_workflows'
  | 'famhub_master'
  | 'settings';

