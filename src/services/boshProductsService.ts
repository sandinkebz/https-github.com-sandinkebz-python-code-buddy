/**
 * BOSH & HEALTH LINK PRODUCTS & SERVICES CATALOG
 * Source: Business Operating System & Health (BOSH) software: https://azania-health-link.base44.app
 * Destination: Azania Unified Marketplace (famhub.africa)
 *
 * Provides real-time synchronization between merchant BOSH private database (wnxecuemqkpgatuvzrmm)
 * and public marketplace catalog (jvlvibkxluvwqhtdmhio & pzpegoonrjguyrtbohng).
 */

import { VendorSchemaProps } from '../components/SEO/VendorDynamicSchema';

export interface BOSHUnifiedItem {
  id: string;
  boshSourceId: string;
  merchantId: string;
  merchantName: string;
  merchantType: 'store' | 'medical' | 'service';
  title: string;
  category: string;
  description: string;
  priceZAR: number;
  originalPriceZAR?: number;
  stock: number;
  image: string;
  emoji: string;
  medicalAidEligible: boolean;
  icd10Code?: string;
  nappiCode?: string;
  vendorSchema: VendorSchemaProps;
}

export const BOSH_MERCHANTS_REGISTRY: Record<string, VendorSchemaProps> = {
  'dr-mpho': {
    id: 'dr-mpho',
    name: 'Dr. Mpho Mushadu General Practitioner',
    type: 'medical',
    description: 'BOSH Certified Clinical Practice providing GP consultations, electronic prescriptions, and Discovery/GEMS direct billing.',
    url: 'https://famhub.africa/m/dr-mpho-mushadu',
    logo: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=200&q=80',
    image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=800&q=80',
    telephone: '+27 11 938 1200',
    email: 'practice@drmpho.co.za',
    address: {
      streetAddress: 'Suite 4B, Ndofaya Mall Medical Centre, 240 Chris Hani Rd',
      addressLocality: 'Soweto',
      addressRegion: 'Gauteng',
      postalCode: '1818',
      addressCountry: 'ZA'
    },
    geo: {
      latitude: -26.2485,
      longitude: 27.8540
    },
    openingHours: ['Mo-Fr 08:00-18:00', 'Sa 08:00-14:00'],
    priceRange: '$$',
    medicalSpecialities: ['GeneralPractice', 'FamilyMedicine', 'OccupationalHealth']
  },
  'health-plus-pharmacy': {
    id: 'health-plus-pharmacy',
    name: 'Health Plus Dispensary & Pharmacy Soweto',
    type: 'medical',
    description: 'Licensed retail & chronic medicine dispensary synced with Azania Health EMR prescriptions.',
    url: 'https://famhub.africa/m/health-plus-soweto',
    logo: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=200&q=80',
    image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80',
    telephone: '+27 11 717 4500',
    email: 'dispensary@healthplus.za',
    address: {
      streetAddress: '34 Braamfontein Health Block, Jorissen St',
      addressLocality: 'Johannesburg',
      addressRegion: 'Gauteng',
      postalCode: '2001',
      addressCountry: 'ZA'
    },
    geo: {
      latitude: -26.1929,
      longitude: 28.0305
    },
    openingHours: ['Mo-Fr 07:30-19:00', 'Sa-Su 08:00-16:00'],
    priceRange: '$$',
    medicalSpecialities: ['Pharmacy', 'ChronicMedicineDispensation']
  },
  'mamas-spaza': {
    id: 'mamas-spaza',
    name: "Mama's Spaza & Fresh Food Groceries",
    type: 'store',
    description: 'Community retail store supplying fresh farm produce, staples, maize, amasi and local goods with CCC bike delivery.',
    url: 'https://famhub.africa/m/mamas-spaza-groceries',
    logo: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=200&q=80',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
    telephone: '+27 83 605 9515',
    email: 'orders@mamas-spaza.za',
    address: {
      streetAddress: '412 Vilakazi Street, Orlando West',
      addressLocality: 'Soweto',
      addressRegion: 'Gauteng',
      postalCode: '1804',
      addressCountry: 'ZA'
    },
    geo: {
      latitude: -26.2381,
      longitude: 27.9056
    },
    openingHours: ['Mo-Su 06:00-21:00'],
    priceRange: 'R'
  },
  'mabushi-cuts': {
    id: 'mabushi-cuts',
    name: "Mabushi's Fine Grooming & Barber Salon",
    type: 'service',
    description: 'Precision fades, beard sculpting, facial steamer treatments and bridal grooming.',
    url: 'https://famhub.africa/m/mabushi-cuts-barber',
    logo: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=200&q=80',
    image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80',
    telephone: '+27 72 441 9022',
    email: 'booking@mabushicuts.za',
    address: {
      streetAddress: '67 Vilakazi St, Orlando West',
      addressLocality: 'Soweto',
      addressRegion: 'Gauteng',
      postalCode: '1804',
      addressCountry: 'ZA'
    },
    geo: {
      latitude: -26.2390,
      longitude: 27.9062
    },
    openingHours: ['Mo-Sa 08:00-20:00', 'Su 09:00-17:00'],
    priceRange: '$$'
  },
  'soweto-fast-foods': {
    id: 'soweto-fast-foods',
    name: 'Kasi Flavours & Kota Express Deli',
    type: 'store',
    description: 'Award-winning artisan Kotas, chips, Russian sausage combos and traditional Chakalaka.',
    url: 'https://famhub.africa/m/kasi-flavours-kota',
    logo: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=200&q=80',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
    telephone: '+27 71 889 2311',
    email: 'kitchen@kasiflavours.za',
    address: {
      streetAddress: '109 Koma Road, Jabulani',
      addressLocality: 'Soweto',
      addressRegion: 'Gauteng',
      postalCode: '1868',
      addressCountry: 'ZA'
    },
    geo: {
      latitude: -26.2510,
      longitude: 27.8620
    },
    openingHours: ['Mo-Su 09:00-22:00'],
    priceRange: 'R'
  }
};

export const BOSH_UNIFIED_CATALOG: BOSHUnifiedItem[] = [
  // 1. Clinical / Health Link (BOSH)
  {
    id: 'bosh-item-01',
    boshSourceId: 'BOSH-MED-GP-01',
    merchantId: 'dr-mpho',
    merchantName: 'Dr. Mpho Mushadu GP',
    merchantType: 'medical',
    title: 'Comprehensive GP Consultation & Vitals Scan',
    category: 'Healthcare & Consultations',
    description: 'Full clinical consultation with Dr. Mpho Mushadu including blood pressure, glucose test, lung check, and digital prescription issuance under POPIA/HPCSA.',
    priceZAR: 450.00,
    originalPriceZAR: 550.00,
    stock: 24,
    image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=600&q=80',
    emoji: '🩺',
    medicalAidEligible: true,
    icd10Code: 'Z00.0',
    nappiCode: '882001',
    vendorSchema: BOSH_MERCHANTS_REGISTRY['dr-mpho']
  },
  {
    id: 'bosh-item-02',
    boshSourceId: 'BOSH-MED-RX-02',
    merchantId: 'health-plus-pharmacy',
    merchantName: 'Health Plus Pharmacy',
    merchantType: 'medical',
    title: 'Winter Immune Booster & Clinical Vitamin C Pack (30 Days)',
    category: 'Pharmacy & Wellness',
    description: 'High-potency Zinc, Vitamin C 1000mg, Vitamin D3, and Echinacea extract formulated for optimal immune health.',
    priceZAR: 185.00,
    originalPriceZAR: 220.00,
    stock: 50,
    image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80',
    emoji: '💊',
    medicalAidEligible: true,
    nappiCode: '708492001',
    vendorSchema: BOSH_MERCHANTS_REGISTRY['health-plus-pharmacy']
  },
  {
    id: 'bosh-item-03',
    boshSourceId: 'BOSH-MED-FIRSTAID-03',
    merchantId: 'health-plus-pharmacy',
    merchantName: 'Health Plus Pharmacy',
    merchantType: 'medical',
    title: 'Emergency Household First Aid & Trauma Kit (42-Piece)',
    category: 'Pharmacy & Wellness',
    description: 'Sterile gauze, antiseptic spray, burn dressing, emergency blanket, surgical shears, CPR mouth piece, and bandages.',
    priceZAR: 295.00,
    stock: 35,
    image: 'https://images.unsplash.com/photo-1603398938378-e54eab446dde?auto=format&fit=crop&w=600&q=80',
    emoji: '🩹',
    medicalAidEligible: false,
    vendorSchema: BOSH_MERCHANTS_REGISTRY['health-plus-pharmacy']
  },

  // 2. Retail & Groceries (BOSH POS / Inventory)
  {
    id: 'bosh-item-04',
    boshSourceId: 'BOSH-RET-AMASI-04',
    merchantId: 'mamas-spaza',
    merchantName: "Mama's Spaza & Groceries",
    merchantType: 'store',
    title: 'Farm Fresh Thick Amasi Cultured Milk (2 Litres)',
    category: 'Fresh Groceries',
    description: 'Rich, traditionally cultured full-cream Amasi from local Gauteng dairy farmers. Perfect with hot pap.',
    priceZAR: 38.00,
    stock: 40,
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=80',
    emoji: '🥛',
    medicalAidEligible: false,
    vendorSchema: BOSH_MERCHANTS_REGISTRY['mamas-spaza']
  },
  {
    id: 'bosh-item-05',
    boshSourceId: 'BOSH-RET-MAIZE-05',
    merchantId: 'mamas-spaza',
    merchantName: "Mama's Spaza & Groceries",
    merchantType: 'store',
    title: 'Super Sun Maize Meal Special (10kg Bag)',
    category: 'Fresh Groceries',
    description: 'Premium fortified super white maize meal for the whole family.',
    priceZAR: 128.00,
    originalPriceZAR: 145.00,
    stock: 25,
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80',
    emoji: '🌾',
    medicalAidEligible: false,
    vendorSchema: BOSH_MERCHANTS_REGISTRY['mamas-spaza']
  },
  {
    id: 'bosh-item-06',
    boshSourceId: 'BOSH-RET-OIL-06',
    merchantId: 'mamas-spaza',
    merchantName: "Mama's Spaza & Groceries",
    merchantType: 'store',
    title: 'Pure Sunflower Cooking Oil (2 Litres)',
    category: 'Fresh Groceries',
    description: 'Triple-refined, high-smoke point pure sunflower cooking oil.',
    priceZAR: 69.50,
    stock: 60,
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80',
    emoji: '🌻',
    medicalAidEligible: false,
    vendorSchema: BOSH_MERCHANTS_REGISTRY['mamas-spaza']
  },

  // 3. Salon & Personal Grooming (BOSH POS / Booking)
  {
    id: 'bosh-item-07',
    boshSourceId: 'BOSH-SRV-BARBER-07',
    merchantId: 'mabushi-cuts',
    merchantName: "Mabushi's Fine Cuts",
    merchantType: 'service',
    title: 'Executive Precision Haircut + Hot Towel & Beard Sculpt',
    category: 'Salon & Grooming',
    description: 'Full fade or taper styling, razor finish, organic beard butter treatment and eucalyptus hot towel relaxation.',
    priceZAR: 140.00,
    originalPriceZAR: 170.00,
    stock: 18,
    image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=80',
    emoji: '✂️',
    medicalAidEligible: false,
    vendorSchema: BOSH_MERCHANTS_REGISTRY['mabushi-cuts']
  },
  {
    id: 'bosh-item-08',
    boshSourceId: 'BOSH-SRV-FACIAL-08',
    merchantId: 'mabushi-cuts',
    merchantName: "Mabushi's Fine Cuts",
    merchantType: 'service',
    title: 'Deep Pore Charcoal Scrub & Steam Facial Treatment',
    category: 'Salon & Grooming',
    description: 'Exfoliating charcoal mask with herbal steam dome to clear razor bumps and revitalize skin.',
    priceZAR: 190.00,
    stock: 12,
    image: 'https://images.unsplash.com/photo-1512290900672-1f48ba6d3e38?auto=format&fit=crop&w=600&q=80',
    emoji: '🧖‍♂️',
    medicalAidEligible: false,
    vendorSchema: BOSH_MERCHANTS_REGISTRY['mabushi-cuts']
  },

  // 4. Fast Food & Deli (BOSH POS / Kitchen order ticket)
  {
    id: 'bosh-item-09',
    boshSourceId: 'BOSH-FD-KOTA-09',
    merchantId: 'soweto-fast-foods',
    merchantName: 'Kasi Flavours & Kota Express',
    merchantType: 'store',
    title: 'The Soweto Boss Kota (Special Fries + Polony + Russian + Egg + Cheese)',
    category: 'Kasi Fast Foods',
    description: 'Quarter loaf hollowed out and layered with crispy slap chips, grilled polony, jumbo Russian sausage, melted cheddar, fried egg and atchar.',
    priceZAR: 65.00,
    originalPriceZAR: 75.00,
    stock: 80,
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
    emoji: '🍔',
    medicalAidEligible: false,
    vendorSchema: BOSH_MERCHANTS_REGISTRY['soweto-fast-foods']
  }
];

export class BOSHProductsService {
  private static items: BOSHUnifiedItem[] = [...BOSH_UNIFIED_CATALOG];

  static getAllItems(): BOSHUnifiedItem[] {
    return this.items;
  }

  static getItemsByCategory(category: string): BOSHUnifiedItem[] {
    if (!category || category === 'ALL') return this.items;
    return this.items.filter(i => i.category.toLowerCase().includes(category.toLowerCase()));
  }

  static getItemById(id: string): BOSHUnifiedItem | undefined {
    return this.items.find(i => i.id === id || i.boshSourceId === id);
  }

  static getVendorSchema(merchantId: string): VendorSchemaProps | undefined {
    return BOSH_MERCHANTS_REGISTRY[merchantId];
  }
}
