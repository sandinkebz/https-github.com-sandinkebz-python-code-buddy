import React, { useState } from 'react';
import { 
  Search, MapPin, Star, Sparkles, Phone, ShieldCheck, ShoppingBag, 
  Share2, Calendar, MessageSquare, Heart, Video, FileText, ChevronRight,
  Flame, CheckCircle2, UserPlus, Clock, ExternalLink, X, Send, Filter,
  ArrowLeft, ThumbsUp, Layers, RefreshCw, Zap, Award, CreditCard,
  Building2, Globe, Tag, ChevronLeft, Volume2, Plus, Minus, Lock, AlertCircle, Github
} from 'lucide-react';
import { Product, Order } from './types';
import { OrderReceiptVerificationModal } from './OrderReceiptVerificationModal';
import { GitHubBoshMergeModal } from './GitHubBoshMergeModal';

interface MarketplaceTabProps {
  products: Product[];
  setProducts?: React.Dispatch<React.SetStateAction<Product[]>>;
  orders?: Order[];
  setOrders?: React.Dispatch<React.SetStateAction<Order[]>>;
  isLightMode: boolean;
  onRewardSheleni?: (amount: number) => void;
  setActiveTab?: (tab: any) => void;
  isGuest?: boolean;
  onRequireAuth?: () => void;
  isAdFree?: boolean;
}

export interface MerchantPost {
  id: string;
  merchantId: string;
  merchantName: string;
  merchantHandle: string;
  merchantLogo: string;
  type: 'product' | 'service' | 'special' | 'event' | 'video' | 'pdf' | 'menu' | 'medical';
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  stock: number;
  emoji: string;
  category: string;
  image: string;
  videoUrl?: string;
  pdfUrl?: string;
  variations?: { name: string; image: string; colorHex?: string; stock: number }[];
  view360Image?: string;
  bookingSlots?: string[];
  couponCode?: string;
  likesCount: number;
  isLiked?: boolean;
  medicalAidEligible?: boolean;
  viewsCount?: number;
  sharesCount?: number;
}

export interface Merchant {
  id: string;
  name: string;
  handle: string;
  category: string;
  rating: number;
  reviewsCount: number;
  distance: string;
  address: string;
  phone: string;
  whatsapp: string;
  coverImage: string;
  logoImage: string;
  description: string;
  followersCount: number;
  isFollowing?: boolean;
  hours: string;
  isVerified: boolean;
  seoHandle: string;
  googleSync: boolean;
  posts: MerchantPost[];
}

export const MarketplaceTab: React.FC<MarketplaceTabProps> = ({
  products,
  setProducts,
  orders,
  setOrders,
  isLightMode,
  onRewardSheleni,
  setActiveTab,
  isGuest = false,
  onRequireAuth,
  isAdFree = false
}) => {
  // Navigation & View Mode
  const [activeMode, setActiveMode] = useState<'profiles' | 'tiktok' | 'tinder' | 'map' | 'iso' | 'camera' | 'monetization'>('profiles');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isGithubSyncOpen, setIsGithubSyncOpen] = useState<boolean>(false);

  // ISO Bulletin Board ("In Search Of" Community Feed) State
  const [isoRequests, setIsoRequests] = useState([
    {
      id: 'iso-1',
      buyerName: 'Sipho Ndlovu',
      location: 'Orlando West, Soweto',
      title: 'Looking for fresh Amasi (5L) & organic spinach',
      category: 'Fresh Food Spaza',
      budget: 'R150',
      postedTime: '12 mins ago',
      responsesCount: 3,
      contactFee: 'R2.50'
    },
    {
      id: 'iso-2',
      buyerName: 'Naledi Khumalo',
      location: 'Diepkloof, Soweto',
      title: 'Need 3 traditional Zulu Shweshwe dresses for wedding guest',
      category: 'Zulu Fashion',
      budget: 'R1,200',
      postedTime: '45 mins ago',
      responsesCount: 5,
      contactFee: 'R5.00'
    },
    {
      id: 'iso-3',
      buyerName: 'Thabo Maseko',
      location: 'Pimville, Soweto',
      title: 'Searching for VW Polo brake pads & emergency oil delivery',
      category: 'Auto Spares',
      budget: 'R450',
      postedTime: '2 hours ago',
      responsesCount: 2,
      contactFee: 'R3.50'
    }
  ]);
  const [newIsoTitle, setNewIsoTitle] = useState('');
  const [newIsoCategory, setNewIsoCategory] = useState('Fresh Food Spaza');
  const [newIsoBudget, setNewIsoBudget] = useState('R100');

  // Camera-First AI Product Listing State
  const [cameraImageUploaded, setCameraImageUploaded] = useState<string | null>(null);
  const [isAiGeneratingListing, setIsAiGeneratingListing] = useState(false);
  const [aiGeneratedListing, setAiGeneratedListing] = useState<{
    title: string;
    category: string;
    priceZar: number;
    variants: string[];
    bioUrl: string;
  } | null>(null);

  // Boost Feed Campaign State
  const [boostBudget, setBoostBudget] = useState('R50');

  // Selected Profile Deep-Dive View
  const [selectedMerchantProfile, setSelectedMerchantProfile] = useState<Merchant | null>(null);
  const [profilePostFilter, setProfilePostFilter] = useState<string>('ALL');

  // Quick Map Selected Merchant
  const [mapSelectedMerchant, setMapSelectedMerchant] = useState<Merchant | null>(null);

  // Cart & Checkout
  const [cart, setCart] = useState<{ post: MerchantPost; merchant: Merchant; quantity: number; selectedVariation?: string; selectedSlot?: string }[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'sheleni' | 'cash' | 'medical' | 'card'>('sheleni');
  const [activeReceiptOrder, setActiveReceiptOrder] = useState<Order | null>(null);
  const [receiptItemsList, setReceiptItemsList] = useState<Array<{ name: string; quantity: number; price: number; category?: string }>>([]);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // Booking Modal
  const [bookingTarget, setBookingTarget] = useState<{ merchant: Merchant; post: MerchantPost } | null>(null);
  const [bookingDate, setBookingDate] = useState('2026-07-22');
  const [bookingSlot, setBookingSlot] = useState<string>('10:00 AM');

  // Tinder Card Swiper Index
  const [tinderIndex, setTinderIndex] = useState(0);
  const [tinderVariationIndex, setTinderVariationIndex] = useState(0);

  // Store AI Assistant
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiMerchant, setAiMerchant] = useState<Merchant | null>(null);
  const [aiMessages, setAiMessages] = useState<{ id: string; sender: 'user' | 'ai'; text: string; time: string }[]>([
    { id: 'm1', sender: 'ai', text: "Sawubona! I am the FAM HUB Store AI. I can answer stock availability, book appointments, or check medical aid claims.", time: 'Just now' }
  ]);
  const [aiInputText, setAiInputText] = useState('');

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // --------------------------------------------------------------------------
  // MASTER MERCHANTS DATASET
  // --------------------------------------------------------------------------
  const initialMerchants: Merchant[] = [
    {
      id: 'm1',
      name: "Mama's Spaza & Fresh Groceries",
      handle: "@mamas-spaza",
      category: 'Fresh Food Spaza',
      rating: 4.9,
      reviewsCount: 142,
      distance: '0.4 km',
      address: '7821 Vilakazi St, Orlando West, Soweto',
      phone: '+27 72 390 1209',
      whatsapp: '+27723901209',
      coverImage: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
      logoImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
      description: 'Serving hot freshly baked bread, fresh dairy, amasi, maize meal, and organic vegetables. Connected to POS and CCC Express delivery.',
      followersCount: 1840,
      isFollowing: false,
      hours: '06:00 - 20:00 Daily',
      isVerified: true,
      seoHandle: 'famhub.online/@mamas-spaza',
      googleSync: true,
      posts: [
        {
          id: 'p1',
          merchantId: 'm1',
          merchantName: "Mama's Spaza",
          merchantHandle: "@mamas-spaza",
          merchantLogo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
          type: 'product',
          title: 'Amasi Culture Dairy Jug (5L)',
          description: 'Traditional thick cultured milk batch freshly arrived from dairy depot today.',
          price: 89.99,
          originalPrice: 99.99,
          stock: 15,
          emoji: '🥛',
          category: 'Dairy',
          image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=80',
          variations: [
            { name: '5L Family Jug', image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=80', colorHex: '#FFFFFF', stock: 10 },
            { name: '2L Everyday Bottle', image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=600&q=80', colorHex: '#F0F0F0', stock: 5 }
          ],
          likesCount: 320,
          viewsCount: 1420
        },
        {
          id: 'p2',
          merchantId: 'm1',
          merchantName: "Mama's Spaza",
          merchantHandle: "@mamas-spaza",
          merchantLogo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
          type: 'product',
          title: 'Super Maize Meal Grain (10kg)',
          description: 'Fortified white maize meal for family pap. High energy staple meal.',
          price: 129.99,
          stock: 12,
          emoji: '🌽',
          category: 'Groceries',
          image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80',
          likesCount: 210,
          viewsCount: 980
        },
        {
          id: 'p3',
          merchantId: 'm1',
          merchantName: "Mama's Spaza",
          merchantHandle: "@mamas-spaza",
          merchantLogo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
          type: 'special',
          title: 'Soweto Pap & Milk Family Combo',
          description: 'Get 10kg Maize Meal + 5L Amasi + 2L Cooking Oil at a discounted combo price!',
          price: 269.00,
          originalPrice: 299.97,
          stock: 8,
          emoji: '🔥',
          category: 'Promos',
          image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80',
          couponCode: 'SOWETO_FAMILY',
          likesCount: 512,
          viewsCount: 2310
        },
        {
          id: 'p4',
          merchantId: 'm1',
          merchantName: "Mama's Spaza",
          merchantHandle: "@mamas-spaza",
          merchantLogo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
          type: 'video',
          title: 'Watch: Fresh 5AM Morning Baking at Spaza Node',
          description: 'See how Mama prepares daily artisanal brown bread before opening!',
          price: 18.99,
          stock: 30,
          emoji: '🍞',
          category: 'Shorts',
          image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-baker-pulling-fresh-bread-out-of-the-oven-41221-large.mp4',
          likesCount: 890,
          viewsCount: 4500
        },
        {
          id: 'p5',
          merchantId: 'm1',
          merchantName: "Mama's Spaza",
          merchantHandle: "@mamas-spaza",
          merchantLogo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
          type: 'pdf',
          title: 'Spaza Wholesale Price List Q3 2026',
          description: 'Download interactive PDF menu & bulk order catalog for community buying clubs.',
          price: 0,
          stock: 999,
          emoji: '📄',
          category: 'Catalogue',
          image: 'https://images.unsplash.com/photo-1568667256549-094345857637?auto=format&fit=crop&w=600&q=80',
          pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
          likesCount: 145,
          viewsCount: 620
        },
        {
          id: 'p6',
          merchantId: 'm1',
          merchantName: "Mama's Spaza",
          merchantHandle: "@mamas-spaza",
          merchantLogo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
          type: 'service',
          title: 'Schedule Bulk Grocery Pickup or Delivery',
          description: 'Reserve a guaranteed pickup slot or dispatch via CCC Express motorbikes.',
          price: 25.00,
          stock: 50,
          emoji: '📅',
          category: 'Bookings',
          image: 'https://images.unsplash.com/photo-1580674684081-7617fbf3d745?auto=format&fit=crop&w=600&q=80',
          bookingSlots: ['08:00 AM', '11:00 AM', '02:00 PM', '05:00 PM'],
          likesCount: 95,
          viewsCount: 410
        }
      ]
    },
    {
      id: 'm2',
      name: 'Impilo Biotech GP Dispensary',
      handle: "@impilo-biotech",
      category: 'Medical & Pharmacy',
      rating: 4.9,
      reviewsCount: 310,
      distance: '1.2 km',
      address: 'Chris Hani Rd, Senaoane, Soweto',
      phone: '+27 82 455 9012',
      whatsapp: '+27824559012',
      coverImage: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80',
      logoImage: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=300&q=80',
      description: 'Authorized medical clinic & dispensary node with digital EMR, chronic medication delivery, and direct Medical Aid claim filing.',
      followersCount: 3420,
      isFollowing: true,
      hours: '08:00 - 18:00 Mon-Sat',
      isVerified: true,
      seoHandle: 'famhub.online/@impilo-biotech',
      googleSync: true,
      posts: [
        {
          id: 'p201',
          merchantId: 'm2',
          merchantName: "Impilo Biotech GP",
          merchantHandle: "@impilo-biotech",
          merchantLogo: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=300&q=80',
          type: 'service',
          title: 'Chronic Health Consultation & EMR Review',
          description: 'Consultation with registered Azania Health medical specialist. Includes zero-trust prescription sync.',
          price: 250.00,
          stock: 20,
          emoji: '🩺',
          category: 'Medical Booking',
          image: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=600&q=80',
          bookingSlots: ['09:00 AM', '10:30 AM', '02:00 PM', '04:00 PM'],
          medicalAidEligible: true,
          likesCount: 610,
          viewsCount: 2890
        },
        {
          id: 'p202',
          merchantId: 'm2',
          merchantName: "Impilo Biotech GP",
          merchantHandle: "@impilo-biotech",
          merchantLogo: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=300&q=80',
          type: 'medical',
          title: 'Immune Guard Flu & Vitamin C Pack',
          description: 'Clinical grade multivitamin and elderberry immune defense formula.',
          price: 145.00,
          stock: 25,
          emoji: '💊',
          category: 'Pharmacy',
          image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80',
          medicalAidEligible: true,
          likesCount: 420,
          viewsCount: 1800
        },
        {
          id: 'p203',
          merchantId: 'm2',
          merchantName: "Impilo Biotech GP",
          merchantHandle: "@impilo-biotech",
          merchantLogo: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=300&q=80',
          type: 'video',
          title: 'Doctor Tips: Preventing Winter Respiratory Flu',
          description: 'Dr. Molefe explains symptoms and when to claim prescription remedies.',
          price: 0,
          stock: 999,
          emoji: '📹',
          category: 'Shorts',
          image: 'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=600&q=80',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-doctor-explaining-a-diagnosis-to-a-patient-42173-large.mp4',
          likesCount: 1250,
          viewsCount: 6800
        }
      ]
    },
    {
      id: 'm3',
      name: "Mabushi's Fine Cuts & Salon",
      handle: "@mabushi-cuts",
      category: 'Hair & Beauty',
      rating: 4.8,
      reviewsCount: 95,
      distance: '1.5 km',
      address: 'Moletsane, Soweto',
      phone: '+27 73 912 4567',
      whatsapp: '+27739124567',
      coverImage: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=80',
      logoImage: 'https://images.unsplash.com/photo-1517832606589-7150a6d6be03?auto=format&fit=crop&w=300&q=80',
      description: 'Premium cosmetic fades, modern hair simulation trials, nail art, and traditional hot towel grooming.',
      followersCount: 2150,
      isFollowing: false,
      hours: '09:00 - 19:00 Daily',
      isVerified: true,
      seoHandle: 'famhub.online/@mabushi-cuts',
      googleSync: true,
      posts: [
        {
          id: 'p301',
          merchantId: 'm3',
          merchantName: "Mabushi's Fine Cuts",
          merchantHandle: "@mabushi-cuts",
          merchantLogo: 'https://images.unsplash.com/photo-1517832606589-7150a6d6be03?auto=format&fit=crop&w=300&q=80',
          type: 'service',
          title: 'Executive Fade & Hot Towel Shave',
          description: 'Precision beard sculpting, scalp massage, and hot aromatic towel finish.',
          price: 150.00,
          stock: 10,
          emoji: '💈',
          category: 'Barber Booking',
          image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=80',
          bookingSlots: ['10:00 AM', '11:30 AM', '01:00 PM', '03:30 PM', '05:00 PM'],
          likesCount: 840,
          viewsCount: 3200
        },
        {
          id: 'p302',
          merchantId: 'm3',
          merchantName: "Mabushi's Fine Cuts",
          merchantHandle: "@mabushi-cuts",
          merchantLogo: 'https://images.unsplash.com/photo-1517832606589-7150a6d6be03?auto=format&fit=crop&w=300&q=80',
          type: 'product',
          title: 'Argan Oil Scalp Nourishing Elixir',
          description: 'Organic cold-pressed argan and tea tree oil for beard and scalp hydration.',
          price: 120.00,
          stock: 8,
          emoji: '💆',
          category: 'Beauty Products',
          image: 'https://images.unsplash.com/photo-1608248597261-833244709139?auto=format&fit=crop&w=600&q=80',
          likesCount: 290,
          viewsCount: 1120
        }
      ]
    },
    {
      id: 'm4',
      name: 'Azania Zulu Fashion & Craft Hub',
      handle: "@azania-crafts",
      category: 'Zulu Fashion',
      rating: 5.0,
      reviewsCount: 210,
      distance: '2.1 km',
      address: 'Khumalo St, Orlando West, Soweto',
      phone: '+27 71 889 0012',
      whatsapp: '+27718890012',
      coverImage: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80',
      logoImage: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=300&q=80',
      description: 'Handcrafted traditional Zulu ceremonial attire, beaded neckpieces, modern street fashion, and tailored fitting.',
      followersCount: 5120,
      isFollowing: true,
      hours: '08:30 - 17:30 Mon-Sat',
      isVerified: true,
      seoHandle: 'famhub.online/@azania-crafts',
      googleSync: true,
      posts: [
        {
          id: 'p401',
          merchantId: 'm4',
          merchantName: "Azania Zulu Fashion",
          merchantHandle: "@azania-crafts",
          merchantLogo: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=300&q=80',
          type: 'product',
          title: 'Royal Zulu Beaded Ceremonial Attire',
          description: 'Hand-woven beadwork pattern with custom sizing for weddings and cultural milestones.',
          price: 1250.00,
          originalPrice: 1450.00,
          stock: 4,
          emoji: '👗',
          category: 'Apparel',
          image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=600&q=80',
          variations: [
            { name: 'Royal Sapphire Blue', image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=600&q=80', colorHex: '#1E40AF', stock: 2 },
            { name: 'Emerald Heritage Green', image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80', colorHex: '#047857', stock: 1 },
            { name: 'Sunburst Yellow Beadwork', image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=600&q=80', colorHex: '#D97706', stock: 1 }
          ],
          likesCount: 1420,
          viewsCount: 8900
        },
        {
          id: 'p402',
          merchantId: 'm4',
          merchantName: "Azania Zulu Fashion",
          merchantHandle: "@azania-crafts",
          merchantLogo: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=300&q=80',
          type: 'service',
          title: 'Personal Tailoring & Fitting Session',
          description: 'Meet our master artisan for custom measurements and bespoke fabric selection.',
          price: 200.00,
          stock: 6,
          emoji: '🧵',
          category: 'Fashion Fitting',
          image: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=600&q=80',
          bookingSlots: ['11:00 AM', '02:00 PM', '04:00 PM'],
          likesCount: 380,
          viewsCount: 1950
        }
      ]
    },
    {
      id: 'm5',
      name: 'Kwanele Auto Repairs & Spares',
      handle: "@kwanele-auto",
      category: 'Auto Spares',
      rating: 4.7,
      reviewsCount: 88,
      distance: '3.0 km',
      address: 'Eldorado Park Rd, Soweto',
      phone: '+27 82 990 1234',
      whatsapp: '+27829901234',
      coverImage: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=1200&q=80',
      logoImage: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=300&q=80',
      description: 'Computerized motor diagnostic node, genuine replacement brake pads, synthetic engine lubricants, and emergency roadside dispatch.',
      followersCount: 940,
      isFollowing: false,
      hours: '07:30 - 18:00 Mon-Sat',
      isVerified: true,
      seoHandle: 'famhub.online/@kwanele-auto',
      googleSync: true,
      posts: [
        {
          id: 'p501',
          merchantId: 'm5',
          merchantName: "Kwanele Auto Repairs",
          merchantHandle: "@kwanele-auto",
          merchantLogo: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=300&q=80',
          type: 'service',
          title: 'Full Computerised Engine Diagnostic',
          description: 'OBD-II scanner fault code clear and performance report.',
          price: 350.00,
          stock: 12,
          emoji: '🚗',
          category: 'Diagnostics',
          image: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=600&q=80',
          bookingSlots: ['08:00 AM', '10:00 AM', '01:00 PM', '03:00 PM'],
          likesCount: 230,
          viewsCount: 1400
        },
        {
          id: 'p502',
          merchantId: 'm5',
          merchantName: "Kwanele Auto Repairs",
          merchantHandle: "@kwanele-auto",
          merchantLogo: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=300&q=80',
          type: 'product',
          title: 'Castrol Edge Fully Synthetic Motor Oil (5L)',
          description: 'Advanced fluid strength engine protection for South African climates.',
          price: 399.00,
          stock: 20,
          emoji: '🛢️',
          category: 'Auto Parts',
          image: 'https://images.unsplash.com/photo-1615906655593-ad0386982a0f?auto=format&fit=crop&w=600&q=80',
          likesCount: 190,
          viewsCount: 880
        }
      ]
    },
    {
      id: 'm6',
      name: 'Ubuntu Soweto Heritage Tours & Stay',
      handle: "@ubuntu-tours",
      category: 'Tourism & Hospitality',
      rating: 4.9,
      reviewsCount: 430,
      distance: '0.6 km',
      address: 'Vilakazi Street, Soweto',
      phone: '+27 83 771 2345',
      whatsapp: '+27837712345',
      coverImage: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=1200&q=80',
      logoImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
      description: 'Guided bicycle tours of historical Soweto landmarks, traditional shisa nyama buffet tickets, and authentic township guesthouse booking.',
      followersCount: 6800,
      isFollowing: true,
      hours: '08:00 - 20:00 Mon-Sun',
      isVerified: true,
      seoHandle: 'famhub.online/@ubuntu-tours',
      googleSync: true,
      posts: [
        {
          id: 'p601',
          merchantId: 'm6',
          merchantName: "Ubuntu Soweto Tours",
          merchantHandle: "@ubuntu-tours",
          merchantLogo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
          type: 'event',
          title: 'Half-Day Vilakazi St Guided Bicycle Tour',
          description: 'Includes bicycle rental, safety helmet, local tour guide, and traditional chakalaka lunch.',
          price: 250.00,
          stock: 15,
          emoji: '🚲',
          category: 'Tour Booking',
          image: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=600&q=80',
          bookingSlots: ['09:00 AM', '01:00 PM'],
          likesCount: 1890,
          viewsCount: 10400
        },
        {
          id: 'p602',
          merchantId: 'm6',
          merchantName: "Ubuntu Soweto Tours",
          merchantHandle: "@ubuntu-tours",
          merchantLogo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
          type: 'special',
          title: 'Soweto Sunday Heritage Buffet Ticket',
          description: 'Unlimited access to pap, mogodu, chakalaka, braai meat, and live acoustic music.',
          price: 180.00,
          originalPrice: 220.00,
          stock: 30,
          emoji: '🍲',
          category: 'Dining Tickets',
          image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80',
          couponCode: 'UBUNTU_EAT',
          likesCount: 2400,
          viewsCount: 12500
        }
      ]
    }
  ];

  const [merchants, setMerchants] = useState<Merchant[]>(initialMerchants);

  // Flatten all posts across merchants
  const allPosts: MerchantPost[] = merchants.flatMap(m => m.posts);

  // Filtered merchants by search and category
  const filteredMerchants = merchants.filter(m => {
    const matchesCategory = selectedCategory === 'ALL' || m.category === selectedCategory;
    const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          m.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          m.handle.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Filtered posts for active profile modal
  const filteredProfilePosts = selectedMerchantProfile?.posts.filter(p => {
    if (profilePostFilter === 'ALL') return true;
    return p.type === profilePostFilter;
  }) || [];

  // Toggle follow/unite
  const handleToggleUnite = (merchantId: string) => {
    setMerchants(prev => prev.map(m => {
      if (m.id === merchantId) {
        const nextState = !m.isFollowing;
        showToast(nextState ? `United with ${m.name}! You will receive live promo updates.` : `Unfollowed ${m.name}`);
        return {
          ...m,
          isFollowing: nextState,
          followersCount: nextState ? m.followersCount + 1 : m.followersCount - 1
        };
      }
      return m;
    }));

    if (selectedMerchantProfile?.id === merchantId) {
      setSelectedMerchantProfile(prev => prev ? {
        ...prev,
        isFollowing: !prev.isFollowing,
        followersCount: !prev.isFollowing ? prev.followersCount + 1 : prev.followersCount - 1
      } : null);
    }
  };

  // Add item to Cart
  const handleAddToCart = (post: MerchantPost, merchant: Merchant, selectedVariation?: string, selectedSlot?: string) => {
    setCart(prev => {
      const existingIdx = prev.findIndex(item => item.post.id === post.id && item.selectedVariation === selectedVariation && item.selectedSlot === selectedSlot);
      if (existingIdx > -1) {
        const updated = [...prev];
        updated[existingIdx].quantity += 1;
        return updated;
      }
      return [...prev, { post, merchant, quantity: 1, selectedVariation, selectedSlot }];
    });
    showToast(`Added '${post.title}' to Cart!`);
    setIsCartOpen(true);
  };

  // Cart Subtotal calculation
  const cartSubtotal = cart.reduce((acc, item) => acc + (item.post.price * item.quantity), 0);
  const deliveryFee = cart.length > 0 ? 25 : 0;
  const cartTotal = cartSubtotal + deliveryFee;

  // Execute Order Placement
  const handleCheckout = () => {
    if (cart.length === 0) return;

    if (isGuest && onRequireAuth) {
      setIsCartOpen(false);
      onRequireAuth();
      return;
    }

    const newOrder: Order = {
      id: `FAM-${Math.floor(1000 + Math.random() * 9000)}`,
      customer: 'Soweto Citizen Shopper',
      items: cart.reduce((acc, i) => acc + i.quantity, 0),
      total: cartTotal,
      date: new Date().toISOString().split('T')[0],
      status: 'pending',
      type: `FAM HUB Social (${paymentMethod.toUpperCase()})`,
      store: cart[0].merchant.name
    };

    const itemized = cart.map(i => ({
      name: i.post.title,
      quantity: i.quantity,
      price: i.post.price,
      category: i.post.category
    }));

    if (setOrders) {
      setOrders(prev => [newOrder, ...prev]);
    }

    // Award Sheleni coins for social commerce transaction
    const earnedCoins = Math.floor(cartTotal * 0.05); // 5% cashback in Sheleni
    if (onRewardSheleni && earnedCoins > 0) {
      onRewardSheleni(earnedCoins);
    }

    setReceiptItemsList(itemized);
    setActiveReceiptOrder(newOrder);
    setIsReceiptModalOpen(true);

    setCart([]);
    setIsCartOpen(false);
    showToast(`🎉 Order ${newOrder.id} successfully placed! Earned +${earnedCoins} Sheleni coins.`);
  };

  // Handle AI Store Query
  const handleSendAiMessage = () => {
    if (!aiInputText.trim()) return;
    const userMsg = { id: `u-${Date.now()}`, sender: 'user' as const, text: aiInputText, time: 'Just now' };
    setAiMessages(prev => [...prev, userMsg]);
    const query = aiInputText.toLowerCase();
    setAiInputText('');

    setTimeout(() => {
      let replyText = "I have checked our real-time inventory node. ";
      if (query.includes('blue') || query.includes('color') || query.includes('size')) {
        replyText += "Yes! We have blue variations available in stock with instant dispatch from our Soweto hub.";
      } else if (query.includes('book') || query.includes('appointment') || query.includes('friday')) {
        replyText += "I can reserve your Friday slot immediately! Select 'Book Slot' on any of our service cards to lock it into your calendar.";
      } else if (query.includes('pay') || query.includes('sheleni') || query.includes('wallet')) {
        replyText += "Absolutely! You can checkout using your Sheleni Digital Wallet and earn 5% instant cashback rewards.";
      } else if (query.includes('flu') || query.includes('medication') || query.includes('doctor')) {
        replyText += "Our GP Dispensary node offers EMR-connected consultations and generic remedies eligible for direct Medical Aid claims.";
      } else if (query.includes('vegan') || query.includes('food') || query.includes('halal')) {
        replyText += "All fresh produce from Mama's Spaza is locally sourced, 100% organic, and freshly packed daily.";
      } else {
        replyText += `We offer real-time delivery via CCC Express and direct POS terminal sync across all verified node partners.`;
      }

      setAiMessages(prev => [...prev, {
        id: `a-${Date.now()}`,
        sender: 'ai',
        text: replyText,
        time: 'Just now'
      }]);
    }, 700);
  };

  return (
    <div className="space-y-6 text-left max-w-7xl mx-auto pb-12 relative">

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#7B2FF7] text-white px-4 py-3 rounded-2xl shadow-2xl border border-purple-400/30 flex items-center gap-2 animate-bounce">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span className="text-xs font-black">{toastMessage}</span>
        </div>
      )}

      {/* Top Banner Header */}
      <div className={`p-5 rounded-3xl border flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative overflow-hidden ${
        isLightMode ? 'bg-white border-slate-200 shadow-sm' : 'bg-zinc-950 border-zinc-900'
      }`}>
        {/* Glow ambient background */}
        <div className="absolute -top-12 -left-12 w-48 h-48 bg-[#7B2FF7]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-1 relative z-10">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-[#7B2FF7]/15 text-[#7B2FF7] border border-[#7B2FF7]/30 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#7B2FF7]" /> Master Social Commerce OS
            </span>
            <span className="px-2 py-0.5 rounded-full text-[8.5px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
              SEO / AEO Indexing Ready
            </span>
            <button
              onClick={() => setIsGithubSyncOpen(true)}
              className="px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold text-purple-300 bg-purple-950/60 hover:bg-purple-900/70 border border-purple-500/30 flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Sync Famub.online/marketplace with https://github.com/sandinkebz/python-code-buddy.git"
            >
              <Github className="w-3 h-3" /> Sync GitHub (sandinkebz/python-code-buddy)
            </button>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
            Forever Active Market Hub <span className="text-[#7B2FF7]">(FAM HUB)</span>
          </h2>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Linktree digital identities, TikTok video selling, Tinder product discovery, Google Search AEO indexing, and integrated POS/Inventory in one unified ecosystem.
          </p>
        </div>

        {/* View Mode Switchers */}
        <div className="flex items-center gap-1.5 p-1.5 bg-zinc-900 rounded-2xl border border-zinc-800 shrink-0 self-start lg:self-center overflow-x-auto max-w-full">
          <button
            onClick={() => setActiveMode('profiles')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
              activeMode === 'profiles' ? 'bg-[#7B2FF7] text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" /> Profiles
          </button>
          <button
            onClick={() => setActiveMode('tiktok')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
              activeMode === 'tiktok' ? 'bg-[#7B2FF7] text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Video className="w-3.5 h-3.5" /> Reels
          </button>
          <button
            onClick={() => setActiveMode('tinder')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
              activeMode === 'tinder' ? 'bg-[#7B2FF7] text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" /> Swipe
          </button>
          <button
            onClick={() => setActiveMode('iso')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
              activeMode === 'iso' ? 'bg-orange-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-orange-400" /> ISO Board
          </button>
          <button
            onClick={() => setActiveMode('camera')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
              activeMode === 'camera' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-300" /> Camera AI
          </button>
          <button
            onClick={() => setActiveMode('monetization')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
              activeMode === 'monetization' ? 'bg-amber-500 text-zinc-950 shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 text-amber-400" /> Monetize
          </button>
          <button
            onClick={() => setActiveMode('map')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
              activeMode === 'map' ? 'bg-[#7B2FF7] text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" /> GPS Radar
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className={`p-4 rounded-2xl border flex flex-col md:flex-row justify-between items-center gap-4 ${
        isLightMode ? 'bg-white border-slate-200' : 'bg-zinc-900/50 border-zinc-900'
      }`}>
        {/* Categories Pills */}
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
          {['ALL', 'Fresh Food Spaza', 'Medical & Pharmacy', 'Hair & Beauty', 'Zulu Fashion', 'Auto Spares', 'Tourism & Hospitality'].map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-xl text-[10.5px] font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat 
                  ? 'bg-white text-black font-extrabold shadow-sm' 
                  : 'bg-zinc-950 text-slate-400 hover:text-white border border-zinc-850'
              }`}
            >
              {cat === 'ALL' ? '🌐 All Categories' : cat}
            </button>
          ))}
        </div>

        {/* Search Input & Cart Trigger */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search spazas, handles, or posts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-xl py-1.5 pl-8 pr-3 text-xs text-white focus:outline-none focus:border-[#7B2FF7] w-full"
            />
          </div>

          <button
            onClick={() => setIsCartOpen(true)}
            className="px-3.5 py-1.5 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-white rounded-xl text-xs font-black flex items-center gap-2 relative cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#7B2FF7]" />
            <span className="hidden sm:inline font-mono">R {cartTotal.toFixed(2)}</span>
            {cart.length > 0 && (
              <span className="w-5 h-5 bg-[#7B2FF7] text-white rounded-full text-[10px] font-bold flex items-center justify-center animate-pulse">
                {cart.reduce((a, c) => a + c.quantity, 0)}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* MODE 1: DIGITAL BUSINESS PROFILES & LINKTREE POST FEEDS */}
      {/* ==================================================================== */}
      {activeMode === 'profiles' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMerchants.map(m => (
            <div
              key={m.id}
              className={`rounded-3xl border overflow-hidden flex flex-col justify-between transition-all hover:border-[#7B2FF7] group ${
                isLightMode ? 'bg-white border-slate-200 shadow-sm' : 'bg-zinc-950 border-zinc-900'
              }`}
            >
              {/* Cover & Avatar Header */}
              <div className="relative h-32 bg-zinc-900 overflow-hidden">
                <img src={m.coverImage} alt={m.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
                
                {/* Distance pill */}
                <span className="absolute top-3 right-3 bg-zinc-950/80 backdrop-blur-md text-white text-[9.5px] font-bold px-2.5 py-1 rounded-full border border-zinc-800 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-red-400" /> {m.distance}
                </span>

                {/* Avatar Logo */}
                <div className="absolute -bottom-4 left-5 w-14 h-14 rounded-2xl border-2 border-zinc-950 overflow-hidden bg-zinc-900 shadow-xl">
                  <img src={m.logoImage} alt={m.name} className="w-full h-full object-cover" />
                </div>
              </div>

              {/* Business Info */}
              <div className="p-5 pt-6 space-y-3 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start gap-1">
                    <div>
                      <h3 className="text-base font-extrabold text-white flex items-center gap-1.5">
                        {m.name} {m.isVerified && <CheckCircle2 className="w-4 h-4 text-amber-400 fill-amber-400/20" />}
                      </h3>
                      <p className="text-[11px] font-mono text-[#7B2FF7] font-semibold">{m.handle}</p>
                    </div>
                    <span className="text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20 flex items-center gap-1 shrink-0">
                      <Star className="w-3 h-3 fill-amber-400" /> {m.rating} ({m.reviewsCount})
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed mt-2 line-clamp-2">
                    {m.description}
                  </p>

                  <div className="mt-3 flex items-center gap-3 text-[10.5px] text-slate-500 font-mono">
                    <span>👥 {m.followersCount.toLocaleString()} United</span>
                    <span>•</span>
                    <span>🕒 {m.hours}</span>
                  </div>
                </div>

                {/* SEO & AEO Badge */}
                <div className="p-2.5 bg-zinc-900/60 rounded-xl border border-zinc-850 flex items-center justify-between text-[10px]">
                  <span className="font-mono text-slate-400 truncate max-w-[180px]">{m.seoHandle}</span>
                  <span className="text-emerald-400 font-bold uppercase text-[8.5px] bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">Google Indexed</span>
                </div>

                {/* Action Controls */}
                <div className="pt-2 border-t border-zinc-900/80 flex items-center gap-2">
                  <button
                    onClick={() => setSelectedMerchantProfile(m)}
                    className="flex-1 py-2 bg-[#7B2FF7] hover:bg-purple-600 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> View Digital Profile
                  </button>

                  <button
                    onClick={() => handleToggleUnite(m.id)}
                    className={`p-2 rounded-xl border transition-all cursor-pointer ${
                      m.isFollowing 
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                        : 'bg-zinc-900 border-zinc-800 text-slate-400 hover:text-white'
                    }`}
                    title={m.isFollowing ? 'United' : 'Unite (Follow)'}
                  >
                    <UserPlus className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => {
                      setAiMerchant(m);
                      setIsAiOpen(true);
                    }}
                    className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-purple-400 rounded-xl transition-all cursor-pointer"
                    title="Ask Store AI"
                  >
                    <Sparkles className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODE 2: TIKTOK STYLE VIDEO & COMMERCE REELS */}
      {/* ==================================================================== */}
      {activeMode === 'tiktok' && (
        <div className="max-w-md mx-auto space-y-8">
          <p className="text-center text-xs text-slate-400 font-mono">
            📱 TikTok Social Selling Feed — Vertical Content Consumption Engine
          </p>

          {allPosts.filter(p => p.type === 'video' || p.videoUrl || p.type === 'special').map(post => {
            const merchant = merchants.find(m => m.id === post.merchantId)!;
            return (
              <div 
                key={post.id}
                className="bg-zinc-950 border border-zinc-850 rounded-3xl overflow-hidden shadow-2xl relative select-none flex flex-col justify-between"
                style={{ minHeight: '520px' }}
              >
                {/* Media Background */}
                <div className="relative h-96 bg-zinc-900 overflow-hidden">
                  <img src={post.image} alt={post.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-zinc-950/40" />

                  {/* Play badge indicator */}
                  <div className="absolute top-4 left-4 bg-red-600 text-white text-[9px] font-black uppercase px-2.5 py-1 rounded-full flex items-center gap-1 animate-pulse">
                    <Video className="w-3 h-3" /> LIVE REEL
                  </div>

                  {/* Merchant tag top right */}
                  <div className="absolute top-4 right-4 bg-zinc-950/80 backdrop-blur-md px-3 py-1 rounded-full border border-zinc-800 text-xs font-bold text-white flex items-center gap-1.5">
                    <img src={merchant?.logoImage} className="w-4 h-4 rounded-full" alt="" />
                    <span>{merchant?.name}</span>
                  </div>

                  {/* Play Center icon */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full bg-[#7B2FF7]/80 backdrop-blur-md border border-white/20 flex items-center justify-center text-white text-2xl shadow-2xl cursor-pointer hover:scale-110 transition-transform">
                      ▶
                    </div>
                  </div>
                </div>

                {/* Bottom Overlay Content */}
                <div className="p-5 space-y-3 bg-zinc-950 text-left relative z-10 -mt-6 rounded-t-3xl border-t border-zinc-850">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-black text-[#7B2FF7] uppercase tracking-wider">{post.category}</span>
                      <h3 className="text-base font-extrabold text-white mt-0.5">{post.title}</h3>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">{post.description}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-amber-400 block font-mono">R {post.price.toFixed(2)}</span>
                      <span className="text-[9.5px] text-slate-500 font-mono">Stock: {post.stock} left</span>
                    </div>
                  </div>

                  {/* Reel Quick Social Action Bar */}
                  <div className="pt-2 border-t border-zinc-900 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
                      <button className="flex items-center gap-1 hover:text-red-400 cursor-pointer">
                        <Heart className="w-4 h-4 text-red-500 fill-red-500/20" /> {post.likesCount}
                      </button>
                      <button className="flex items-center gap-1 hover:text-amber-400 cursor-pointer">
                        <Star className="w-4 h-4 text-amber-400" /> 4.9
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setAiMerchant(merchant);
                          setIsAiOpen(true);
                        }}
                        className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-purple-400 border border-zinc-800 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Ask AI
                      </button>

                      <button
                        onClick={() => handleAddToCart(post, merchant)}
                        className="px-4 py-1.5 bg-[#7B2FF7] hover:bg-purple-600 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" /> Buy Now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODE 3: TINDER STYLE PRODUCT VARIATION SWIPER */}
      {/* ==================================================================== */}
      {activeMode === 'tinder' && (
        <div className="max-w-lg mx-auto space-y-6">
          <p className="text-center text-xs text-slate-400 font-mono">
            🔥 Tinder Discovery — Swipe Horizontal Variations & Vertical Next Products
          </p>

          {allPosts.length > 0 && (() => {
            const currentPost = allPosts[tinderIndex % allPosts.length];
            const currentMerchant = merchants.find(m => m.id === currentPost.merchantId)!;
            const variations = currentPost.variations || [
              { name: 'Standard Edition', image: currentPost.image, stock: currentPost.stock },
              { name: '360° Studio View', image: currentPost.image, stock: currentPost.stock }
            ];
            const activeVar = variations[tinderVariationIndex % variations.length];

            return (
              <div className="bg-zinc-950 border border-zinc-850 rounded-3xl overflow-hidden shadow-2xl relative select-none">
                {/* Image Stack View */}
                <div className="relative h-96 bg-zinc-900">
                  <img src={activeVar.image} alt={activeVar.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-black/30" />

                  {/* Variation Indicator Pills */}
                  <div className="absolute top-4 left-4 right-4 flex gap-1 z-10">
                    {variations.map((v, i) => (
                      <div 
                        key={i}
                        onClick={() => setTinderVariationIndex(i)}
                        className={`h-1.5 flex-1 rounded-full cursor-pointer transition-all ${
                          i === (tinderVariationIndex % variations.length) ? 'bg-[#7B2FF7]' : 'bg-white/30'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Swatch name tag */}
                  <div className="absolute bottom-4 left-4 bg-zinc-950/80 backdrop-blur-md px-3 py-1 rounded-xl border border-zinc-800 text-xs font-bold text-amber-300">
                    Variant: {activeVar.name} ({activeVar.stock} in stock)
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-6 space-y-4 text-left">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-mono text-[#7B2FF7] uppercase tracking-wider">{currentMerchant.name}</span>
                      <h3 className="text-lg font-black text-white mt-0.5">{currentPost.title}</h3>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">{currentPost.description}</p>
                    </div>
                    <span className="text-xl font-mono font-black text-amber-400">R {currentPost.price.toFixed(2)}</span>
                  </div>

                  {/* Horizontal Swatch Selector */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500 shrink-0">Select Variation:</span>
                    {variations.map((v, idx) => (
                      <button
                        key={idx}
                        onClick={() => setTinderVariationIndex(idx)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                          idx === (tinderVariationIndex % variations.length)
                            ? 'bg-[#7B2FF7] border-white text-white'
                            : 'bg-zinc-900 border-zinc-800 text-slate-400'
                        }`}
                      >
                        {v.name}
                      </button>
                    ))}
                  </div>

                  {/* Tinder Swiper Action Buttons */}
                  <div className="pt-3 border-t border-zinc-900 flex items-center justify-between gap-4">
                    <button
                      onClick={() => {
                        setTinderIndex(prev => prev + 1);
                        setTinderVariationIndex(0);
                        showToast('Skipped to next item');
                      }}
                      className="w-14 h-14 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-red-400 flex items-center justify-center text-xl cursor-pointer shadow-lg"
                      title="Skip / Next"
                    >
                      ✕
                    </button>

                    <button
                      onClick={() => {
                        handleAddToCart(currentPost, currentMerchant, activeVar.name);
                        setTinderIndex(prev => prev + 1);
                        setTinderVariationIndex(0);
                      }}
                      className="flex-1 py-3 bg-[#7B2FF7] hover:bg-purple-600 text-white rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-xl"
                    >
                      <ShoppingBag className="w-4 h-4" /> Add to Cart (R {currentPost.price.toFixed(2)})
                    </button>

                    <button
                      onClick={() => {
                        showToast(`Saved '${currentPost.title}' to Wishlist ❤️`);
                        setTinderIndex(prev => prev + 1);
                      }}
                      className="w-14 h-14 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-amber-400 flex items-center justify-center text-xl cursor-pointer shadow-lg"
                      title="Wishlist"
                    >
                      ❤️
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODE 5: ISO BULLETIN BOARD ("IN SEARCH OF" COMMUNITY FEED) */}
      {/* ==================================================================== */}
      {activeMode === 'iso' && (
        <div className="space-y-6 max-w-5xl mx-auto text-left">
          <div className="p-6 rounded-3xl bg-gradient-to-r from-orange-950/40 via-zinc-900 to-amber-950/40 border border-orange-500/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-1">
              <span className="text-[9.5px] font-black uppercase text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2.5 py-0.5 rounded-full inline-block">
                ISO Lead Marketplace
              </span>
              <h3 className="text-xl font-black text-white">"In Search Of" (ISO) Community Bulletin Board</h3>
              <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
                Local buyers post what they need. Merchants pay a small micro-fee (R2.50 - R10.00) to send direct WhatsApp/In-App offers and capture high-intent township sales.
              </p>
            </div>
          </div>

          {/* Create ISO Post Input */}
          <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-900 space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-orange-300">Post an "In Search Of" Buyer Request</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="What are you looking for? (e.g., '5L Amasi and fresh spinach')..."
                value={newIsoTitle}
                onChange={(e) => setNewIsoTitle(e.target.value)}
                className="sm:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Budget (e.g. R150)"
                  value={newIsoBudget}
                  onChange={(e) => setNewIsoBudget(e.target.value)}
                  className="w-28 bg-zinc-900 border border-zinc-800 rounded-2xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-orange-500 font-mono"
                />
                <button
                  onClick={() => {
                    if (!newIsoTitle.trim()) return;
                    setIsoRequests(prev => [{
                      id: `iso-${Date.now()}`,
                      buyerName: 'Citizen Shopper',
                      location: 'Soweto Central',
                      title: newIsoTitle,
                      category: newIsoCategory,
                      budget: newIsoBudget,
                      postedTime: 'Just now',
                      responsesCount: 0,
                      contactFee: 'R2.50'
                    }, ...prev]);
                    setNewIsoTitle('');
                    showToast('🎉 Your ISO request is live! Local vendors notified.');
                  }}
                  className="flex-1 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition-all cursor-pointer shadow-lg shrink-0"
                >
                  Post Request
                </button>
              </div>
            </div>
          </div>

          {/* ISO Feed Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {isoRequests.map(iso => (
              <div key={iso.id} className="p-5 rounded-3xl bg-zinc-950 border border-zinc-900 flex flex-col justify-between space-y-4 hover:border-orange-500/40 transition-all">
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-[9px] font-black uppercase tracking-wider text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded border border-orange-500/20">
                      {iso.category}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">{iso.postedTime}</span>
                  </div>

                  <h4 className="text-sm font-extrabold text-white leading-snug">{iso.title}</h4>

                  <div className="flex items-center gap-3 text-[10.5px] text-slate-400 font-mono pt-1">
                    <span>👤 {iso.buyerName}</span>
                    <span>•</span>
                    <span>📍 {iso.location}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-900 flex justify-between items-center">
                  <div>
                    <span className="text-[9px] text-slate-500 block uppercase font-bold">Buyer Budget</span>
                    <span className="text-base font-black text-amber-400 font-mono">{iso.budget}</span>
                  </div>

                  <button
                    onClick={() => showToast(`Lead unlocked! Pay-To-Send fee (${iso.contactFee}) debited. WhatsApp link opened.`)}
                    className="px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-zinc-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-lg flex items-center gap-1.5"
                  >
                    <span>Send Offer ({iso.contactFee})</span>
                    <span>→</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODE 6: CAMERA-FIRST AI PRODUCT LISTING */}
      {/* ==================================================================== */}
      {activeMode === 'camera' && (
        <div className="max-w-3xl mx-auto space-y-6 text-left">
          <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-950/40 via-zinc-900 to-teal-950/40 border border-emerald-500/30 space-y-2">
            <span className="text-[9.5px] font-black uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full inline-block">
              Gemini 2.0 Vision Engine
            </span>
            <h3 className="text-xl font-black text-white">Camera-First Instant Product Listing</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Capture or upload any item photo. Gemini AI automatically identifies the product, writes titles, sets ZAR pricing, creates shape/color variants, and generates your famhub.online/@businessname link.
            </p>
          </div>

          <div className="p-8 rounded-3xl bg-zinc-950 border border-zinc-900 text-center space-y-4">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-3xl">
              📸
            </div>

            <div className="space-y-1">
              <h4 className="text-sm font-extrabold text-white">Upload Product Photo or Snap Camera</h4>
              <p className="text-xs text-slate-400">Supports JPG, PNG, WEBP up to 10MB</p>
            </div>

            <div className="flex justify-center gap-3">
              <button
                onClick={() => {
                  setCameraImageUploaded('https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80');
                  showToast('Photo uploaded! Ready for Gemini AI Vision processing.');
                }}
                className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-slate-200 border border-zinc-700 rounded-2xl font-bold text-xs cursor-pointer"
              >
                Choose Sample Fresh Produce
              </button>
              <button
                onClick={() => {
                  setCameraImageUploaded('https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=600&q=80');
                  showToast('Photo uploaded! Ready for Gemini AI Vision processing.');
                }}
                className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-slate-200 border border-zinc-700 rounded-2xl font-bold text-xs cursor-pointer"
              >
                Choose Sample Shweshwe Fashion
              </button>
            </div>

            {cameraImageUploaded && (
              <div className="pt-4 border-t border-zinc-900 space-y-4 animate-fadeIn">
                <img src={cameraImageUploaded} alt="Preview" className="w-48 h-36 mx-auto rounded-2xl object-cover border-2 border-emerald-500/40 shadow-xl" />
                
                <button
                  onClick={() => {
                    setIsAiGeneratingListing(true);
                    setTimeout(() => {
                      setIsAiGeneratingListing(false);
                      setAiGeneratedListing({
                        title: 'Mama’s Soweto Organic Spinach & Fresh Produce Bundle',
                        category: 'Fresh Food Spaza',
                        priceZar: 45.00,
                        variants: ['Single Bunch (R15)', 'Family Bundle 3x (R45)', 'Bulk Box (R120)'],
                        bioUrl: 'famhub.online/@mamas-spaza'
                      });
                      showToast('✨ Gemini AI successfully generated product listing!');
                    }, 1200);
                  }}
                  className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-zinc-950 font-black text-xs uppercase tracking-wider rounded-2xl transition-all cursor-pointer shadow-xl flex items-center gap-2 mx-auto"
                >
                  <Sparkles className="w-4 h-4" />
                  {isAiGeneratingListing ? 'Analyzing with Gemini 2.0...' : 'Generate AI Listing with ZAR Pricing'}
                </button>
              </div>
            )}
          </div>

          {/* AI Generated Listing Preview Box */}
          {aiGeneratedListing && (
            <div className="p-6 rounded-3xl bg-zinc-950 border border-emerald-500/40 space-y-4 text-left shadow-2xl animate-slide-up">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-500/20">
                    AI Auto-Generated Listing
                  </span>
                  <h4 className="text-base font-black text-white mt-1">{aiGeneratedListing.title}</h4>
                </div>
                <span className="text-lg font-black text-amber-400 font-mono">R {aiGeneratedListing.priceZar.toFixed(2)}</span>
              </div>

              <div className="space-y-1.5 text-xs text-slate-300">
                <p><strong>Category:</strong> {aiGeneratedListing.category}</p>
                <p><strong>Bio Domain URL:</strong> <code className="text-emerald-400 font-mono">{aiGeneratedListing.bioUrl}</code></p>
                <div>
                  <strong>Variants:</strong>
                  <div className="flex gap-2 mt-1">
                    {aiGeneratedListing.variants.map((v, i) => (
                      <span key={i} className="text-[10px] font-mono bg-zinc-900 border border-zinc-800 px-2 py-1 rounded-lg text-slate-300">
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={() => showToast('🎉 Published to famhub.online/@mamas-spaza & synchronized with POS Inventory!')}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-black text-xs uppercase tracking-wider rounded-2xl transition-all cursor-pointer shadow-xl"
              >
                Publish to Social Shop & POS
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODE 7: FAM HUB MONETIZATION & PLATFORM REVENUE ENGINE */}
      {/* ==================================================================== */}
      {activeMode === 'monetization' && (
        <div className="space-y-6 max-w-5xl mx-auto text-left">
          <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-950/40 via-zinc-900 to-purple-950/40 border border-amber-500/30 space-y-2">
            <span className="text-[9.5px] font-black uppercase text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full inline-block">
              Platform Revenue Architecture
            </span>
            <h3 className="text-xl font-black text-white">FAM Hub Monetization & Income Engine</h3>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Transparent, high-margin revenue streams designed for fast African SME commerce scaling across digital transaction splits, feed boost campaigns, micro-lead responses, and SaaS subscriptions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Stream 1: Transaction Commission */}
            <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-900 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                  1. Transaction Commission
                </h4>
                <span className="text-xs font-black text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 font-mono">
                  1.0% - 2.5%
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Automated platform split fee on digital checkouts using iKhokha, Yoco, MTN MoMo, and Stitch Instant EFT gateways.
              </p>
            </div>

            {/* Stream 2: Pay-To-Be-Seen Feed Boost */}
            <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-900 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  2. Pay-To-Be-Seen (Feed Boost)
                </h4>
                <span className="text-xs font-black text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20 font-mono">
                  R20 - R100 / Campaign
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Algorithmic insertion into TikTok video reels and Tinder swiper top slots to boost spaza foot traffic.
              </p>
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={boostBudget}
                  onChange={(e) => setBoostBudget(e.target.value)}
                  className="w-24 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1 text-xs text-white font-mono"
                />
                <button
                  onClick={() => showToast(`🚀 Boost Campaign activated for ${boostBudget}! Your spaza items moved to top feed position.`)}
                  className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-black text-[10px] uppercase rounded-xl transition-all cursor-pointer"
                >
                  Boost Reel
                </button>
              </div>
            </div>

            {/* Stream 3: Pay-To-Send ISO Lead Messaging */}
            <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-900 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-orange-400" />
                  3. Pay-To-Send (ISO Direct Lead Fee)
                </h4>
                <span className="text-xs font-black text-orange-400 bg-orange-500/10 px-2.5 py-0.5 rounded-full border border-orange-500/20 font-mono">
                  R2.50 - R10.00 / Offer
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Micro-fee debited when merchants send direct customized offers to buyers posting on the "In Search Of" bulletin board.
              </p>
            </div>

            {/* Stream 4: Azania SaaS Subscriptions */}
            <div className="p-5 rounded-3xl bg-zinc-950 border border-zinc-900 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-purple-400" />
                  4. Azania SaaS Subscriptions
                </h4>
                <span className="text-xs font-black text-purple-400 bg-purple-500/10 px-2.5 py-0.5 rounded-full border border-purple-500/20 font-mono">
                  Free vs R199/mo
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Tiered subscription packages for micro-merchants and growing township enterprises.
              </p>
            </div>
          </div>

          {/* SaaS Tiers Comparison Box */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4">
              <div className="space-y-1">
                <span className="text-[9px] font-black uppercase text-slate-400 bg-zinc-900 px-2.5 py-0.5 rounded border border-zinc-800">
                  Starter Tier
                </span>
                <h4 className="text-lg font-black text-white">Free Plan (R0/mo)</h4>
                <p className="text-xs text-slate-400">Essential digital store tools for street vendors & micro-spazas</p>
              </div>

              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">✓ Up to 10 products listed</li>
                <li className="flex items-center gap-2">✓ Manual POS checkout & cash logging</li>
                <li className="flex items-center gap-2">✓ Custom <code className="text-purple-400 font-mono">famhub.online/@businessname</code> bio link</li>
                <li className="flex items-center gap-2">✓ Basic Sheleni Rewards participation</li>
              </ul>
            </div>

            <div className="p-6 rounded-3xl bg-gradient-to-b from-purple-950/40 to-zinc-950 border-2 border-[#7B2FF7] space-y-4 relative overflow-hidden shadow-2xl">
              <span className="absolute top-4 right-4 text-[9px] font-black uppercase text-amber-300 bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                MOST POPULAR
              </span>

              <div className="space-y-1">
                <span className="text-[9px] font-black uppercase text-purple-300 bg-purple-500/20 px-2.5 py-0.5 rounded border border-purple-500/30">
                  Growth Enterprise Tier
                </span>
                <h4 className="text-lg font-black text-white">Growth Plan (R199/mo)</h4>
                <p className="text-xs text-slate-400">Full AI automation, unlimited listings & Google Sheets integration</p>
              </div>

              <ul className="space-y-2 text-xs text-slate-200">
                <li className="flex items-center gap-2">✓ Unlimited products & video reels</li>
                <li className="flex items-center gap-2">✓ Gemini 2.0 AI Copywriting & Camera-First listing</li>
                <li className="flex items-center gap-2">✓ Real-Time Google Sheets API import/export</li>
                <li className="flex items-center gap-2">✓ Advanced CRM Analytics & iKhokha/Yoco/MoMo integrated POS</li>
              </ul>

              <button
                onClick={() => showToast('🎉 Upgraded to Azania Growth Plan (R199/mo)! Full Gemini AI & Google Sheets unlocked.')}
                className="w-full py-3 bg-[#7B2FF7] hover:bg-purple-600 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition-all cursor-pointer shadow-xl"
              >
                Upgrade to Growth Plan (R199/mo)
              </button>
            </div>
          </div>
        </div>
      )}
      {activeMode === 'map' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Merchant Cards Left */}
          <div className="lg:col-span-7 space-y-4 overflow-y-auto max-h-[calc(100vh-260px)] pr-1">
            {filteredMerchants.map(m => (
              <div
                key={m.id}
                onClick={() => setMapSelectedMerchant(m)}
                className={`p-4 rounded-2xl border flex flex-col sm:flex-row gap-4 transition-all hover:border-[#7B2FF7] cursor-pointer select-none ${
                  mapSelectedMerchant?.id === m.id 
                    ? 'border-[#7B2FF7] bg-zinc-900/80' 
                    : isLightMode ? 'bg-white border-slate-200' : 'bg-zinc-950 border-zinc-900'
                }`}
              >
                <img src={m.coverImage} alt={m.name} className="w-full sm:w-36 h-28 rounded-xl object-cover shrink-0 border border-zinc-900" />
                
                <div className="flex-1 flex flex-col justify-between space-y-1 text-left">
                  <div>
                    <div className="flex justify-between items-start gap-2 flex-wrap">
                      <span className="text-[10px] font-black uppercase text-[#7B2FF7] bg-[#7B2FF7]/10 px-2.5 py-0.5 rounded-full border border-[#7B2FF7]/15">
                        {m.category}
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" /> {m.rating} ({m.reviewsCount})
                      </span>
                    </div>
                    <h4 className="text-sm font-extrabold text-white mt-1.5">{m.name}</h4>
                    <p className="text-xs text-slate-400 leading-relaxed mt-1 line-clamp-2">{m.description}</p>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-zinc-900/60 text-[10px] text-slate-500">
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-red-500" /> {m.distance} away</span>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedMerchantProfile(m);
                      }}
                      className="text-[#7B2FF7] hover:underline font-bold"
                    >
                      View Profile →
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Radar Map Right */}
          <div className="lg:col-span-5 flex flex-col justify-stretch">
            <div className="bg-zinc-950 border border-zinc-900 rounded-3xl p-5 flex flex-col justify-between gap-4 h-full relative overflow-hidden select-none" style={{ minHeight: '400px' }}>
              <div className="flex justify-between items-center border-b border-zinc-900 pb-3 z-10">
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">Live Spaza Coordinates Radar</h4>
                  <p className="text-[10px] text-slate-500">Decentralized GPS network pins</p>
                </div>
                <span className="text-[8px] uppercase bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-black border border-emerald-500/20">
                  GPS Active
                </span>
              </div>

              {/* Grid Radar Map Canvas */}
              <div className="flex-1 rounded-2xl bg-[#0a0a0f] border border-zinc-900 relative overflow-hidden flex items-center justify-center">
                <div className="absolute inset-0 bg-[linear-gradient(rgba(123,47,247,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(123,47,247,0.03)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />
                <div className="absolute w-60 h-60 rounded-full border border-zinc-900 animate-pulse pointer-events-none" />
                
                {/* Pin markers */}
                {merchants.map((m, idx) => {
                  const positions = [
                    { top: '30%', left: '35%' },
                    { top: '50%', left: '65%' },
                    { top: '75%', left: '45%' },
                    { top: '25%', left: '70%' },
                    { top: '65%', left: '25%' },
                    { top: '40%', left: '20%' }
                  ];
                  const pos = positions[idx % positions.length];
                  const isSelected = mapSelectedMerchant?.id === m.id;

                  return (
                    <div
                      key={m.id}
                      onClick={() => setMapSelectedMerchant(m)}
                      style={{ top: pos.top, left: pos.left }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform hover:scale-125 z-10 group"
                    >
                      <div className={`p-1.5 rounded-xl border flex items-center justify-center text-sm shadow-xl transition-colors ${
                        isSelected ? 'bg-[#7B2FF7] border-white text-white' : 'bg-zinc-950 border-zinc-800 text-purple-400 group-hover:border-[#7B2FF7]'
                      }`}>
                        🏪
                      </div>
                      <span className="text-[8px] font-bold text-slate-300 bg-zinc-950 px-1.5 py-0.5 rounded mt-1 border border-zinc-900 font-mono">
                        {m.name.split(' ')[0]}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Map Selected Merchant Drawer */}
              {mapSelectedMerchant ? (
                <div className="p-3 bg-zinc-900 rounded-2xl border border-zinc-800 space-y-2 animate-slide-up">
                  <div className="flex justify-between items-start gap-1">
                    <div>
                      <h5 className="text-xs font-black text-white">{mapSelectedMerchant.name}</h5>
                      <p className="text-[9.5px] text-[#7B2FF7] font-semibold">{mapSelectedMerchant.category}</p>
                    </div>
                    <button onClick={() => setMapSelectedMerchant(null)} className="text-slate-500 hover:text-white text-xs">✕</button>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-normal">{mapSelectedMerchant.description}</p>
                  
                  <div className="flex justify-between items-center pt-2 border-t border-zinc-800 text-[9.5px]">
                    <span className="flex items-center gap-1 text-slate-400"><Phone className="w-3 h-3" /> {mapSelectedMerchant.phone}</span>
                    <button
                      onClick={() => setSelectedMerchantProfile(mapSelectedMerchant)}
                      className="px-3 py-1 bg-[#7B2FF7] text-white rounded-lg hover:bg-purple-600 font-black flex items-center gap-1 uppercase text-[8.5px] cursor-pointer"
                    >
                      View Digital Profile →
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-[10px] text-slate-500 py-1 font-semibold">
                  💡 Click any map pin to view instant store details and open full social commerce profile.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* FULL DIGITAL PROFILE MODAL (LINKTREE + SOCIAL MEDIA + BUSINESS OS) */}
      {/* ==================================================================== */}
      {selectedMerchantProfile && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl overflow-y-auto p-4 sm:p-6 flex justify-center items-start animate-fade-in">
          <div className="bg-zinc-950 border border-zinc-800 rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl space-y-6 my-8 text-left relative">
            
            {/* Close Modal Button */}
            <button
              onClick={() => setSelectedMerchantProfile(null)}
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-zinc-900/80 backdrop-blur-md border border-zinc-700 text-white flex items-center justify-center hover:bg-red-600 transition-colors cursor-pointer"
            >
              ✕
            </button>

            {/* Cover Banner & Logo */}
            <div className="relative h-48 bg-zinc-900 overflow-hidden">
              <img src={selectedMerchantProfile.coverImage} alt="" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/30 to-transparent" />
              
              <div className="absolute -bottom-6 left-8 w-24 h-24 rounded-3xl border-4 border-zinc-950 overflow-hidden bg-zinc-900 shadow-2xl">
                <img src={selectedMerchantProfile.logoImage} alt="" className="w-full h-full object-cover" />
              </div>
            </div>

            {/* Profile Meta Section */}
            <div className="px-8 pt-2 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-white flex items-center gap-2">
                    {selectedMerchantProfile.name}
                    {selectedMerchantProfile.isVerified && <CheckCircle2 className="w-5 h-5 text-amber-400 fill-amber-400/20" />}
                  </h2>
                  <p className="text-xs font-mono text-[#7B2FF7] font-bold">{selectedMerchantProfile.handle}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleUnite(selectedMerchantProfile.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                      selectedMerchantProfile.isFollowing
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-[#7B2FF7] hover:bg-purple-600 text-white'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {selectedMerchantProfile.isFollowing ? 'United ✓' : 'Unite (Follow)'}
                  </button>

                  <button
                    onClick={() => {
                      setAiMerchant(selectedMerchantProfile);
                      setIsAiOpen(true);
                    }}
                    className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-purple-400 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Ask Store AI
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                {selectedMerchantProfile.description}
              </p>

              {/* SEO / AEO Indexing Header */}
              <div className="p-3 bg-zinc-900/80 rounded-2xl border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-purple-400" /> {selectedMerchantProfile.seoHandle}
                </span>
                <span className="text-emerald-400 font-bold uppercase text-[9px] bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  Schema.org Verified • Google Search AEO Indexed
                </span>
              </div>

              {/* Linktree Replacement Action Buttons Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                <button
                  onClick={() => {
                    const firstService = selectedMerchantProfile.posts.find(p => p.type === 'service' || p.bookingSlots);
                    if (firstService) {
                      setBookingTarget({ merchant: selectedMerchantProfile, post: firstService });
                    } else {
                      showToast('Store bookings available via Chat or Phone');
                    }
                  }}
                  className="p-3 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded-2xl text-xs font-bold text-white flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-amber-400" /> Book Appointment
                </button>

                <button
                  onClick={() => {
                    showToast(`Opening WhatsApp chat with ${selectedMerchantProfile.whatsapp}...`);
                  }}
                  className="p-3 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded-2xl text-xs font-bold text-emerald-400 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-400" /> WhatsApp
                </button>

                <button
                  onClick={() => {
                    navigator.clipboard.writeText(selectedMerchantProfile.phone);
                    showToast(`Copied phone ${selectedMerchantProfile.phone}`);
                  }}
                  className="p-3 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded-2xl text-xs font-bold text-slate-300 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Phone className="w-4 h-4 text-purple-400" /> Call Direct
                </button>

                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`https://${selectedMerchantProfile.seoHandle}`);
                    showToast(`Copied store profile URL!`);
                  }}
                  className="p-3 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded-2xl text-xs font-bold text-slate-300 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-indigo-400" /> Share Profile
                </button>
              </div>

              {/* Post Content Type Tabs */}
              <div className="pt-4 border-t border-zinc-900">
                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                  {['ALL', 'product', 'service', 'special', 'video', 'pdf'].map(type => (
                    <button
                      key={type}
                      onClick={() => setProfilePostFilter(type)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                        profilePostFilter === type
                          ? 'bg-[#7B2FF7] text-white'
                          : 'bg-zinc-900 text-slate-400 hover:text-white border border-zinc-800'
                      }`}
                    >
                      {type === 'ALL' ? 'All Content Posts' : type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Posts Grid ("Links as Posts") */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-8">
                {filteredProfilePosts.map(post => (
                  <div
                    key={post.id}
                    className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-850 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="relative h-40 bg-zinc-950 rounded-xl overflow-hidden border border-zinc-800">
                        <img src={post.image} alt="" className="w-full h-full object-cover" />
                        <span className="absolute top-2 left-2 bg-zinc-950/80 backdrop-blur-md px-2 py-0.5 rounded-lg text-[9.5px] font-black uppercase text-[#7B2FF7] border border-zinc-800">
                          {post.type}
                        </span>

                        {post.medicalAidEligible && (
                          <span className="absolute top-2 right-2 bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase border border-emerald-500/30">
                            Medical Aid Claim
                          </span>
                        )}
                      </div>

                      <div className="flex justify-between items-start gap-2">
                        <h4 className="text-sm font-extrabold text-white">{post.title}</h4>
                        {post.price > 0 && (
                          <span className="text-sm font-mono font-black text-amber-400 shrink-0">
                            R {post.price.toFixed(2)}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {post.description}
                      </p>

                      {/* Stock or Slots Info */}
                      {post.bookingSlots ? (
                        <div className="p-2 bg-zinc-950 rounded-xl border border-zinc-850 text-[10px] space-y-1">
                          <span className="text-slate-400 font-mono block">Available Slots Today:</span>
                          <div className="flex gap-1 flex-wrap">
                            {post.bookingSlots.map(s => (
                              <span key={s} className="px-2 py-0.5 bg-zinc-900 rounded font-mono text-amber-300 font-bold border border-zinc-800">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-[10.5px] text-slate-500 font-mono flex items-center justify-between">
                          <span>Inventory Stock: <strong className={post.stock > 0 ? "text-emerald-400" : "text-red-400"}>{post.stock > 0 ? `${post.stock} units` : 'Out of Stock'}</strong></span>
                          <span>❤️ {post.likesCount}</span>
                        </div>
                      )}
                    </div>

                    {/* Post Actions */}
                    <div className="pt-2 border-t border-zinc-850/60 flex items-center gap-2">
                      {post.bookingSlots ? (
                        <button
                          onClick={() => setBookingTarget({ merchant: selectedMerchantProfile, post })}
                          className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-black rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Calendar className="w-3.5 h-3.5" /> Book Slot
                        </button>
                      ) : (
                        <button
                          onClick={() => handleAddToCart(post, selectedMerchantProfile)}
                          disabled={post.stock === 0}
                          className={`w-full py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer ${
                            post.stock > 0
                              ? 'bg-[#7B2FF7] hover:bg-purple-600 text-white'
                              : 'bg-zinc-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <ShoppingBag className="w-3.5 h-3.5" /> {post.stock > 0 ? 'Add to Cart' : 'Out of Stock / Restock'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* BOOKING MODAL */}
      {/* ==================================================================== */}
      {bookingTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-4 flex justify-center items-center">
          <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 w-full max-w-md space-y-5 text-left relative shadow-2xl">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-mono text-[#7B2FF7] uppercase tracking-wider">{bookingTarget.merchant.name}</span>
                <h3 className="text-base font-black text-white mt-0.5">{bookingTarget.post.title}</h3>
              </div>
              <button onClick={() => setBookingTarget(null)} className="text-slate-500 hover:text-white text-xs">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 font-mono block mb-1">Select Date:</label>
                <input
                  type="date"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="text-slate-400 font-mono block mb-1">Select Slot:</label>
                <div className="grid grid-cols-2 gap-2">
                  {(bookingTarget.post.bookingSlots || ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM']).map(slot => (
                    <button
                      key={slot}
                      onClick={() => setBookingSlot(slot)}
                      className={`p-2 rounded-xl font-mono text-center border cursor-pointer ${
                        bookingSlot === slot
                          ? 'bg-[#7B2FF7] border-white text-white font-bold'
                          : 'bg-zinc-900 border-zinc-800 text-slate-300'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-900 flex justify-between items-center">
              <span className="text-sm font-mono font-black text-amber-400">R {bookingTarget.post.price.toFixed(2)}</span>
              <button
                onClick={() => {
                  handleAddToCart(bookingTarget.post, bookingTarget.merchant, undefined, `${bookingDate} @ ${bookingSlot}`);
                  setBookingTarget(null);
                }}
                className="px-5 py-2.5 bg-[#7B2FF7] hover:bg-purple-600 text-white font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer"
              >
                Confirm & Lock Booking Slot →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* FAM HUB STORE AI ASSISTANT DRAWER */}
      {/* ==================================================================== */}
      {isAiOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl p-4 space-y-3 text-left animate-slide-up">
          <div className="flex justify-between items-center border-b border-zinc-900 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#7B2FF7]/20 border border-[#7B2FF7]/40 flex items-center justify-center text-purple-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-black text-white">FAM HUB AI Sales Assistant</h4>
                <p className="text-[9px] text-slate-500 font-mono">{aiMerchant?.name || 'All Soweto Merchants'}</p>
              </div>
            </div>
            <button onClick={() => setIsAiOpen(false)} className="text-slate-500 hover:text-white text-xs">✕</button>
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[9.5px]">
            {['Do you have blue?', 'Book me Friday', 'Pay with Sheleni', 'Flu medicine'].map(chip => (
              <button
                key={chip}
                onClick={() => setAiInputText(chip)}
                className="px-2 py-1 bg-zinc-900 hover:bg-zinc-800 text-purple-300 rounded-lg shrink-0 border border-zinc-800 cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Chat Messages */}
          <div className="h-56 overflow-y-auto space-y-2 p-2 bg-zinc-900/40 rounded-2xl border border-zinc-900 text-xs font-mono">
            {aiMessages.map(m => (
              <div
                key={m.id}
                className={`p-2.5 rounded-xl max-w-[85%] ${
                  m.sender === 'user'
                    ? 'ml-auto bg-[#7B2FF7] text-white'
                    : 'bg-zinc-900 text-slate-200 border border-zinc-800'
                }`}
              >
                <p className="leading-relaxed">{m.text}</p>
                <span className="text-[8px] opacity-60 block text-right mt-1">{m.time}</span>
              </div>
            ))}
          </div>

          {/* Chat Input */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Ask AI about stock, booking, or claims..."
              value={aiInputText}
              onChange={(e) => setAiInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendAiMessage()}
              className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7B2FF7]"
            />
            <button
              onClick={handleSendAiMessage}
              className="p-2 bg-[#7B2FF7] text-white rounded-xl hover:bg-purple-600 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* UNIVERSAL CART & CHECKOUT SLIDE-OVER DRAWER */}
      {/* ==================================================================== */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex justify-end">
          <div className="bg-zinc-950 border-l border-zinc-800 w-full max-w-md h-full p-6 flex flex-col justify-between text-left space-y-4 relative shadow-2xl animate-slide-left">
            
            <div className="space-y-4 flex-1 overflow-y-auto pr-1">
              <div className="flex justify-between items-center border-b border-zinc-900 pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#7B2FF7]" />
                  <h3 className="text-base font-black text-white">FAM HUB Social Cart</h3>
                </div>
                <button onClick={() => setIsCartOpen(false)} className="text-slate-500 hover:text-white text-xs">✕</button>
              </div>

              {cart.length === 0 ? (
                <div className="py-20 text-center space-y-2 text-slate-500">
                  <ShoppingBag className="w-12 h-12 mx-auto opacity-30 text-slate-400" />
                  <p className="text-xs font-mono">Your FAM HUB Cart is empty</p>
                  <p className="text-[10px] text-slate-600">Discover items or bookings from verified spaza profiles</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item, idx) => (
                    <div key={idx} className="p-3 bg-zinc-900 rounded-2xl border border-zinc-850 flex justify-between items-center gap-3">
                      <div className="flex items-center gap-3">
                        <img src={item.post.image} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0 border border-zinc-800" />
                        <div>
                          <h4 className="text-xs font-black text-white">{item.post.title}</h4>
                          <p className="text-[10px] text-slate-400 font-mono">{item.merchant.name}</p>
                          {item.selectedVariation && (
                            <span className="text-[9px] text-[#7B2FF7] font-mono block">Variant: {item.selectedVariation}</span>
                          )}
                          {item.selectedSlot && (
                            <span className="text-[9px] text-amber-400 font-mono block">Slot: {item.selectedSlot}</span>
                          )}
                        </div>
                      </div>

                      <div className="text-right space-y-1">
                        <span className="text-xs font-mono font-extrabold text-white block">R {(item.post.price * item.quantity).toFixed(2)}</span>
                        <div className="flex items-center gap-1.5 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
                          <button
                            onClick={() => {
                              setCart(prev => prev.map((c, i) => i === idx ? { ...c, quantity: Math.max(1, c.quantity - 1) } : c));
                            }}
                            className="w-4 h-4 text-slate-400 hover:text-white flex items-center justify-center text-xs"
                          >
                            -
                          </button>
                          <span className="text-[10px] font-mono text-white font-bold">{item.quantity}</span>
                          <button
                            onClick={() => {
                              setCart(prev => prev.map((c, i) => i === idx ? { ...c, quantity: c.quantity + 1 } : c));
                            }}
                            className="w-4 h-4 text-slate-400 hover:text-white flex items-center justify-center text-xs"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Checkout Payment Method & Action */}
            {cart.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-zinc-900 bg-zinc-950">
                <div>
                  <label className="text-[10px] uppercase font-mono font-bold text-slate-400 block mb-1.5">
                    Payment Gateway & Protocol:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setPaymentMethod('sheleni')}
                      className={`p-2.5 rounded-xl border text-xs font-bold text-left flex items-center gap-2 cursor-pointer ${
                        paymentMethod === 'sheleni'
                          ? 'bg-[#7B2FF7]/20 border-[#7B2FF7] text-white'
                          : 'bg-zinc-900 border-zinc-800 text-slate-400'
                      }`}
                    >
                      <Zap className="w-4 h-4 text-amber-400" /> Sheleni (5% Back)
                    </button>

                    <button
                      onClick={() => setPaymentMethod('cash')}
                      className={`p-2.5 rounded-xl border text-xs font-bold text-left flex items-center gap-2 cursor-pointer ${
                        paymentMethod === 'cash'
                          ? 'bg-emerald-500/20 border-emerald-500 text-white'
                          : 'bg-zinc-900 border-zinc-800 text-slate-400'
                      }`}
                    >
                      <CreditCard className="w-4 h-4 text-emerald-400" /> Cash on CCC Express
                    </button>
                  </div>
                </div>

                {/* Subtotal summary */}
                <div className="space-y-1 text-xs font-mono text-slate-400">
                  <div className="flex justify-between">
                    <span>Items Subtotal:</span>
                    <span>R {cartSubtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>CCC Dispatch Delivery:</span>
                    <span>R {deliveryFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-black text-white text-sm pt-2 border-t border-zinc-900">
                    <span>Total Settled:</span>
                    <span className="text-amber-400">R {cartTotal.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  onClick={handleCheckout}
                  className="w-full py-3.5 bg-[#7B2FF7] hover:bg-purple-600 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition-all shadow-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" /> Place Order & Sync to CommerceOS
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Order Receipt & Tax Invoice Verification Modal */}
      <OrderReceiptVerificationModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        order={activeReceiptOrder}
        isLightMode={isLightMode}
        itemsList={receiptItemsList}
        sheleniEarned={activeReceiptOrder ? Math.floor(activeReceiptOrder.total * 0.05) : 0}
      />

      {/* GitHub <-> Famub.online/marketplace Sync Modal */}
      <GitHubBoshMergeModal
        isOpen={isGithubSyncOpen}
        onClose={() => setIsGithubSyncOpen(false)}
        isLightMode={isLightMode}
        merchantsCount={merchants.length}
        productsCount={products.length}
      />

    </div>
  );
};
