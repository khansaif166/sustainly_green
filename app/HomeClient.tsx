"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  fetchActiveCategories,
  fetchApprovedProducts,
  fetchApprovedVendors,
} from "@/lib/supabasePublic";
import { blogHref, categoryHref, productHref, vendorHref } from "@/lib/slug";
import {
  AUTH_SESSION_CLEARED_EVENT,
  AUTH_SESSION_SAVED_EVENT,
  ensureCurrentProfile,
  getCurrentUser,
  getStoredSession,
  redirectForRole,
  signOutSupabase,
  type SupabaseProfile,
} from "@/lib/supabaseAuth";
import { getVendorBadgeMeta } from "@/lib/vendorBadges";
import Footer from "./components/layouts/Footer";
import CategorySelect from "./components/CategorySelect";
import VerifiedSuppliersMegaMenu from "./components/VerifiedSuppliersMegaMenu";
import {
  findNearestHub,
  formatDistanceKm,
  getHubByName,
  QUICK_SELECT_CITIES,
  readStoredUserLocation,
  saveStoredUserLocation,
  USER_LOCATION_CHANGED_EVENT,
  type UserLocation,
} from "@/lib/geo";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Box,
  Building2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Droplets,
  Leaf,
  Menu,
  Navigation,
  Recycle,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  Sun,
  Truck,
  UserRound,
  Zap,
  MapPin,
  AlertTriangle,
} from "lucide-react";

export type CategoryItem = {
  id: string;
  slug?: string;
  name: string;
  icon: string;
  imageUrl?: string;
};

export type ProductCard = {
  id: string;
  title: string;
  price: string;
  unit?: string;
  minimumOrder?: string;
  vendor: string;
  image?: string;
  ecoVerified?: boolean;
  categoryName?: string;
  vendorCity?: string;
  vendorState?: string;
  distanceKm?: number | null;
};

export type SupplierCard = {
  id: string;
  slug?: string;
  name: string;
  country: string;
  state?: string;
  subcategories?: string[];
  rating: string;
  mark: string;
  badge: string;
  isUnclaimed?: boolean;
  listingVerified?: boolean;
  listingBadgeType?: string;
  publicContact?: Record<string, unknown>;
  claim_status?: string;
  logoUrl?: string;
  description?: string;
};

const sellerCities = [
  { name: "Mumbai", search: "Mumbai" },
  { name: "Delhi–NCR", search: "Delhi" },
  { name: "Bengaluru", search: "Bengaluru" },
  { name: "Chennai", search: "Chennai" },
  { name: "Hyderabad", search: "Hyderabad" },
  { name: "Pune", search: "Pune" },
  { name: "Ahmedabad", search: "Ahmedabad" },
  { name: "Kolkata", search: "Kolkata" },
  { name: "Chandigarh", search: "Chandigarh" },
  { name: "Indore", search: "Indore" },
] as const;

type HomepageAdSlide = {
  id: string;
  title: string;
  subtitle?: string;
  ctaText?: string;
  imageUrl: string;
  linkUrl: string;
  slot?: "both" | "slot1" | "slot2" | "all";
};

const defaultHomepageAds: HomepageAdSlide[] = [
  {
    id: "advertise-with-sustainly",
    title: "Put your sustainable business in front of verified buyers",
    imageUrl: "/homepage-advertise-banner.svg",
    linkUrl: "/contact",
  },
];

const PRODUCT_AD_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Product ads carry the product's uuid; banner and house slides don't. */
function isProductAd(id: string) {
  return PRODUCT_AD_ID.test(id);
}

/**
 * Fire-and-forget ad tracking. sendBeacon survives the navigation a click
 * starts; keepalive fetch is the fallback. Failures are ignored on purpose.
 */
function trackAdEvent(productId: string, event: "impression" | "click") {
  const body = JSON.stringify({ productId, event });
  try {
    if (navigator.sendBeacon?.("/api/ads/track", new Blob([body], { type: "application/json" }))) return;
  } catch {
    // fall through to fetch
  }
  fetch("/api/ads/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

const sideAdSlides = [
  {
    title: "Advertise Here",
    text: "Reach 50k+ buyers every month",
    image: "/logo.png",
    imageAlt: "Sustainly Green",
    href: "/contact",
  },
  {
    title: "Promote Green Products",
    text: "Reach sustainability-focused buyers",
    image: "/favi.png",
    imageAlt: "Sustainly Green marketplace",
    href: "/contact",
  },
  {
    title: "Grow Your Reach",
    text: "Connect your responsible brand with new businesses",
    image: "/log.webp",
    imageAlt: "Sustainly Green business network",
    href: "/register?role=VENDOR",
  },
];

const sidebarCategories: CategoryItem[] = [
  { id: "renewable-energy", name: "Renewable Energy", icon: "sun" },
  { id: "energy-efficiency", name: "Energy Efficiency", icon: "zap" },
  { id: "water-wastewater", name: "Water & Wastewater", icon: "drop" },
  { id: "waste-management", name: "Waste Management", icon: "recycle" },
  { id: "green-building", name: "Green Building", icon: "building" },
  { id: "sustainable-materials", name: "Sustainable Materials", icon: "hex" },
  { id: "eco-packaging", name: "Eco Packaging", icon: "box" },
  { id: "electric-mobility", name: "Electric Mobility", icon: "truck" },
  { id: "agriculture-organic", name: "Agriculture & Organic", icon: "sprout" },
  { id: "environmental-monitoring", name: "Environmental Monitoring", icon: "chart" },
];

const quickActions = [
  {
    title: "List Products",
    text: "Showcase sustainable products to verified B2B buyers.",
    image: "/images/home/tab-listed.webp",
    action: "listProducts" as const,
    href: "/register?role=VENDOR",
  },
  {
    title: "Discover",
    text: "Explore eco-verified products & trusted green suppliers.",
    image: "/images/home/tab-discover.webp",
    href: "/browse",
  },
  {
    title: "Promote",
    text: "Boost visibility with featured placements & buyer leads.",
    image: "/images/home/tab-promote.webp",
    href: "/pricing",
  },
  {
    title: "Get Certified",
    text: "Build instant buyer trust with verified eco certifications.",
    image: "/images/home/tab-get-certified.webp",
    href: "/certification",
  },
];

const topTabs = [
  "Products",
  "Suppliers",
  "Certifications",
  "Services",
];

// Category pages, not /browse?q= searches: robots.txt blocks search URLs, so
// those links passed no SEO value. Each points at a category with listings.
const searchTags = [
  { label: "Solar Panels", category: "clean-energy" },
  { label: "Bamboo Products", category: "eco-products" },
  { label: "Cane & Rattan Furniture", category: "furniture-&-interiors" },
  { label: "Recycled Plastic Furniture", category: "eco-home-&-living" },
  { label: "Herbal Soaps & Shampoos", category: "personal-care" },
  { label: "Organic Spices & Seeds", category: "agri-solutions" },
  { label: "Paper Bags", category: "packaging" },
  { label: "Eco Resorts & Stays", category: "eco-tourism" },
  { label: "Bamboo Bottles & Mugs", category: "kitchen-&-dining" },
  { label: "Scrap & Recycling", category: "waste-&-recycling" },
];

const trustItems = [
  "Verified Suppliers",
  "Quality Assured Products",
  "Secure Transactions",
  "Timely Delivery",
  "Dedicated Support",
];

const certificationMarks = [
  "ISO 14001",
  "ISO 9001",
  "CE",
  "RoHS",
  "Global Recycled Standard",
];

const staticProducts: ProductCard[] = [
  {
    id: "mono-perc-solar-module",
    title: "Mono PERC Solar Module 550W",
    price: "₹23",
    unit: "Watt",
    vendor: "SunPeak Energy",
  },
  {
    id: "solar-led-street-light",
    title: "Solar LED Street Light 100W",
    price: "₹6,800",
    unit: "Piece",
    vendor: "BrightLite Solutions",
  },
  {
    id: "on-grid-solar-inverter",
    title: "On-Grid Solar Inverter 10kW",
    price: "₹56,000",
    unit: "Unit",
    vendor: "VoltEdge Power",
  },
  {
    id: "biogas-plant-25m3",
    title: "Biogas Plant 25m3",
    price: "₹3,50,000",
    unit: "Unit",
    vendor: "GreenGas Systems",
  },
];

const staticFeaturedProducts: ProductCard[] = [
  {
    id: "evaporative-air-cooler",
    title: "Evaporative Air Cooler 15000 CMH",
    price: "₹26,500",
    unit: "Unit",
    vendor: "CoolBreeze Tech",
  },
  {
    id: "recycled-paper-board",
    title: "Recycled Paper Board 1.5mm",
    price: "₹56",
    unit: "Sq.ft.",
    vendor: "EcoPulp Industries",
  },
  {
    id: "rainwater-harvesting-tank",
    title: "Rainwater Harvesting Tank 1000 Ltr",
    price: "₹7,900",
    unit: "Unit",
    vendor: "AquaSave Solutions",
  },
  {
    id: "ac-ev-charger",
    title: "AC EV Charger 7.4kW Type 2",
    price: "₹34,000",
    unit: "Unit",
    vendor: "ChargeGreen",
  },
  {
    id: "organic-waste-composter",
    title: "Organic Waste Composter 200kg/day",
    price: "₹1,06,000",
    unit: "Unit",
    vendor: "CompoTech",
  },
  {
    id: "stainless-water-purifier",
    title: "Stainless Steel Water Purifier 25 LPH",
    price: "₹17,500",
    unit: "Unit",
    vendor: "PureFlow Systems",
  },
];

const staticSuppliers: SupplierCard[] = [
  { id: "ecovolt", name: "EcoVolt Solutions", country: "India", state: "Tamil Nadu", rating: "4.8", mark: "EV", badge: "Claimed" },
  { id: "greenbuild", name: "GreenBuild Exim", country: "Germany", state: "Bavaria", rating: "4.7", mark: "GB", badge: "Claimed" },
  { id: "purewater", name: "PureWater Tech", country: "India", state: "Karnataka", rating: "4.9", mark: "PW", badge: "Claimed" },
  { id: "sustainpack", name: "SustainPack Ltd.", country: "United Kingdom", state: "England", rating: "4.6", mark: "SP", badge: "Claimed" },
];

function categoryIcon(category: { id: string; name: string }, index: number) {
  const key = `${category.id} ${category.name}`.toLowerCase();
  if (key.includes("renewable")) return "sun";
  if (key.includes("energy efficiency")) return "zap";
  if (key.includes("water")) return "drop";
  if (key.includes("waste")) return "recycle";
  if (key.includes("building") || key.includes("infrastructure")) return "building";
  if (key.includes("material")) return "hex";
  if (key.includes("packag")) return "box";
  if (key.includes("mobility") || key.includes("vehicle")) return "truck";
  if (key.includes("agri") || key.includes("organic")) return "sprout";
  if (key.includes("monitor") || key.includes("climate")) return "chart";
  return sidebarCategories[index % sidebarCategories.length]?.icon || "sun";
}

function iconForCategory(icon: string) {
  if (icon.startsWith("/")) {
    return <Image src={icon} alt="" width={34} height={34} className="category-sdg-icon" />;
  }

  const commonProps = { size: 16, strokeWidth: 1.75 };

  switch (icon) {
    case "sun":
      return <Sun {...commonProps} />;
    case "zap":
      return <Zap {...commonProps} />;
    case "drop":
      return <Droplets {...commonProps} />;
    case "recycle":
      return <Recycle {...commonProps} />;
    case "building":
      return <Building2 {...commonProps} />;
    case "hex":
      return <BadgeCheck {...commonProps} />;
    case "box":
      return <Box {...commonProps} />;
    case "truck":
      return <Truck {...commonProps} />;
    case "sprout":
      return <Sprout {...commonProps} />;
    case "chart":
      return <BarChart3 {...commonProps} />;
    default:
      return <Leaf {...commonProps} />;
  }
}


export type BlogCard = {
  id: string;
  slug?: string;
  title: string;
  excerpt: string;
  image?: string;
  createdAt?: string;
};

type HomeClientProps = {
  initialCategories: CategoryItem[];
  initialBestSellers: ProductCard[];
  initialFeaturedProducts: ProductCard[];
  initialNearYouProducts?: ProductCard[];
  initialRecommendedProducts?: ProductCard[];
  initialFeaturedSuppliers: SupplierCard[];
  initialLatestBlogs: BlogCard[];
};

export default function HomeClient({
  initialCategories,
  initialBestSellers,
  initialFeaturedProducts,
  initialNearYouProducts = [],
  initialRecommendedProducts = [],
  initialFeaturedSuppliers,
  initialLatestBlogs,
}: HomeClientProps) {
  const router = useRouter();
  const cityStripRef = useRef<HTMLDivElement>(null);
  const newProductsStripRef = useRef<HTMLDivElement>(null);
  const nearYouStripRef = useRef<HTMLDivElement>(null);
  const [searchText, setSearchText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const megaMenuTimer = useRef<number | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<SupabaseProfile | null>(null);
  const [categoryOptions] = useState<CategoryItem[]>(initialCategories);
  const previewCategories = categoryOptions.slice(0, 10);

  // Hyperlocal state for "Near You Products"
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [nearYouLoading, setNearYouLoading] = useState(false);
  const [nearYouProducts, setNearYouProducts] = useState<ProductCard[]>(
    initialNearYouProducts.length > 0 ? initialNearYouProducts : initialBestSellers,
  );
  const recommendedProducts =
    initialRecommendedProducts.length > 0
      ? initialRecommendedProducts
      : initialFeaturedProducts.slice(0, 8);

  function openMegaMenu() {
    if (megaMenuTimer.current) window.clearTimeout(megaMenuTimer.current);
    setMegaMenuOpen(true);
  }

  function scheduleCloseMegaMenu() {
    if (megaMenuTimer.current) window.clearTimeout(megaMenuTimer.current);
    megaMenuTimer.current = window.setTimeout(() => setMegaMenuOpen(false), 180);
  }

  function scrollHorizontalStrip(ref: React.RefObject<HTMLDivElement | null>, direction: -1 | 1) {
    const strip = ref.current;
    if (!strip) return;
    strip.scrollBy({
      left: direction * Math.max(320, strip.clientWidth * 0.78),
      behavior: "smooth",
    });
  }

  function scrollCities(direction: -1 | 1) {
    scrollHorizontalStrip(cityStripRef, direction);
  }

  const [bestSellers] = useState<ProductCard[]>(initialBestSellers);
  const [featuredProducts] = useState<ProductCard[]>(initialFeaturedProducts);
  const [featuredSuppliers] = useState<SupplierCard[]>(initialFeaturedSuppliers);
  const [homepageAds, setHomepageAds] = useState<HomepageAdSlide[]>(defaultHomepageAds);
  const [customSponsoredBanners, setCustomSponsoredBanners] = useState<HomepageAdSlide[]>([]);
  const [productAdSlides, setProductAdSlides] = useState<HomepageAdSlide[]>([]);
  const [heroSlide, setHeroSlide] = useState(0);
  const [heroVisible, setHeroVisible] = useState(true);
  const heroFadeTimer = useRef<number | null>(null);
  const [sideAdSlide, setSideAdSlide] = useState(0);
  const [sideAdVisible, setSideAdVisible] = useState(true);
  const sideAdFadeTimer = useRef<number | null>(null);

  // Slot-aware dynamic rotating sponsored ad carousels for ADV Space #1 and ADV Space #2
  const legacyHeroBanner = homepageAds.find((a) => a.id === "homepage-banner");
  const slot1Custom = customSponsoredBanners.filter(
    (b) => b.slot === "slot1" || b.slot === "both" || b.slot === "all",
  );
  const slot2Custom = customSponsoredBanners.filter(
    (b) => b.slot === "slot2" || b.slot === "both" || b.slot === "all",
  );
  const advSlot1Slides: HomepageAdSlide[] = [
    ...slot1Custom,
    ...(slot1Custom.length === 0 && legacyHeroBanner ? [legacyHeroBanner] : []),
    ...productAdSlides,
  ];
  const advSlot2Slides: HomepageAdSlide[] = [
    ...slot2Custom,
    ...productAdSlides,
  ];

  const [advSlot1Index, setAdvSlot1Index] = useState(0);
  const [advSlot1Paused, setAdvSlot1Paused] = useState(false);
  const [advSlot2Index, setAdvSlot2Index] = useState(0);
  const [advSlot2Paused, setAdvSlot2Paused] = useState(false);

  useEffect(() => {
    if (advSlot1Slides.length <= 1 || advSlot1Paused) return;
    const timer = window.setInterval(() => {
      setAdvSlot1Index((c) => (c + 1) % advSlot1Slides.length);
    }, 5_500);
    return () => window.clearInterval(timer);
  }, [advSlot1Slides.length, advSlot1Paused]);

  useEffect(() => {
    if (advSlot2Slides.length <= 1 || advSlot2Paused) return;
    const timer = window.setInterval(() => {
      setAdvSlot2Index((c) => (c + 1) % advSlot2Slides.length);
    }, 6_500);
    return () => window.clearInterval(timer);
  }, [advSlot2Slides.length, advSlot2Paused]);

  const activeAdv1 =
    advSlot1Slides.length > 0
      ? advSlot1Slides[advSlot1Index % advSlot1Slides.length]
      : null;
  const activeAdv2 =
    advSlot2Slides.length > 0
      ? advSlot2Slides[(advSlot2Index + (slot2Custom.length === 0 && advSlot2Slides.length > 1 ? 1 : 0)) % advSlot2Slides.length]
      : null;

  useEffect(() => {
    if (activeAdv1 && isProductAd(activeAdv1.id) && !countedAdImpressions.current.has(activeAdv1.id)) {
      if (document.visibilityState === "visible") {
        countedAdImpressions.current.add(activeAdv1.id);
        trackAdEvent(activeAdv1.id, "impression");
      }
    }
    if (activeAdv2 && isProductAd(activeAdv2.id) && !countedAdImpressions.current.has(activeAdv2.id)) {
      if (document.visibilityState === "visible") {
        countedAdImpressions.current.add(activeAdv2.id);
        trackAdEvent(activeAdv2.id, "impression");
      }
    }
  }, [activeAdv1, activeAdv2]);

  // Load saved hyperlocal location and fetch nearby products when location changes
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) setUserLocation(readStoredUserLocation());
    });
    function syncLocation() {
      setUserLocation(readStoredUserLocation());
    }
    window.addEventListener(USER_LOCATION_CHANGED_EVENT, syncLocation);
    return () => {
      active = false;
      window.removeEventListener(USER_LOCATION_CHANGED_EVENT, syncLocation);
    };
  }, []);

  useEffect(() => {
    if (!userLocation) return;
    let cancelled = false;
    setNearYouLoading(true);
    const params = new URLSearchParams({
      lat: String(userLocation.lat),
      lng: String(userLocation.lng),
      city: userLocation.city,
      state: userLocation.state,
      limit: "8",
    });
    fetch(`/api/hyperlocal/near-you?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : { products: [] }))
      .then((payload) => {
        if (!cancelled && Array.isArray(payload.products) && payload.products.length > 0) {
          setNearYouProducts(payload.products);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setNearYouLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userLocation]);

  function handleDetectLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setDetectingLoc(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const hub = findNearestHub(coords);
        const loc: UserLocation = {
          lat: coords.lat,
          lng: coords.lng,
          city: hub.name,
          state: hub.state,
          label: `${hub.name}, ${hub.state}`,
          source: "gps",
        };
        saveStoredUserLocation(loc);
        setUserLocation(loc);
        setDetectingLoc(false);
      },
      () => {
        setDetectingLoc(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 },
    );
  }

  function handleSelectCity(cityName: string) {
    if (!cityName) {
      saveStoredUserLocation(null);
      setUserLocation(null);
      return;
    }
    const loc = getHubByName(cityName);
    if (loc) {
      saveStoredUserLocation(loc);
      setUserLocation(loc);
    }
  }

  // Crossfades instead of hard-cutting straight to the new slide — swap the
  // content only once it's faded out, then fade the new one back in.
  function changeHeroSlide(next: number | ((current: number) => number)) {
    setHeroVisible(false);
    if (heroFadeTimer.current) window.clearTimeout(heroFadeTimer.current);
    heroFadeTimer.current = window.setTimeout(() => {
      setHeroSlide(next);
      setHeroVisible(true);
    }, 260);
  }

  function changeSideAdSlide(next: number | ((current: number) => number)) {
    setSideAdVisible(false);
    if (sideAdFadeTimer.current) window.clearTimeout(sideAdFadeTimer.current);
    sideAdFadeTimer.current = window.setTimeout(() => {
      setSideAdSlide(next);
      setSideAdVisible(true);
    }, 260);
  }

  useEffect(() => {
    return () => {
      if (heroFadeTimer.current) window.clearTimeout(heroFadeTimer.current);
      if (sideAdFadeTimer.current) window.clearTimeout(sideAdFadeTimer.current);
      if (megaMenuTimer.current) window.clearTimeout(megaMenuTimer.current);
    };
  }, []);

  useEffect(() => {
    async function loadAuth() {
      try {
        const user = await getCurrentUser();
        const accessToken = getStoredSession()?.accessToken;

        if (!user || !accessToken) {
          setProfile(null);
          return;
        }

        setProfile(await ensureCurrentProfile(accessToken));
      } finally {
        setAuthLoading(false);
      }
    }

    void loadAuth();

    function handleSessionSaved() {
      void loadAuth();
    }

    function handleSessionCleared() {
      setProfile(null);
      setAuthLoading(false);
    }

    window.addEventListener(AUTH_SESSION_SAVED_EVENT, handleSessionSaved);
    window.addEventListener(AUTH_SESSION_CLEARED_EVENT, handleSessionCleared);

    return () => {
      window.removeEventListener(AUTH_SESSION_SAVED_EVENT, handleSessionSaved);
      window.removeEventListener(AUTH_SESSION_CLEARED_EVENT, handleSessionCleared);
    };
  }, []);

  useEffect(() => {
    fetch("/api/homepage/ads")
      .then((response) =>
        response.ok
          ? response.json()
          : { slides: [], sponsoredBanners: [], productAds: [] },
      )
      .then((payload) => {
        setHomepageAds([
          ...defaultHomepageAds,
          ...(Array.isArray(payload.slides) ? payload.slides : []),
        ]);
        setCustomSponsoredBanners(
          Array.isArray(payload.sponsoredBanners) ? payload.sponsoredBanners : [],
        );
        setProductAdSlides(
          Array.isArray(payload.productAds) ? payload.productAds : [],
        );
      })
      .catch(() => {
        setHomepageAds(defaultHomepageAds);
        setCustomSponsoredBanners([]);
        setProductAdSlides([]);
      });
  }, []);

  // Count an impression the first time each product ad is actually on screen
  // during this page view (the carousel loops, so later rotations don't
  // re-count). The default "advertise with us" and banner slides aren't
  // product ads and are skipped.
  const countedAdImpressions = useRef(new Set<string>());
  useEffect(() => {
    const ad = heroSlide > 0 ? homepageAds[heroSlide - 1] : undefined;
    if (!ad || !isProductAd(ad.id) || countedAdImpressions.current.has(ad.id)) return;
    if (document.visibilityState !== "visible") return;
    countedAdImpressions.current.add(ad.id);
    trackAdEvent(ad.id, "impression");
  }, [heroSlide, homepageAds]);

  useEffect(() => {
    if (homepageAds.length === 0) {
      setHeroSlide(0);
      return;
    }
    const timer = window.setInterval(() => {
      changeHeroSlide((current) => (current + 1) % (homepageAds.length + 1));
    }, 5_000);
    return () => window.clearInterval(timer);
  }, [homepageAds.length]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      changeSideAdSlide((current) => (current + 1) % sideAdSlides.length);
    }, 4_500);
    return () => window.clearInterval(timer);
  }, []);

  function runSearch() {
    const params = new URLSearchParams();

    if (searchText.trim()) {
      params.set("q", searchText.trim());
    }

    if (selectedCategory) {
      params.set("category", selectedCategory);
    }

    router.push(`/browse${params.toString() ? `?${params.toString()}` : ""}`);
  }

  async function handleLogout() {
    await signOutSupabase();
    setProfile(null);
    router.refresh();
  }

  const dashboardLink = profile ? redirectForRole(profile) : "/login";
  function hrefForTopTab(tab: string) {
    if (tab === "Suppliers") return "/browse?type=vendor";
    if (tab === "Services") return "/browse?type=service";
    if (tab === "ESG") return "/esg";
    if (tab === "Certifications") {
      return "/certification";
    }
    return "/browse";
  }

  return (
    <main className="market-home app-page-surface">
      <div className="market-shell">
        <header className="market-header">
          <div className="utility-bar">
            <div className="utility-spacer" />
            <div className="utility-links">
              <Link href="/buyer/dashboard">Buyer</Link>
              <Link href="/vendor/dashboard">Supplier</Link>
              <Link href="/resources">Resources</Link>
              <Link href="/esg">ESG</Link>
            </div>
          </div>

          <div className="header-main">
            <Link href="/" className="brand-lockup" aria-label="SustainlyGreen home">
              <Image src="/log.webp" alt="SustainlyGreen" width={270} height={70} priority />
            </Link>

            <div className="mobile-menu-slot">
              {!authLoading && profile ? (
                <Link href={dashboardLink} className="mobile-auth-link mobile-auth-link-strong app-account-control">
                  Dashboard
                </Link>
              ) : (
                <Link href="/login" className="mobile-auth-link app-account-control">
                  <UserRound size={15} />
                  Sign In
                </Link>
              )}
              <button
                type="button"
                className="mobile-menu-toggle"
                onClick={() => setMobileMenuOpen((value) => !value)}
                aria-label="Toggle menu"
              >
                <Menu size={20} />
              </button>
            </div>

            <div className="search-bar">
              <Search size={18} />
              <input
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    runSearch();
                  }
                }}
                placeholder="Search eco-friendly products, suppliers, categories..."
              />
              <div className="search-category-control">
                <CategorySelect
                  value={selectedCategory}
                  onChange={setSelectedCategory}
                  options={categoryOptions.map((category) => ({ value: category.id, label: category.name }))}
                />
              </div>
              <button type="button" className="search-button" onClick={runSearch}>
                <Search size={18} />
              </button>
            </div>

            <div className="account-actions">
              {!authLoading && profile ? (
                <>
                  <span className="sign-in-link account-user app-account-label">
                    <UserRound size={18} />
                    Hi, {profile.name || "User"}
                  </span>
                  <Link href={dashboardLink} className="join-button app-account-control">
                    Dashboard
                  </Link>
                  <button type="button" className="sign-in-link app-account-control" onClick={handleLogout}>
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" className="sign-in-link app-account-control">
                    <UserRound size={18} />
                    Sign In
                  </Link>
                  <Link href="/register?role=BUYER" className="join-button app-account-control">
                    Join Free
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className={`menu-row ${mobileMenuOpen ? "menu-row-open" : ""}`}>
            <Link href="/categories" className="menu-categories-button">
              <Menu size={16} />
              Categories
            </Link>
            <nav className="menu-tabs" aria-label="Primary">
              {topTabs.map((tab) => {
                const isSuppliersTab = tab === "Suppliers";
                return (
                  <Link
                    key={tab}
                    href={hrefForTopTab(tab)}
                    className={`menu-tab${isSuppliersTab && megaMenuOpen ? " menu-tab-mega-active" : ""}`}
                    onMouseEnter={isSuppliersTab ? openMegaMenu : undefined}
                    onMouseLeave={isSuppliersTab ? scheduleCloseMegaMenu : undefined}
                    onFocus={isSuppliersTab ? openMegaMenu : undefined}
                  >
                    {tab}
                  </Link>
                );
              })}
            </nav>
            <div className="mobile-menu-auth">
              {!authLoading && profile ? (
                <>
                  <Link href={dashboardLink} className="mobile-menu-auth-primary app-account-control" onClick={() => setMobileMenuOpen(false)}>
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    className="mobile-menu-auth-secondary app-account-control"
                    onClick={() => {
                      void handleLogout();
                      setMobileMenuOpen(false);
                    }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" className="mobile-menu-auth-secondary app-account-control" onClick={() => setMobileMenuOpen(false)}>
                    Login
                  </Link>
                  <Link href="/register?role=BUYER" className="mobile-menu-auth-primary app-account-control" onClick={() => setMobileMenuOpen(false)}>
                    Sign up
                  </Link>
                  <Link href="/register?role=VENDOR" className="mobile-menu-auth-secondary app-account-control" onClick={() => setMobileMenuOpen(false)}>
                    List Business
                  </Link>
                </>
              )}
            </div>
          </div>

          <VerifiedSuppliersMegaMenu
            open={megaMenuOpen}
            onClose={() => setMegaMenuOpen(false)}
            onMouseEnter={openMegaMenu}
            onMouseLeave={scheduleCloseMegaMenu}
            verifiedCount={Math.max(featuredSuppliers.length, 250)}
            categoryCount={Math.max(categoryOptions.length, 15)}
          />
        </header>

        <section className="hero-composition">
          <aside className="sidebar-card">
            <div className="sidebar-list">
              {previewCategories.map((category) => (
                <Link key={category.id} href={categoryHref(category.id, category.slug)} className="sidebar-link">
                  <span className="sidebar-icon">{iconForCategory(category.icon)}</span>
                  <span className="sidebar-label">{category.name}</span>
                </Link>
              ))}
              <Link href="/categories" className="sidebar-link all-link">
                <span className="sidebar-icon">{iconForCategory("sun")}</span>
                <span className="sidebar-label">All Categories</span>
                <span className="sidebar-arrow">
                  <ArrowRight size={14} />
                </span>
              </Link>
            </div>

            <div className="sidebar-cta">
              <p className="sidebar-cta-label">New to SustainlyGreen?</p>
              <p>Join our network of sustainable businesses worldwide.</p>
              <Link href="/register?role=VENDOR" className="sidebar-cta-button app-account-control">
                Join Free
              </Link>
            </div>
          </aside>

          <div className="hero-stack">
            <div className={`hero-banner${heroSlide > 0 ? " hero-banner-ad" : ""}`}>
              {heroSlide > 0 && homepageAds[heroSlide - 1] ? (
                <div
                  className="hero-ad-slide"
                  style={{
                    opacity: heroVisible ? 1 : 0,
                  }}
                >
                  <img
                    src={homepageAds[heroSlide - 1].imageUrl}
                    alt={homepageAds[heroSlide - 1].title || "Featured banner"}
                    className="hero-ad-image"
                  />
                  <Link
                    href={homepageAds[heroSlide - 1].linkUrl}
                    onClick={() => {
                      const id = homepageAds[heroSlide - 1]?.id;
                      if (id && isProductAd(id)) trackAdEvent(id, "click");
                    }}
                    className="hero-ad-main-link"
                    aria-label={
                      homepageAds[heroSlide - 1].id === "homepage-banner"
                        ? "View featured banner"
                        : `View advertisement: ${homepageAds[heroSlide - 1].title}`
                    }
                  />
                  <span className="hero-ad-label">Sponsored</span>
                  {homepageAds[heroSlide - 1].title && (
                    <span className="hero-ad-title">{homepageAds[heroSlide - 1].title}</span>
                  )}
                </div>
              ) : (
                <>
              <div className="hero-copy" style={{ opacity: heroVisible ? 1 : 0 }}>
                <p className="hero-kicker">Powering a</p>
                <h1>Sustainable Future</h1>
                <p className="hero-text">
                  Discover verified eco-friendly products and connect with trusted green suppliers.
                </p>
                <div className="hero-buttons">
                  <Link href="/browse" className="primary-hero-button">
                    Explore Products
                  </Link>
                  <Link href="/browse?type=vendor" className="secondary-hero-button">
                    Find Suppliers
                  </Link>
                </div>
              </div>

              <div className="hero-visual" aria-hidden="true" style={{ opacity: heroVisible ? 1 : 0 }}>
                <Image
                  src="/homepage-hero-visual.svg"
                  alt=""
                  width={820}
                  height={430}
                  className="hero-main-illustration"
                />
              </div>
                </>
              )}
              {homepageAds.length > 0 && (
                <div className="hero-slide-controls" aria-label="Homepage banner slides">
                  {Array.from({ length: homepageAds.length + 1 }, (_, index) => (
                    <button
                      key={index}
                      type="button"
                      aria-label={`Show banner ${index + 1}`}
                      aria-current={heroSlide === index ? "true" : undefined}
                      className={heroSlide === index ? "active" : ""}
                      onClick={() => changeHeroSlide(index)}
                    />
                  ))}
                </div>
              )}
            </div>

          </div>

          <aside className="ad-card">
            <div className="ad-card-fade" style={{ opacity: sideAdVisible ? 1 : 0 }}>
              <h3>{sideAdSlides[sideAdSlide].title}</h3>
              <p>{sideAdSlides[sideAdSlide].text}</p>
              <Image
                src={sideAdSlides[sideAdSlide].image}
                alt={sideAdSlides[sideAdSlide].imageAlt}
                width={116}
                height={116}
                className="ad-visual"
              />
              <Link href={sideAdSlides[sideAdSlide].href} className="ad-button">
                Learn More
              </Link>
            </div>
            <div className="ad-dots" aria-label="Advertising slides">
              {sideAdSlides.map((slide, index) => (
                <button
                  key={slide.title}
                  type="button"
                  aria-label={`Show advertisement ${index + 1}`}
                  aria-current={sideAdSlide === index ? "true" : undefined}
                  className={`ad-dot${sideAdSlide === index ? " ad-dot-active" : ""}`}
                  onClick={() => changeSideAdSlide(index)}
                />
              ))}
            </div>
          </aside>

          <div className="quick-action-grid">
            {quickActions.map((item, index) => {
              const targetHref =
                item.action === "listProducts" && profile?.role === "VENDOR"
                  ? "/vendor/products/new"
                  : item.href || "/browse";

              return (
                <Link
                  key={item.title}
                  href={targetHref}
                  className={`quick-action-card quick-action-visual quick-action-tone-${index + 1}`}
                >
                  <div className="qa-media">
                    <img src={item.image} alt={item.title} loading="lazy" />
                  </div>
                  <div className="qa-body">
                    <div className="quick-action-copy">
                      <h3>{item.title}</h3>
                      <p>{item.text}</p>
                    </div>
                    <span className="qa-arrow" aria-hidden="true">
                      <ArrowRight size={15} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="section-block shop-category-section">
          <div className="section-head">
            <h2>Shop by Category</h2>
            <Link href="/categories">View all categories</Link>
          </div>
          <div className="category-strip">
            {previewCategories.map((category) => (
              <Link
                key={category.id}
                href={categoryHref(category.id, category.slug)}
                className={`category-pill-card${category.imageUrl ? " has-cat-image" : ""}`}
              >
                {category.imageUrl ? (
                  <div className="category-pill-media">
                    <img
                      src={category.imageUrl}
                      alt={category.name}
                      className="category-pill-img"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <span className="category-pill-icon">{iconForCategory(category.icon)}</span>
                )}
                <span className="category-pill-label">{category.name}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section-block city-sellers-section">
          <div className="section-head">
            <div>
              <h2>Sellers by Cities</h2>
              <p className="city-sellers-subtitle">Discover verified suppliers across India&apos;s leading business hubs</p>
            </div>
            <Link href="/browse?type=vendor">View all vendors</Link>
          </div>
          <div className="city-strip-shell">
            <button
              type="button"
              className="city-scroll-button city-scroll-left"
              onClick={() => scrollCities(-1)}
              aria-label="Scroll cities left"
            >
              <ChevronLeft size={21} />
            </button>
            <div className="city-card-strip" ref={cityStripRef}>
              {sellerCities.map((city, index) => (
                <Link
                  key={city.name}
                  href={`/browse?type=vendor&q=${encodeURIComponent(city.search)}`}
                  className="city-card"
                  aria-label={`Browse sellers in ${city.name}`}
                  style={{
                    backgroundImage: "url('/sellers-by-cities.jpg')",
                    backgroundPosition: `${(index % 5) * 25}% ${index < 5 ? 0 : 100}%`,
                  }}
                >
                  <span>{city.name}</span>
                </Link>
              ))}
            </div>
            <button
              type="button"
              className="city-scroll-button city-scroll-right"
              onClick={() => scrollCities(1)}
              aria-label="Scroll cities right"
            >
              <ChevronRight size={21} />
            </button>
          </div>
        </section>

        {/* Popular Searches */}
        <section className="section-block compact-gap">
          <div className="section-head left-heavy">
            <h2>Popular Searches</h2>
          </div>
          <div className="tag-row">
            {searchTags.map((tag) => (
              <Link key={tag.label} href={`/browse?category=${encodeURIComponent(tag.category)}`} className="tag-chip">
                <Search size={13} />
                {tag.label}
              </Link>
            ))}
          </div>
        </section>

        {/* Trust Band */}
        <section className="trust-band">
          <div className="trust-head" style={{ color: "#ffffff" }}>
            <h2>Trusted, Verified &amp; Certified</h2>
          </div>
          <div className="trust-points">
            {trustItems.map((item) => (
              <div key={item} className="trust-point">
                <ShieldCheck size={16} />
                <span>{item}</span>
              </div>
            ))}
          </div>
          <div className="trust-certifications">
            <p>Our Certifications</p>
            <div className="certification-list">
              {certificationMarks.map((item) => (
                <span key={item} className="certification-badge">
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════
            PRIORITY LANDING PAGE SECTIONS (ABOVE THE BLOGS)
            1. NEW Products (1 line)
            2. Featured Products (2 lines)
            3. ADV SPACE #1
            4. NEAR YOU PRODUCTS (1 line — Hyperlocal)
            5. ADV SPACE #2
            6. Recommended Products
            7. VERIFIED Suppliers LOGO Dynamic
            8. Blogs
           ═══════════════════════════════════════════════════════════════ */}

        {/* 1. NEW PRODUCTS (1 Line) */}
        <section className="section-block home-showcase-section">
          <div className="section-head">
            <div className="section-head-title-group">
              <h2>New Products</h2>
              <span className="section-badge-pill">Just Added</span>
            </div>
            <Link href="/browse?sort=newest">View all new products</Link>
          </div>
          <div className="single-line-shell">
            <button
              type="button"
              className="strip-arrow strip-arrow-left"
              onClick={() => scrollHorizontalStrip(newProductsStripRef, -1)}
              aria-label="Scroll new products left"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="single-line-track" ref={newProductsStripRef}>
              {bestSellers.map((product, index) => (
                <Link
                  key={product.id}
                  href={productHref(product.id, product.title)}
                  className="product-card single-line-card"
                >
                  <div className={`product-media media-${index % 4}`}>
                    {product.ecoVerified && (
                      <span className="home-eco-badge">
                        <img src="/eco-verified-badge.png" alt="" />
                        Eco Verified
                      </span>
                    )}
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.title}
                        className="home-product-image"
                        loading="lazy"
                      />
                    ) : (
                      <div className="product-placeholder" />
                    )}
                  </div>
                  <div className="product-info">
                    {product.categoryName && (
                      <span className="home-card-category">{product.categoryName}</span>
                    )}
                    <h3>{product.title}</h3>
                    {product.price && (
                      <div className="product-price-row">
                        <p className="product-price">{product.price}</p>
                        {product.unit && !product.price.toLowerCase().includes("request") && (
                          <span className="product-unit">/ {product.unit}</span>
                        )}
                      </div>
                    )}
                    {product.minimumOrder && <p className="product-unit product-moq">MOQ {product.minimumOrder}</p>}
                    <p className="product-vendor">By: {product.vendor}</p>
                    <p className="verified-label">Approved listing</p>
                  </div>
                </Link>
              ))}
            </div>
            <button
              type="button"
              className="strip-arrow strip-arrow-right"
              onClick={() => scrollHorizontalStrip(newProductsStripRef, 1)}
              aria-label="Scroll new products right"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </section>

        {/* 2. FEATURED PRODUCTS (2 Lines) */}
        <section className="section-block featured-products-section">
          <div className="section-head">
            <div className="section-head-title-group">
              <h2>Featured Products</h2>
              <span className="section-badge-pill">Top Picks</span>
            </div>
            <Link href="/browse">View all products</Link>
          </div>
          <div className="card-grid two-line-featured-grid">
            {featuredProducts.slice(0, 10).map((product, index) => (
              <Link
                key={product.id}
                href={productHref(product.id, product.title)}
                className="product-card compact-product-card"
              >
                <div className={`product-media media-${index % 4}`}>
                  {product.ecoVerified && (
                    <span className="home-eco-badge">
                      <img src="/eco-verified-badge.png" alt="" />
                      Eco Verified
                    </span>
                  )}
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.title}
                      className="home-product-image"
                      loading="lazy"
                    />
                  ) : (
                    <div className="product-placeholder" />
                  )}
                </div>
                <div className="product-info">
                  {product.categoryName && (
                    <span className="home-card-category">{product.categoryName}</span>
                  )}
                  <h3>{product.title}</h3>
                  {product.price && (
                    <div className="product-price-row">
                      <p className="product-price">{product.price}</p>
                      {product.unit && !product.price.toLowerCase().includes("request") && (
                        <span className="product-unit">/ {product.unit}</span>
                      )}
                    </div>
                  )}
                  {product.minimumOrder && <p className="product-unit product-moq">MOQ {product.minimumOrder}</p>}
                  <p className="product-vendor">By: {product.vendor}</p>
                  <p className="verified-label">Approved listing</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. ADV SPACE #1 — Dynamic Bigger Sponsored Carousel */}
        <section
          className="section-block home-adv-section"
          aria-label="Sponsored Spotlight"
          onMouseEnter={() => setAdvSlot1Paused(true)}
          onMouseLeave={() => setAdvSlot1Paused(false)}
        >
          {activeAdv1 ? (
            <div className="home-adv-banner home-adv-banner-live">
              <div className="home-adv-copy">
                <div className="home-adv-meta-row">
                  <span className="home-adv-tag">Sponsored</span>
                  {advSlot1Slides.length > 1 && (
                    <span className="home-adv-counter">
                      Ad {(advSlot1Index % advSlot1Slides.length) + 1} of {advSlot1Slides.length}
                    </span>
                  )}
                </div>
                <h3>{activeAdv1.title || "Featured Sustainable Partner"}</h3>
                <p>
                  {activeAdv1.subtitle ||
                    "Discover eco-certified solutions tailored for high-impact B2B procurement."}
                </p>
                <div className="home-adv-controls-row">
                  <Link
                    href={activeAdv1.linkUrl}
                    className="home-adv-cta"
                    onClick={() => {
                      if (isProductAd(activeAdv1.id)) trackAdEvent(activeAdv1.id, "click");
                    }}
                  >
                    {activeAdv1.ctaText || "Explore Offer"} <ArrowRight size={15} />
                  </Link>
                  {advSlot1Slides.length > 1 && (
                    <div className="home-adv-nav">
                      <button
                        type="button"
                        aria-label="Previous sponsored ad"
                        className="home-adv-nav-btn"
                        onClick={() =>
                          setAdvSlot1Index((c) => (c - 1 + advSlot1Slides.length) % advSlot1Slides.length)
                        }
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label="Next sponsored ad"
                        className="home-adv-nav-btn"
                        onClick={() => setAdvSlot1Index((c) => (c + 1) % advSlot1Slides.length)}
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </div>
                {advSlot1Slides.length > 1 && (
                  <div className="home-adv-dots" aria-label="Sponsored ad slides">
                    {advSlot1Slides.map((slide, idx) => (
                      <button
                        key={`adv1-dot-${slide.id}`}
                        type="button"
                        aria-label={`Show sponsored ad ${idx + 1}`}
                        className={`home-adv-dot${idx === advSlot1Index % advSlot1Slides.length ? " active" : ""}`}
                        onClick={() => setAdvSlot1Index(idx)}
                      />
                    ))}
                  </div>
                )}
              </div>

              <Link
                href={activeAdv1.linkUrl}
                className="home-adv-media-big"
                onClick={() => {
                  if (isProductAd(activeAdv1.id)) trackAdEvent(activeAdv1.id, "click");
                }}
              >
                <img
                  key={activeAdv1.id}
                  src={activeAdv1.imageUrl}
                  alt={activeAdv1.title || "Sponsored banner"}
                  loading="lazy"
                />
              </Link>
            </div>
          ) : (
            <div className="home-adv-banner home-adv-banner-1">
              <div className="home-adv-copy">
                <span className="home-adv-tag">Advertisement Space</span>
                <h3>Showcase Your Sustainable Brand to 50,000+ B2B Buyers</h3>
                <p>Feature your eco-verified products in high-visibility marketplace spotlights and capture direct procurement leads.</p>
              </div>
              <div className="home-adv-actions">
                <Link href="/pricing" className="home-adv-cta">
                  Promote Your Products <ArrowRight size={15} />
                </Link>
                <Link href="/contact" className="home-adv-secondary">
                  Book Ad Slot
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* 4. NEAR YOU PRODUCTS (1 Line — Hyperlocal Visibility) */}
        <section className="section-block home-showcase-section near-you-section">
          <div className="section-head near-you-head">
            <div className="section-head-title-group">
              <h2>Near You Products</h2>
              <span className="section-badge-pill section-badge-geo">
                <MapPin size={12} />
                {userLocation ? userLocation.label : "Pan-India"}
              </span>
            </div>
            <div className="near-you-controls">
              <button
                type="button"
                className="near-you-detect-btn"
                onClick={handleDetectLocation}
                disabled={detectingLoc}
              >
                <Crosshair size={14} />
                {detectingLoc ? "Detecting…" : "Detect My Location"}
              </button>
              <select
                aria-label="Choose your city for nearby products"
                className="near-you-city-select"
                value={userLocation?.city || ""}
                onChange={(e) => handleSelectCity(e.target.value)}
              >
                <option value="">Select City</option>
                {QUICK_SELECT_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              <Link href="/browse?type=vendor&view=map" className="near-you-map-link">
                <Navigation size={13} /> Nearby Map
              </Link>
            </div>
          </div>

          <div className="single-line-shell">
            <button
              type="button"
              className="strip-arrow strip-arrow-left"
              onClick={() => scrollHorizontalStrip(nearYouStripRef, -1)}
              aria-label="Scroll near you products left"
            >
              <ChevronLeft size={18} />
            </button>
            <div
              className={`single-line-track${nearYouLoading ? " is-fading" : ""}`}
              ref={nearYouStripRef}
            >
              {nearYouProducts.map((product, index) => (
                <Link
                  key={`near-${product.id}`}
                  href={productHref(product.id, product.title)}
                  className="product-card single-line-card"
                >
                  <div className={`product-media media-${index % 4}`}>
                    {product.distanceKm !== null && product.distanceKm !== undefined ? (
                      <span className="home-distance-badge">
                        <MapPin size={11} />
                        {formatDistanceKm(product.distanceKm)}
                      </span>
                    ) : (product.vendorCity || product.vendorState) ? (
                      <span className="home-distance-badge">
                        <MapPin size={11} />
                        {product.vendorCity || product.vendorState}
                      </span>
                    ) : null}
                    {product.ecoVerified && (
                      <span className="home-eco-badge">
                        <img src="/eco-verified-badge.png" alt="" />
                        Eco Verified
                      </span>
                    )}
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.title}
                        className="home-product-image"
                        loading="lazy"
                      />
                    ) : (
                      <div className="product-placeholder" />
                    )}
                  </div>
                  <div className="product-info">
                    {product.categoryName && (
                      <span className="home-card-category">{product.categoryName}</span>
                    )}
                    <h3>{product.title}</h3>
                    {product.price && (
                      <div className="product-price-row">
                        <p className="product-price">{product.price}</p>
                        {product.unit && !product.price.toLowerCase().includes("request") && (
                          <span className="product-unit">/ {product.unit}</span>
                        )}
                      </div>
                    )}
                    {product.minimumOrder && <p className="product-unit product-moq">MOQ {product.minimumOrder}</p>}
                    <p className="product-vendor">By: {product.vendor}</p>
                    {(product.vendorCity || product.vendorState) && (
                      <p className="near-you-loc-label">
                        <MapPin size={11} /> {[product.vendorCity, product.vendorState].filter(Boolean).join(", ")}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
            <button
              type="button"
              className="strip-arrow strip-arrow-right"
              onClick={() => scrollHorizontalStrip(nearYouStripRef, 1)}
              aria-label="Scroll near you products right"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </section>

        {/* 5. ADV SPACE #2 — Dynamic Bigger Sponsored Carousel */}
        <section
          className="section-block home-adv-section"
          aria-label="Partner Advertisement"
          onMouseEnter={() => setAdvSlot2Paused(true)}
          onMouseLeave={() => setAdvSlot2Paused(false)}
        >
          {activeAdv2 ? (
            <div className="home-adv-banner home-adv-banner-live home-adv-banner-live-2">
              <div className="home-adv-copy">
                <div className="home-adv-meta-row">
                  <span className="home-adv-tag">Sponsored</span>
                  {advSlot2Slides.length > 1 && (
                    <span className="home-adv-counter">
                      Ad {(advSlot2Index % advSlot2Slides.length) + 1} of {advSlot2Slides.length}
                    </span>
                  )}
                </div>
                <h3>{activeAdv2.title || "Verified Green Partner"}</h3>
                <p>
                  {activeAdv2.subtitle ||
                    "Direct factory quotes and sustainable bulk supply across India."}
                </p>
                <div className="home-adv-controls-row">
                  <Link
                    href={activeAdv2.linkUrl}
                    className="home-adv-cta"
                    onClick={() => {
                      if (isProductAd(activeAdv2.id)) trackAdEvent(activeAdv2.id, "click");
                    }}
                  >
                    {activeAdv2.ctaText || "View Spotlight"} <ArrowRight size={15} />
                  </Link>
                  {advSlot2Slides.length > 1 && (
                    <div className="home-adv-nav">
                      <button
                        type="button"
                        aria-label="Previous partner ad"
                        className="home-adv-nav-btn"
                        onClick={() =>
                          setAdvSlot2Index((c) => (c - 1 + advSlot2Slides.length) % advSlot2Slides.length)
                        }
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label="Next partner ad"
                        className="home-adv-nav-btn"
                        onClick={() => setAdvSlot2Index((c) => (c + 1) % advSlot2Slides.length)}
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </div>
                {advSlot2Slides.length > 1 && (
                  <div className="home-adv-dots" aria-label="Partner ad slides">
                    {advSlot2Slides.map((slide, idx) => (
                      <button
                        key={`adv2-dot-${slide.id}`}
                        type="button"
                        aria-label={`Show partner ad ${idx + 1}`}
                        className={`home-adv-dot${idx === advSlot2Index % advSlot2Slides.length ? " active" : ""}`}
                        onClick={() => setAdvSlot2Index(idx)}
                      />
                    ))}
                  </div>
                )}
              </div>

              <Link
                href={activeAdv2.linkUrl}
                className="home-adv-media-big"
                onClick={() => {
                  if (isProductAd(activeAdv2.id)) trackAdEvent(activeAdv2.id, "click");
                }}
              >
                <img
                  key={activeAdv2.id}
                  src={activeAdv2.imageUrl}
                  alt={activeAdv2.title || "Partner advertisement"}
                  loading="lazy"
                />
              </Link>
            </div>
          ) : (
            <div className="home-adv-banner home-adv-banner-2">
              <div className="home-adv-copy">
                <span className="home-adv-tag">Advertisement Space</span>
                <h3>Get Verified &amp; Win Enterprise ESG Procurement Orders</h3>
                <p>Stand out with Sustainly Green verification badges, rich supplier profiles, and priority RFQ matching.</p>
              </div>
              <div className="home-adv-actions">
                <Link href="/register?role=VENDOR" className="home-adv-cta">
                  List Your Business <ArrowRight size={15} />
                </Link>
                <Link href="/vvs" className="home-adv-secondary">
                  Verification Standards
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* 6. RECOMMENDED PRODUCTS */}
        <section className="section-block recommended-products-section">
          <div className="section-head">
            <div className="section-head-title-group">
              <h2>Recommended Products</h2>
              <span className="section-badge-pill">
                <Sparkles size={12} /> Curated for You
              </span>
            </div>
            <Link href="/browse?badge=eco_verified">Explore eco-verified</Link>
          </div>
          <div className="card-grid recommended-grid">
            {recommendedProducts.slice(0, 8).map((product, index) => (
              <Link
                key={`rec-${product.id}`}
                href={productHref(product.id, product.title)}
                className="product-card compact-product-card"
              >
                <div className={`product-media media-${index % 4}`}>
                  {product.ecoVerified && (
                    <span className="home-eco-badge">
                      <img src="/eco-verified-badge.png" alt="" />
                      Eco Verified
                    </span>
                  )}
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.title}
                      className="home-product-image"
                      loading="lazy"
                    />
                  ) : (
                    <div className="product-placeholder" />
                  )}
                </div>
                <div className="product-info">
                  {product.categoryName && (
                    <span className="home-card-category">{product.categoryName}</span>
                  )}
                  <h3>{product.title}</h3>
                  {product.price && (
                    <div className="product-price-row">
                      <p className="product-price">{product.price}</p>
                      {product.unit && !product.price.toLowerCase().includes("request") && (
                        <span className="product-unit">/ {product.unit}</span>
                      )}
                    </div>
                  )}
                  {product.minimumOrder && <p className="product-unit product-moq">MOQ {product.minimumOrder}</p>}
                  <p className="product-vendor">By: {product.vendor}</p>
                  <p className="verified-label">Recommended listing</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 7. VERIFIED SUPPLIERS LOGO DYNAMIC */}
        {(() => {
          const verifiedPool = featuredSuppliers.filter(
            (s) => s.claim_status === "CLAIMED" || s.badge === "Claimed" || s.listingVerified,
          );
          const logoSuppliers = (verifiedPool.length >= 4 ? verifiedPool : featuredSuppliers).slice(0, 20);
          if (logoSuppliers.length === 0) return null;
          const doubled = [...logoSuppliers, ...logoSuppliers];
          return (
            <section className="section-block verified-logos-section">
              <div className="section-head">
                <div className="section-head-title-group">
                  <h2>Verified Suppliers</h2>
                  <span className="section-badge-pill">
                    <ShieldCheck size={12} /> Trusted Partners
                  </span>
                </div>
                <Link href="/browse?type=vendor&claim_status=CLAIMED">View all verified suppliers</Link>
              </div>
              <div className="verified-logos-marquee" aria-label="Verified suppliers logo showcase">
                <div className="verified-logos-track">
                  {doubled.map((supplier, idx) => (
                    <Link
                      key={`vlogo-${supplier.id}-${idx}`}
                      href={vendorHref(supplier.id, supplier.slug)}
                      className="verified-logo-tile"
                    >
                      <div className="verified-logo-avatar">
                        {supplier.logoUrl ? (
                          <img src={supplier.logoUrl} alt={supplier.name} loading="lazy" />
                        ) : (
                          <span>{supplier.mark}</span>
                        )}
                      </div>
                      <div className="verified-logo-meta">
                        <strong>{supplier.name}</strong>
                        <span>
                          <BadgeCheck size={12} />
                          {supplier.state || supplier.country}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          );
        })()}

        {initialLatestBlogs.length > 0 && (
          <section className="section-block home-blog-section">
            <div className="section-head">
              <h2>Latest from the Blog</h2>
              <Link href="/blogs">View all articles</Link>
            </div>
            <div className="home-blog-grid">
              {initialLatestBlogs.map((blog) => (
                <Link key={blog.id} href={blogHref(blog.id, blog.slug)} className="home-blog-card">
                  <div className="home-blog-media">
                    {blog.image ? (
                      <img src={blog.image} alt={blog.title} loading="lazy" />
                    ) : (
                      <Leaf size={28} />
                    )}
                  </div>
                  <div className="home-blog-body">
                    {blog.createdAt && (
                      <p className="home-blog-date">
                        {new Date(blog.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    )}
                    <h3>{blog.title}</h3>
                    {blog.excerpt && <p className="home-blog-excerpt">{blog.excerpt}</p>}
                    <span className="home-blog-more">Read article <ArrowRight size={14} /></span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      <Footer />

      <style>{`
        .home-blog-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
        .home-blog-card { display: flex; flex-direction: column; background: #fff; border: 1px solid rgba(0,0,0,0.07); border-radius: 16px; overflow: hidden; text-decoration: none; color: inherit; transition: transform .2s, box-shadow .2s; }
        .home-blog-card:hover { transform: translateY(-3px); box-shadow: 0 10px 28px rgba(0,0,0,0.08); }
        .home-blog-media { aspect-ratio: 16 / 9; background: linear-gradient(135deg, #ecfdf5, #d1fae5); display: flex; align-items: center; justify-content: center; color: #059669; overflow: hidden; }
        .home-blog-media img { width: 100%; height: 100%; object-fit: cover; }
        .home-blog-body { padding: 16px 18px 18px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
        .home-blog-date { margin: 0; font-size: 12px; color: #6b7280; font-weight: 600; }
        .home-blog-body h3 { margin: 0; font-size: 16px; line-height: 1.35; color: #111827; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .home-blog-excerpt { margin: 0; font-size: 13.5px; line-height: 1.55; color: #4b5563; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        .home-blog-more { margin-top: auto; display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; color: #059669; }
        @media (max-width: 900px) { .home-blog-grid { grid-template-columns: 1fr; } }
        .market-home {
          background: #ffffff;
          color: #10241b;
          width: 100%;
          max-width: 100%;
          overflow-x: clip;
        }

        .market-shell {
          width: 100%;
          max-width: none;
          margin: 0;
          padding: 0 0 48px;
          overflow-x: clip;
        }
        /* ── VERIFIED VENDOR CARD REDESIGN (HOME) ── */
        .bs-vendor-card {
  gap: 0;
  position: relative;
  border: 1px solid #bbf7d0;
  border-radius: 12px;
  background: #ffffff;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  text-decoration: none;
  color: inherit;
  min-height: 220px; /* Increased slightly to fit new content nicely */
  transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
}
          /* ── UNCLAIMED VENDOR CARD COLORS (HOME) ── */
        .bs-vendor-card-unclaimed {
          border-color: #fcd34d !important;
        }
        .bs-vc-topbar-unclaimed {
          background: #fffbeb !important;
          border-bottom: 1px solid #fcd34d !important;
        }
        .bs-vc-topbar-left-unclaimed {
          font-size: 10px;
          font-weight: 700;
          color: #b45309;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .bs-vc-topbar-right-unclaimed {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: #fef3c7 !important;
          color: #b45309 !important;
          border: 1px solid #fcd34d !important;
          font-size: 10px;
          font-weight: 800;
          padding: 4px 8px;
          border-radius: 50px;
          text-transform: uppercase;
        }
        .bs-vc-logo-box-unclaimed {
          background: #fffbeb !important;
          color: #b45309 !important;
          border-color: #fcd34d !important;
        }
        .bs-vc-tag-pill-unclaimed {
          background: #ffffff !important;
          border: 1px solid #e5e7eb !important;
          color: #374151 !important;
        }
        .bs-vc-unclaimed-trust {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 12px;
          color: #b45309;
          font-weight: 600;
          margin-top: auto;
        }
        .split-section .bs-vendor-card:hover {
          border-color: #92e0ab;
          box-shadow: 0 16px 30px rgba(31, 111, 53, 0.11);
          transform: translateY(-5px);
        }
        .bs-vc-topbar {
          background: #ecfdf5;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 6px 12px;
          border-bottom: 1px solid #d1fae5;
        }
        .bs-vc-topbar-left {
          font-size: 10px;
          font-weight: 700;
          color: #065f46;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
          .bs-vc-info h3 {
  font-size: 13.5px; /* Decreased font size for better proportion */
  font-weight: 800;
  color: #111;
  margin: 0 0 4px;
  line-height: 1.2;
  text-align: left;
}

        .bs-vc-pill-cat {
          display: inline-block;
          background: #ecfdf5;
          color: #065f46;
          font-size: 10.5px;
          font-weight: 600;
          padding: 3px 8px;
          border-radius: 6px;
          margin-top: 2px;
        }
        .bs-vc-topbar-right {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: #a7f3d0;
          color: #065f46;
          font-size: 10px;
          font-weight: 800;
          padding: 4px 8px;
          border-radius: 50px;
          text-transform: uppercase;
        }
        .bs-vc-main {
          padding: 16px;
          display: flex;
          flex-direction: column;
          flex: 1;
        }
        .bs-vc-header-row {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          margin-bottom: 12px;
        }
        .bs-vc-logo-box {
          width: 52px;
          height: 52px;
          border-radius: 8px;
          background: #f0fdf4;
          color: #15803d;
          font-size: 18px;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border: 1px solid #bbf7d0;
        }
        .bs-vc-info {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
        }
        .bs-vc-info h3 {
          font-size: 16px;
          font-weight: 800;
          color: #111;
          margin: 0 0 4px;
          line-height: 1.2;
          text-align: left;
        }
        .bs-vc-location {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #4b5563;
  margin-bottom: 6px;
}
  /* NEW STYLES FOR DESCRIPTION & VERIFICATION LABELS */
.bs-vc-desc {
  font-size: 11.5px;
  color: #4b5563;
  margin: 0 0 12px 0;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.bs-vc-trust-container {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px dashed #e5e7eb;
}

.bs-vc-trust-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  color: #065f46;
  background: #ecfdf5;
  padding: 5px 8px;
  border-radius: 6px;
  font-weight: 700;
  border: 1px solid #d1fae5;
  text-transform: uppercase;
}
        .bs-vc-trust {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 12px;
          color: #15803d;
          font-weight: 600;
          margin-top: auto;
        }
        .quick-action-button {
          border: 0;
          text-align: left;
          width: 100%;
          font: inherit;
          cursor: pointer;
        }

        .supplier-subcats {
          margin: 2px 0 0;
          color: #516257;
          font-size: 12px;
          line-height: 1.35;
        }

        .notice-backdrop {
          position: fixed;
          inset: 0;
          z-index: 80;
          display: grid;
          place-items: center;
          padding: 20px;
          background: rgba(7, 22, 14, 0.48);
          backdrop-filter: blur(6px);
        }

        .notice-card {
          position: relative;
          width: min(440px, 100%);
          border-radius: 22px;
          background: #fff;
          border: 1px solid #dfe9e2;
          box-shadow: 0 24px 70px rgba(7, 22, 14, 0.24);
          padding: 28px;
          color: #10241b;
        }

        .notice-close {
          position: absolute;
          top: 14px;
          right: 14px;
          width: 32px;
          height: 32px;
          border: 1px solid #dfe9e2;
          border-radius: 50%;
          background: #fff;
          color: #516257;
          font-size: 20px;
          line-height: 1;
          cursor: pointer;
        }

        .notice-icon {
          width: 48px;
          height: 48px;
          border-radius: 16px;
          display: grid;
          place-items: center;
          color: #147a3d;
          background: #ecfdf3;
          margin-bottom: 18px;
        }

        .notice-card h2 {
          margin: 0 0 10px;
          font-size: 24px;
          line-height: 1.15;
          letter-spacing: 0;
        }

        .notice-card p {
          margin: 0;
          color: #5b6b61;
          font-size: 14px;
          line-height: 1.65;
        }

        .notice-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          margin-top: 22px;
        }

        .notice-primary,
        .notice-secondary {
          min-height: 42px;
          border-radius: 999px;
          padding: 0 18px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 13px;
          font-weight: 800;
          text-decoration: none;
        }

        .notice-primary {
          background: #147a3d;
          color: #fff;
        }

        .notice-secondary {
          border: 1px solid #dfe9e2;
          background: #fff;
          color: #10241b;
          cursor: pointer;
          font-family: inherit;
        }

        .market-header {
          position: relative;
          z-index: 60;
          background: #fff;
          border-bottom: 1px solid #e4ece6;
          border-left: 0;
          border-right: 0;
          border-top: 0;
          border-radius: 0;
          box-shadow: 0 10px 24px rgba(17, 48, 33, 0.04);
          padding: 14px 24px 0;
          margin-bottom: 18px;
          max-width: 100%;
          overflow: visible;
        }
        .menu-tab-mega-active {
          color: #0b6e4f !important;
          box-shadow: inset 0 -2.5px 0 #16a34a;
        }

        .utility-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 13px;
          color: #466354;
          margin-bottom: 12px;
        }

        .utility-links {
          display: flex;
          align-items: center;
          gap: 18px;
          margin-left: auto;
        }

        .utility-links a,
        .utility-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: #466354;
          background: transparent;
          font-size: 13px;
          padding: 6px 10px;
          border-radius: 8px;
          cursor: pointer;
          transition:
            color 170ms ease,
            background-color 170ms ease,
            box-shadow 170ms ease,
            transform 170ms ease;
        }

        .utility-links a:hover,
        .utility-link:hover {
          color: #fff;
          background: #287e40;
          box-shadow: 0 6px 14px rgba(31, 111, 53, 0.18);
          transform: translateY(-2px);
        }

        .utility-links a:active,
        .utility-link:active {
          transform: translateY(0) scale(0.97);
        }

        .utility-links a:focus-visible,
        .utility-link:focus-visible {
          outline: 3px solid rgba(45, 135, 70, 0.28);
          outline-offset: 2px;
        }

        .header-main {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 12px;
          padding-bottom: 14px;
          min-width: 0;
          width: 100%;
          max-width: 100%;
        }

        .brand-lockup {
          display: inline-flex;
          align-items: center;
          flex: 1 1 auto;
          min-width: 0;
          max-width: calc(100% - 54px);
        }

        .brand-lockup img {
          height: auto;
          width: min(156px, 48vw);
          max-width: 100%;
        }

        .search-bar {
          display: grid;
          order: 3;
          flex: 1 0 100%;
          width: 100%;
          max-width: calc(100vw - 48px);
          grid-template-columns: auto minmax(0, 1fr) auto;
          align-items: center;
          border: 1px solid #d8e4dc;
          border-radius: 14px;
          overflow: hidden;
          min-height: 48px;
          background: #fff;
          min-width: 0;
          max-width: 100%;
        }

        .search-bar svg {
          margin-left: 16px;
          color: #6e8578;
        }

        .search-bar input {
          border: 0;
          background-color: transparent;
          outline: 0;
          font: inherit;
          font-size: 14px;
          color: #1a3427;
          min-width: 0;
        }

        .search-bar input {
          padding: 0 14px;
        }

        .search-category-control {
          display: none;
          width: 160px;
          border-left: 1px solid #e1e8e3;
          height: 48px;
          color: #2e4a3b;
          --category-select-padding-left: 16px;
        }

        .search-button {
          min-width: 52px;
          min-height: 48px;
          background: linear-gradient(180deg, #2e8f45, #206f35);
          color: #fff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .search-button svg {
          margin-left: 0;
          color: currentColor;
        }

        .search-button:hover {
          filter: brightness(0.9);
          box-shadow: 0 6px 14px rgba(31, 111, 53, 0.24);
        }

        .account-actions {
          display: none;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .sign-in-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 12px;
          border: 1px solid transparent;
          border-radius: 10px;
          color: #183426;
          font-weight: 500;
        }

        .join-button {
          border: 1px solid #abc0b1;
          padding: 11px 18px;
          border-radius: 12px;
          font-weight: 600;
          color: #204230;
          background: #fff;
        }

        .primary-hero-button,
        .secondary-hero-button,
        .sidebar-cta-button,
        .ad-button,
        .search-button {
          cursor: pointer;
          transition:
            color 170ms ease,
            background-color 170ms ease,
            border-color 170ms ease,
            box-shadow 170ms ease,
            transform 170ms ease,
            filter 170ms ease;
        }

        .primary-hero-button:focus-visible,
        .secondary-hero-button:focus-visible,
        .sidebar-cta-button:focus-visible,
        .ad-button:focus-visible,
        .search-button:focus-visible {
          outline: 3px solid rgba(45, 135, 70, 0.28);
          outline-offset: 3px;
        }

        .primary-hero-button:active,
        .secondary-hero-button:active,
        .sidebar-cta-button:active,
        .ad-button:active,
        .search-button:active {
          transform: translateY(0) scale(0.98);
        }

        .mobile-menu-toggle {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: #eef5f0;
          color: #173326;
        }

        .mobile-menu-slot {
          display: flex;
          flex: 0 0 auto;
          align-items: center;
          gap: 8px;
          justify-content: flex-end;
        }

        .mobile-auth-link {
          display: none;
          align-items: center;
          justify-content: center;
          gap: 6px;
          min-height: 42px;
          padding: 0 12px;
          border: 1px solid #d9e5dd;
          border-radius: 12px;
          background: #fff;
          color: #183426;
          font-size: 13px;
          font-weight: 700;
          line-height: 1;
          white-space: nowrap;
        }

        .mobile-auth-link-strong {
          background: #206f35;
          border-color: #206f35;
          color: #fff;
        }

        .menu-row {
          display: flex;
          align-items: stretch;
          gap: 0;
          border-top: 1px solid #edf2ee;
          border-bottom: 1px solid #e5ede7;
          padding: 8px 0 0;
        }

        .menu-categories-button {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          height: 52px;
          padding: 0 18px;
          border-radius: 0;
          background: #f0f6f1;
          border: 1px solid #e0ebe3;
          font-weight: 600;
          color: #173326;
          width: 250px;
          min-width: 250px;
          font-size: 14px;
          line-height: 1;
          justify-content: flex-start;
        }

        .menu-tabs {
          display: flex;
          align-items: center;
          gap: 2px;
          flex-wrap: wrap;
          min-height: 52px;
          padding-left: 14px;
        }

        .menu-tab {
          position: relative;
          display: inline-flex;
          align-items: center;
          height: 52px;
          padding: 0 14px;
          font-size: 14px;
          font-weight: 600;
          line-height: 1;
          letter-spacing: 0.01em;
          color: #244536;
          border-radius: 0;
          transition: color 160ms ease, background-color 160ms ease;
        }

        .menu-tab:hover {
          color: #176d35;
          background: #f5f9f6;
        }

        .menu-tab::after {
          content: "";
          position: absolute;
          right: 14px;
          bottom: 0;
          left: 14px;
          height: 2px;
          background: #2d8746;
          transform: scaleX(0);
          transform-origin: center;
          transition: transform 160ms ease;
        }

        .menu-tab:hover::after,
        .menu-tab:focus-visible::after {
          transform: scaleX(1);
        }

        .mobile-menu-auth {
          display: none;
        }

        .mobile-menu-auth-primary,
        .mobile-menu-auth-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 44px;
          padding: 0 14px;
          border-radius: 12px;
          font-size: 14px;
          font-weight: 700;
          text-align: center;
        }

        .mobile-menu-auth-primary {
          background: #206f35;
          color: #fff;
          border: 1px solid #206f35;
        }

        .mobile-menu-auth-secondary {
          background: #fff;
          color: #183426;
          border: 1px solid #d9e5dd;
        }

        @media (min-width: 981px) {
          .header-main {
            display: grid;
            grid-template-columns: auto minmax(320px, 1fr) auto;
            gap: 22px;
            width: auto;
          }

          .brand-lockup {
            max-width: none;
          }

          .brand-lockup img {
            width: 230px;
          }

          .search-bar {
            order: initial;
            flex: initial;
            width: auto;
            max-width: 100%;
            grid-template-columns: auto minmax(0, 1fr) 160px 52px;
          }

          .search-category-control {
            display: block;
          }

          .account-actions {
            display: flex;
          }

          .mobile-menu-slot {
            display: none;
          }

          .mobile-menu-toggle {
            display: none;
          }
        }

        @media (min-width: 981px) and (max-width: 1279px) {
          .header-main {
            grid-template-columns: minmax(0, 1fr) auto;
          }

          .search-bar {
            grid-column: 1 / -1;
            grid-row: 2;
          }
        }

        .hero-composition {
          display: grid;
          grid-template-columns: 250px minmax(0, 1fr) 190px;
          grid-template-rows: auto auto;
          column-gap: 16px;
          row-gap: 16px;
          align-items: start;
          padding: 0 24px;
          margin-top: 0;
          min-width: 0;
          max-width: 100%;
        }

        .sidebar-card,
        .ad-card,
        .hero-banner,
        .quick-action-card,
        .category-pill-card,
        .product-card,
        .supplier-card,
        .trust-band,
        .split-panel {
          background: #fff;
          border: 1px solid #e5ede7;
          box-shadow: 0 10px 24px rgba(18, 46, 32, 0.05);
        }

        .sidebar-card {
          border-radius: 0;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          margin-top: 0;
          box-shadow: none;
          align-self: stretch;
          grid-column: 1;
          grid-row: 1 / 3;
          height: auto;
        }

        .sidebar-list {
          display: flex;
          flex-direction: column;
          flex: 1 1 auto;
          justify-content: space-evenly;
          gap: 2px;
          min-height: 0;
          padding: 8px 0;
        }

        .sidebar-link {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 4px 20px;
          min-height: 0;
          flex: 1 1 0;
          font-size: 13px;
          line-height: 1.35;
          color: #274839;
          border-bottom: 0;
          cursor: pointer;
          transition:
            color 170ms ease,
            background-color 170ms ease,
            box-shadow 170ms ease,
            transform 170ms ease;
        }

        .sidebar-link:hover {
          color: #176d35;
          background: #edf7ef;
          box-shadow: inset 3px 0 0 #2b7a40;
          transform: translateX(3px);
        }

        .sidebar-link:hover .sidebar-icon {
          color: #1f7b3a;
          transform: translateY(1px) scale(1.12);
        }

        .sidebar-link:active {
          background: #e4f1e7;
          transform: translateX(1px) scale(0.99);
        }

        .sidebar-link:focus-visible {
          outline: 3px solid rgba(45, 135, 70, 0.28);
          outline-offset: -3px;
        }

        .all-link {
          font-weight: 600;
        }

        .sidebar-arrow {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 auto;
          margin-left: auto;
        }

        .sidebar-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 18px;
          color: #537464;
          width: 18px;
          height: 18px;
          transform: translateY(1px);
          transition: color 170ms ease, transform 170ms ease;
        }

        .sidebar-icon svg {
          display: block;
          width: 14px;
          height: 14px;
          stroke-width: 1.6;
        }

        .category-sdg-icon {
          display: block;
          width: 100%;
          height: 100%;
          border-radius: inherit;
          object-fit: cover;
        }

        .sidebar-label {
          display: inline-flex;
          align-items: center;
          min-height: 18px;
          line-height: 1.15;
        }

        .sidebar-cta {
          background: linear-gradient(180deg, #eef6ef, #f7fbf8);
          padding: 14px 18px;
          border-top: 1px solid #e3ece5;
          display: grid;
          gap: 10px;
          color: #355545;
          font-size: 13px;
          line-height: 1.45;
          min-height: 136px;
          flex: 0 0 136px;
          align-content: start;
        }

        .sidebar-cta-label {
          font-weight: 700;
          color: #173326;
          font-size: 13px;
        }

        .sidebar-cta .sidebar-cta-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 145px;
          max-width: 100%;
          min-height: 36px;
          margin-top: 6px;
          padding: 8px 18px;
          border-radius: 6px;
          background: linear-gradient(180deg, #2a8a43, #1f6f35);
          color: #fff;
          font-weight: 700;
        }

        .hero-stack {
          display: block;
          grid-column: 2;
          grid-row: 1;
          height: auto;
          margin-top: 16px;
          min-width: 0;
        }

        .hero-banner {
          position: relative;
          border-radius: 22px;
          padding: 28px 30px 22px;
          background: linear-gradient(135deg, #f5fbf6 0%, #edf7ef 45%, #f8fcf9 100%);
          display: grid;
          grid-template-columns: minmax(300px, 420px) minmax(260px, 1fr);
          gap: 14px;
          overflow: hidden;
          height: 330px;
          min-height: 330px;
          min-width: 0;
        }

        .hero-banner.hero-banner-ad {
          display: block;
          padding: 0;
          background: #e9f3ec;
        }

        .hero-ad-slide {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          padding: 34px;
          color: #fff;
          isolation: isolate;
          transition: opacity 260ms ease;
        }

        .hero-ad-image {
          position: absolute;
          z-index: -2;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position: center;
        }

        .hero-ad-main-link {
          position: absolute;
          z-index: 1;
          inset: 0;
        }

        .hero-ad-slide::after {
          content: "";
          position: absolute;
          z-index: -1;
          inset: 0;
          background: linear-gradient(180deg, transparent 35%, rgba(4, 22, 11, 0.74));
        }

        /* The label and title sit above the full-slide link for legibility;
           pointer-events: none lets clicks on them reach the link, otherwise
           clicking the ad's title did nothing (and wasn't counted). */
        .hero-ad-label {
          pointer-events: none;
          position: absolute;
          top: 16px;
          left: 16px;
          z-index: 2;
          width: fit-content;
          border: 1px solid rgba(255, 255, 255, 0.55);
          border-radius: 999px;
          padding: 5px 10px;
          background: rgba(0, 0, 0, 0.24);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }

        .hero-ad-title {
          pointer-events: none;
          position: relative;
          z-index: 2;
          max-width: 70%;
          font-size: clamp(22px, 3vw, 36px);
          font-weight: 750;
          line-height: 1.1;
          text-shadow: 0 2px 18px rgba(0, 0, 0, 0.36);
        }

        .hero-slide-controls {
          position: absolute;
          z-index: 5;
          right: 22px;
          bottom: 18px;
          display: flex;
          gap: 7px;
          border-radius: 999px;
          padding: 7px 9px;
          background: rgba(10, 35, 18, 0.2);
          backdrop-filter: blur(6px);
        }

        .hero-slide-controls button {
          width: 8px;
          height: 8px;
          border: 0;
          border-radius: 999px;
          padding: 0;
          background: rgba(255, 255, 255, 0.58);
          cursor: pointer;
          transition: width 180ms ease, background-color 180ms ease;
        }

        .hero-slide-controls button.active {
          width: 24px;
          background: #fff;
        }

        .hero-copy {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 10px;
          min-width: 0;
          transition: opacity 260ms ease;
        }

        .hero-kicker {
          font-size: 15px;
          font-weight: 700;
          color: #2d7e43;
          margin: 0;
        }

        .hero-copy h1 {
          font-size: clamp(2.65rem, 3.7vw, 3.65rem);
          line-height: 1.02;
          letter-spacing: -0.04em;
          margin: 0;
          overflow-wrap: anywhere;
        }

        .hero-text {
          max-width: 390px;
          color: #456353;
          font-size: 16px;
          line-height: 1.45;
          margin: 0;
        }

        .hero-buttons {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-top: 8px;
        }

        .primary-hero-button,
        .secondary-hero-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 154px;
          min-height: 46px;
          border-radius: 12px;
          font-weight: 700;
          font-size: 14px;
        }

        .primary-hero-button {
          background: linear-gradient(180deg, #31984c, #206f35);
          color: #fff;
        }

        .secondary-hero-button {
          border: 1px solid #adc2b2;
          color: #1f3b2d;
          background: rgba(255, 255, 255, 0.75);
        }

        .primary-hero-button:hover {
          filter: brightness(0.9);
          box-shadow: 0 10px 20px rgba(31, 111, 53, 0.24);
          transform: translateY(-2px);
        }

        .secondary-hero-button:hover {
          color: #fff;
          background: #247d3c;
          border-color: #247d3c;
          box-shadow: 0 10px 20px rgba(31, 111, 53, 0.18);
          transform: translateY(-2px);
        }

        .hero-visual {
          position: relative;
          min-height: 220px;
          min-width: 0;
          max-width: 100%;
          display: grid;
          place-items: center;
          overflow: hidden;
          transition: opacity 260ms ease;
        }

        .hero-main-illustration {
          display: block;
          width: 100%;
          height: 250px;
          object-fit: contain;
          object-position: center;
        }

        .hero-arc {
          position: absolute;
          inset: 8px 42px 42px 54px;
          border: 10px solid #48b159;
          border-right-color: transparent;
          border-bottom-color: transparent;
          border-radius: 999px;
          transform: rotate(11deg);
          opacity: 0.9;
        }

        .hero-leaf {
          position: absolute;
          width: 28px;
          height: 18px;
          border-radius: 50% 0 50% 50%;
          background: linear-gradient(135deg, #66c25f, #2b9542);
          transform: rotate(-24deg);
        }

        .hero-impact-image {
          position: absolute;
          z-index: 2;
          top: 10px;
          right: 38px;
          width: 78px;
          height: 78px;
          border: 5px solid rgba(255, 255, 255, 0.92);
          border-radius: 22px;
          object-fit: cover;
          box-shadow: 0 14px 28px rgba(24, 82, 45, 0.18);
          transform: rotate(3deg);
        }

        .hero-leaf-side {
          top: 102px;
          left: 34px;
        }

        .hero-windmill {
          position: absolute;
          top: 12px;
          left: 102px;
          width: 2px;
          height: 108px;
          background: #b4beb7;
        }

        .hero-windmill::before,
        .hero-windmill::after {
          content: "";
          position: absolute;
          left: 50%;
          top: 12px;
          width: 1px;
          height: 50px;
          background: #b4beb7;
          transform-origin: bottom center;
        }

        .hero-windmill::before {
          transform: translateX(-50%) rotate(54deg);
        }

        .hero-windmill::after {
          transform: translateX(-50%) rotate(-54deg);
        }

        .hero-energy-unit {
          position: absolute;
          right: 34px;
          bottom: 18px;
          width: 190px;
          height: 142px;
          border-radius: 16px;
          background: linear-gradient(145deg, #ffffff, #edf3ef);
          border: 1px solid #d7e3da;
          box-shadow: 0 18px 34px rgba(39, 69, 50, 0.12);
        }

        .hero-energy-unit::before {
          content: "";
          position: absolute;
          inset: 0 0 0 auto;
          width: 8px;
          border-radius: 0 16px 16px 0;
          background: linear-gradient(180deg, #27863f, #19642c);
        }

        .hero-energy-label {
          position: absolute;
          top: 32px;
          left: 28px;
          max-width: 72px;
          font-size: 14px;
          line-height: 1.15;
          letter-spacing: 0.08em;
          color: #233c2f;
        }

        .hero-solar-row {
          position: absolute;
          left: 56px;
          bottom: 12px;
          display: flex;
          align-items: flex-end;
          gap: 12px;
        }

        .hero-solar-panel {
          width: 112px;
          height: 84px;
          border-radius: 10px;
          background:
            linear-gradient(90deg, rgba(255, 255, 255, 0.16) 1px, transparent 1px),
            linear-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px),
            linear-gradient(180deg, #304f79, #15243d);
          background-size: 18px 18px, 18px 18px, 100% 100%;
          transform: skew(-14deg);
          box-shadow: 0 16px 26px rgba(14, 34, 54, 0.22);
        }

        .panel-tilt {
          width: 138px;
          height: 92px;
          transform: skew(-14deg) translateY(2px);
        }

        .ad-card {
          position: relative;
          grid-column: 3;
          grid-row: 1;
          border-radius: 22px;
          padding: 18px 16px 46px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          justify-content: center;
          align-items: center;
          justify-items: center;
          text-align: center;
          background: linear-gradient(180deg, #f3faf5, #fdfefe);
          height: 330px;
          min-height: 330px;
          max-height: 330px;
          margin-top: 16px;
        }

        .ad-card-fade {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          transition: opacity 260ms ease;
        }

        .ad-badge {
          width: 58px;
          height: 58px;
          border-radius: 999px;
          background: #f0f6f1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: #2b7440;
        }

        .ad-card h3,
        .quick-action-copy h3,
        .product-info h3,
        .supplier-card h3,
        .section-head h2,
        .trust-head h2 {
          margin: 0;
        }

        .ad-card p,
        .quick-action-copy p,
        .product-vendor,
        .supplier-country {
          margin: 0;
          color: #536e61;
        }

        .ad-card h3 {
          font-size: 16px;
          max-width: 170px;
        }

        .ad-card p {
          font-size: 13px;
          line-height: 1.45;
          max-width: 170px;
        }

        .ad-visual {
          width: 64px;
          height: 64px;
          border-radius: 16px;
          object-fit: contain;
          box-shadow: 0 10px 22px rgba(25, 72, 106, 0.16);
        }

        .ad-button {
          border: 1px solid #b4c6ba;
          border-radius: 10px;
          padding: 10px 16px;
          font-weight: 600;
          color: #173326;
          background: #fff;
        }

        .ad-button:hover {
          color: #fff;
          background: #247d3c;
          border-color: #247d3c;
          box-shadow: 0 8px 16px rgba(31, 111, 53, 0.18);
          transform: translateY(-2px);
        }

        .ad-dots {
          position: absolute;
          left: 50%;
          bottom: 20px;
          display: flex;
          align-items: center;
          gap: 8px;
          transform: translateX(-50%);
        }

        .ad-dot {
          width: 6px;
          height: 6px;
          border: 0;
          padding: 0;
          border-radius: 999px;
          background: #ccd9d0;
          cursor: pointer;
          transition: width 180ms ease, background-color 180ms ease;
        }

        .ad-dot-active {
          width: 18px;
          background: #2b7a40;
        }

        .ad-dot:focus-visible {
          outline: 2px solid #2b7a40;
          outline-offset: 3px;
        }

        .quick-action-grid {
          display: grid;
          grid-column: 2 / 4;
          grid-row: 2;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }

        .quick-action-card.quick-action-visual {
          border-radius: 16px;
          padding: 0;
          display: flex;
          flex-direction: column;
          min-height: 204px;
          min-width: 0;
          overflow: hidden;
          background: #ffffff;
          border: 1px solid #dce8df;
          box-shadow: 0 10px 26px rgba(18, 46, 32, 0.07);
          text-decoration: none;
          color: inherit;
          transition: transform 200ms ease, border-color 200ms ease, box-shadow 200ms ease;
        }

        .quick-action-card.quick-action-visual:hover {
          transform: translateY(-4px);
          border-color: #86d3a0;
          box-shadow: 0 18px 34px rgba(18, 46, 32, 0.13);
        }

        .qa-media {
          position: relative;
          width: 100%;
          height: 142px;
          flex: 0 0 142px;
          padding: 10px 14px 4px;
          overflow: hidden;
          background: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .qa-media img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          display: block;
          mix-blend-mode: multiply;
          transition: transform 300ms ease;
        }

        .quick-action-card.quick-action-visual:hover .qa-media img {
          transform: scale(1.07);
        }

        .qa-body {
          flex: 1;
          padding: 12px 14px 13px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          background: #ffffff;
        }

        .qa-arrow {
          width: 30px;
          height: 30px;
          border-radius: 999px;
          background: #edf8f1;
          color: #157a3c;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: background 180ms ease, color 180ms ease, transform 180ms ease;
        }

        .quick-action-card.quick-action-visual:hover .qa-arrow {
          background: #16a34a;
          color: #ffffff;
          transform: translateX(2px);
        }

        .quick-action-copy h3 {
          font-size: 15px;
          font-weight: 800;
          color: #10241b;
          line-height: 1.2;
        }

        .quick-action-copy p {
          font-size: 12px;
          line-height: 1.38;
          margin-top: 4px;
          color: #4f675a;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        /* ── PRIORITY LANDING PAGE SECTIONS ABOVE BLOGS ── */
        .section-head-title-group {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .section-badge-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 10px;
          border-radius: 999px;
          background: #ecfdf3;
          border: 1px solid #bbf7d0;
          color: #157a3c;
          font-size: 11.5px;
          font-weight: 700;
        }

        .section-badge-geo {
          background: #eff6ff;
          border-color: #bfdbfe;
          color: #1d4ed8;
        }

        .single-line-shell {
          position: relative;
        }

        .single-line-track {
          display: flex;
          gap: 14px;
          overflow-x: auto;
          scroll-snap-type: x mandatory;
          padding: 4px 2px 10px;
          scrollbar-width: none;
          transition: opacity 180ms ease;
        }

        .single-line-track::-webkit-scrollbar {
          display: none;
        }

        .single-line-track.is-fading {
          opacity: 0.55;
        }

        .single-line-card {
          flex: 0 0 248px;
          width: 248px;
          scroll-snap-align: start;
        }

        .strip-arrow {
          position: absolute;
          top: 42%;
          transform: translateY(-50%);
          z-index: 6;
          width: 38px;
          height: 38px;
          border-radius: 999px;
          border: 1px solid #d4e3d9;
          background: rgba(255, 255, 255, 0.96);
          color: #143625;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 8px 20px rgba(10, 42, 24, 0.14);
          cursor: pointer;
          transition: background 160ms ease, color 160ms ease, transform 160ms ease;
        }

        .strip-arrow:hover {
          background: #16a34a;
          color: #ffffff;
          border-color: #16a34a;
        }

        .strip-arrow-left {
          left: -12px;
        }

        .strip-arrow-right {
          right: -12px;
        }

        .home-card-category {
          display: inline-block;
          width: fit-content;
          font-size: 10.5px;
          font-weight: 700;
          color: #15803d;
          background: #f0fdf4;
          border: 1px solid #dcfce7;
          padding: 2px 7px;
          border-radius: 5px;
          margin-bottom: 4px;
        }

        .home-distance-badge {
          position: absolute;
          bottom: 8px;
          left: 8px;
          z-index: 3;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: rgba(11, 61, 36, 0.9);
          color: #ffffff;
          font-size: 10.5px;
          font-weight: 700;
          padding: 4px 8px;
          border-radius: 999px;
          backdrop-filter: blur(4px);
        }

        .near-you-loc-label {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 11.5px;
          font-weight: 600;
          color: #0b6e4f;
          margin: 2px 0 0;
        }

        .two-line-featured-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 14px;
        }

        .recommended-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }

        .near-you-head {
          flex-wrap: wrap;
        }

        .near-you-controls {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .near-you-detect-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 12px;
          border-radius: 999px;
          border: 1px solid #bbf7d0;
          background: #ecfdf5;
          color: #065f46;
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          transition: background 150ms ease, color 150ms ease;
        }

        .near-you-detect-btn:hover {
          background: #16a34a;
          color: #ffffff;
          border-color: #16a34a;
        }

        .near-you-city-select {
          height: 34px;
          padding: 0 12px;
          border-radius: 999px;
          border: 1px solid #d1dfd6;
          background: #ffffff;
          color: #143625;
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
        }

        .near-you-map-link {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 7px 12px;
          border-radius: 999px;
          background: #0b3d24;
          color: #ffffff !important;
          font-size: 12.5px !important;
          font-weight: 700;
          text-decoration: none;
        }

        .near-you-map-link:hover {
          background: #15803d;
        }

        /* ── ADV SPACE BANNERS ── */
        .home-adv-banner {
          border-radius: 18px;
          padding: 26px 32px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          overflow: hidden;
          text-decoration: none;
          position: relative;
        }

        .home-adv-banner-1 {
          background: linear-gradient(125deg, #0b3d24 0%, #14633a 55%, #1d8a4e 100%);
          color: #ffffff;
          box-shadow: 0 14px 32px rgba(11, 61, 36, 0.16);
        }

        .home-adv-banner-2 {
          background: linear-gradient(125deg, #102a43 0%, #0f4c5c 55%, #0b6e4f 100%);
          color: #ffffff;
          box-shadow: 0 14px 32px rgba(16, 42, 67, 0.16);
        }

        .home-adv-banner-live {
          display: grid;
          grid-template-columns: minmax(270px, 38%) minmax(0, 62%);
          align-items: stretch;
          gap: 24px;
          padding: 20px 24px;
          min-height: 248px;
          background: linear-gradient(120deg, #0b3d24 0%, #135334 100%);
          color: #ffffff;
          border: 1px solid #1e7448;
          box-shadow: 0 14px 32px rgba(11, 61, 36, 0.16);
        }

        .home-adv-banner-live-2 {
          background: linear-gradient(120deg, #102a43 0%, #0b5d47 100%);
          border-color: #1b6d5a;
        }

        .home-adv-banner-live .home-adv-copy {
          justify-content: center;
        }

        .home-adv-meta-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .home-adv-counter {
          font-size: 11px;
          font-weight: 700;
          color: rgba(255, 255, 255, 0.72);
        }

        .home-adv-controls-row {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-top: 6px;
        }

        .home-adv-nav {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .home-adv-nav-btn {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.3);
          background: rgba(255, 255, 255, 0.12);
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 150ms ease, transform 150ms ease;
        }

        .home-adv-nav-btn:hover {
          background: rgba(255, 255, 255, 0.26);
          transform: scale(1.05);
        }

        .home-adv-dots {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 6px;
        }

        .home-adv-dot {
          width: 7px;
          height: 7px;
          border-radius: 999px;
          border: 0;
          padding: 0;
          background: rgba(255, 255, 255, 0.35);
          cursor: pointer;
          transition: width 180ms ease, background 180ms ease;
        }

        .home-adv-dot.active {
          width: 24px;
          background: #4ade80;
        }

        .home-adv-media-big {
          width: 100%;
          min-height: 214px;
          max-height: 260px;
          border-radius: 16px;
          overflow: hidden;
          background: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 10px 14px;
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.22);
          text-decoration: none;
        }

        .home-adv-media-big img {
          width: 100%;
          height: 100%;
          max-height: 240px;
          object-fit: contain;
          transition: transform 300ms ease;
          animation: sgAdvFadeIn 280ms ease both;
        }

        .home-adv-media-big:hover img {
          transform: scale(1.03);
        }

        @keyframes sgAdvFadeIn {
          from { opacity: 0.35; transform: scale(0.985); }
          to { opacity: 1; transform: scale(1); }
        }

        .home-adv-copy {
          max-width: 680px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .home-adv-tag {
          display: inline-block;
          width: fit-content;
          font-size: 10.5px;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          padding: 4px 10px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.16);
          border: 1px solid rgba(255, 255, 255, 0.28);
          color: #d1fae5;
        }

        .home-adv-copy h3 {
          margin: 0;
          font-size: clamp(19px, 2.2vw, 26px);
          line-height: 1.2;
          font-weight: 800;
          color: #ffffff;
        }

        .home-adv-copy p {
          margin: 0;
          font-size: 14px;
          line-height: 1.5;
          color: rgba(255, 255, 255, 0.84);
        }

        .home-adv-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          flex-shrink: 0;
        }

        .home-adv-cta {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 12px 20px;
          border-radius: 12px;
          background: #ffffff;
          color: #0b3d24;
          font-size: 13.5px;
          font-weight: 800;
          text-decoration: none;
          width: fit-content;
          transition: transform 160ms ease, background 160ms ease;
        }

        .home-adv-cta:hover {
          transform: translateY(-2px);
          background: #ecfdf5;
        }

        .home-adv-secondary {
          display: inline-flex;
          align-items: center;
          padding: 12px 18px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.35);
          color: #ffffff;
          font-size: 13.5px;
          font-weight: 700;
          text-decoration: none;
        }

        .home-adv-secondary:hover {
          background: rgba(255, 255, 255, 0.12);
        }

        .home-adv-media {
          width: 220px;
          height: 130px;
          border-radius: 14px;
          overflow: hidden;
          background: rgba(255, 255, 255, 0.96);
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 8px;
        }

        .home-adv-media img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        /* ── VERIFIED SUPPLIERS DYNAMIC LOGO MARQUEE ── */
        .verified-logos-marquee {
          overflow: hidden;
          padding: 10px 0 14px;
          mask-image: linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent);
          -webkit-mask-image: linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent);
        }

        .verified-logos-track {
          display: flex;
          align-items: stretch;
          gap: 14px;
          width: max-content;
          animation: sgVerifiedLogosScroll 36s linear infinite;
        }

        .verified-logos-marquee:hover .verified-logos-track {
          animation-play-state: paused;
        }

        @keyframes sgVerifiedLogosScroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }

        .verified-logo-tile {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 228px;
          max-width: 260px;
          padding: 12px 16px;
          border-radius: 14px;
          background: #ffffff;
          border: 1px solid #dce9e0;
          box-shadow: 0 6px 18px rgba(14, 52, 30, 0.05);
          text-decoration: none;
          color: #10241b;
          transition: transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
        }

        .verified-logo-tile:hover {
          transform: translateY(-3px);
          border-color: #16a34a;
          box-shadow: 0 12px 24px rgba(22, 163, 74, 0.12);
        }

        .verified-logo-avatar {
          width: 50px;
          height: 50px;
          border-radius: 11px;
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          color: #15803d;
          font-size: 16px;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          overflow: hidden;
        }

        .verified-logo-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .verified-logo-meta {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .verified-logo-meta strong {
          font-size: 13.5px;
          font-weight: 800;
          color: #10241b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .verified-logo-meta span {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 11.5px;
          font-weight: 600;
          color: #15803d;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        @media (max-width: 1180px) {
          .two-line-featured-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
          .recommended-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 820px) {
          .quick-action-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .two-line-featured-grid,
          .recommended-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .home-adv-banner,
          .home-adv-banner-live {
            display: flex;
            flex-direction: column;
            align-items: stretch;
            padding: 18px;
          }
          .home-adv-media-big {
            min-height: 180px;
            max-height: 220px;
          }
          .strip-arrow {
            display: none;
          }
        }

        @media (max-width: 520px) {
          .quick-action-grid {
            grid-template-columns: 1fr;
          }
        }

        .section-block {
          margin-top: 28px;
          padding: 0 24px;
          min-width: 0;
        }

        .shop-category-section {
          margin-top: 64px;
        }

        .section-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 14px;
        }

        .section-head h2 {
          font-size: 24px;
          letter-spacing: -0.04em;
        }

        .section-head a {
          color: #2b7a40;
          font-weight: 600;
          font-size: 14px;
        }

        .category-strip {
          display: grid;
          grid-template-columns: repeat(10, minmax(0, 1fr));
          gap: 10px;
        }

        .category-pill-card {
          border-radius: 16px;
          padding: 16px 10px 14px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 112px;
          border: 1px solid #e5ede7;
          box-shadow: 0 4px 12px rgba(18, 46, 32, 0.03);
          cursor: pointer;
          overflow: hidden;
          transition:
            transform 180ms ease,
            border-color 180ms ease,
            background-color 180ms ease,
            box-shadow 180ms ease,
            color 180ms ease;
        }

        .category-pill-card.has-cat-image {
          padding: 0 0 12px;
          justify-content: flex-start;
        }

        .category-pill-media {
          width: 100%;
          height: 82px;
          background: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 6px;
          border-bottom: 1px solid #f0f5f1;
          overflow: hidden;
        }

        .category-pill-img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position: center;
          transition: transform 220ms ease;
        }

        .category-pill-card:hover .category-pill-img {
          transform: scale(1.05);
        }

        .category-pill-card.has-cat-image .category-pill-label {
          padding: 0 8px;
        }

        .category-pill-card:hover {
          color: #176d35;
          background: #f5faf6;
          border-color: #b9d5c0;
          box-shadow: 0 12px 24px rgba(31, 111, 53, 0.11);
          transform: translateY(-4px);
        }

        .category-pill-card:active {
          transform: translateY(-1px) scale(0.98);
        }

        .category-pill-card:focus-visible {
          outline: 3px solid rgba(45, 135, 70, 0.28);
          outline-offset: 3px;
        }

        .category-pill-icon {
          width: 34px;
          height: 34px;
          border-radius: 12px;
          background: #f1f6f2;
          color: #2b7440;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: color 180ms ease, background-color 180ms ease, transform 180ms ease;
        }

        .category-pill-card:hover .category-pill-icon {
          color: #fff;
          background: #2b7a40;
          transform: scale(1.08);
        }

        .category-pill-label {
          font-size: 13px;
          font-weight: 500;
          line-height: 1.25;
        }

        .category-pill-card:hover .category-pill-icon {
          color: #fff;
          background: #2b7a40;
          transform: scale(1.08);
        }

        .category-pill-card span:last-child {
          font-size: 13px;
          font-weight: 500;
          line-height: 1.25;
        }

        .city-sellers-section .section-head {
          align-items: flex-end;
        }

        .city-sellers-subtitle {
          margin: 4px 0 0;
          color: #6b7d70;
          font-size: 13px;
        }

        .city-strip-shell {
          position: relative;
        }

        .city-card-strip {
          display: grid;
          grid-auto-flow: column;
          grid-auto-columns: minmax(154px, 1fr);
          gap: 12px;
          overflow-x: auto;
          padding: 2px 2px 10px;
          scroll-snap-type: x mandatory;
          scrollbar-width: thin;
          scrollbar-color: #b9d5c0 transparent;
        }

        .city-scroll-button {
          position: absolute;
          z-index: 3;
          top: calc(50% - 5px);
          width: 42px;
          height: 42px;
          border: 1px solid rgba(25, 78, 42, 0.18);
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.96);
          color: #176d35;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 8px 22px rgba(18, 46, 32, 0.2);
          transform: translateY(-50%);
          transition: transform 160ms ease, background-color 160ms ease, color 160ms ease;
        }

        .city-scroll-button:hover {
          color: #fff;
          background: #238141;
          transform: translateY(-50%) scale(1.07);
        }

        .city-scroll-button:focus-visible {
          outline: 3px solid rgba(45, 135, 70, 0.3);
          outline-offset: 2px;
        }

        .city-scroll-left {
          left: -14px;
        }

        .city-scroll-right {
          right: -14px;
        }

        .city-card {
          position: relative;
          height: 154px;
          overflow: hidden;
          border-radius: 16px;
          border: 1px solid #dfe9e2;
          background-color: #eaf2ec;
          background-repeat: no-repeat;
          background-size: 500% 200%;
          box-shadow: 0 6px 18px rgba(18, 46, 32, 0.08);
          scroll-snap-align: start;
          transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
        }

        .city-card::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, transparent 42%, rgba(4, 18, 10, 0.78) 100%);
        }

        .city-card span {
          position: absolute;
          z-index: 1;
          left: 14px;
          right: 14px;
          bottom: 12px;
          color: #fff;
          font-size: 15px;
          font-weight: 800;
          letter-spacing: -0.01em;
          text-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
        }

        .city-card:hover {
          transform: translateY(-4px);
          border-color: #9fc8aa;
          box-shadow: 0 14px 28px rgba(18, 46, 32, 0.16);
        }

        .city-card:focus-visible {
          outline: 3px solid rgba(45, 135, 70, 0.3);
          outline-offset: 3px;
        }

        .split-section {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
          margin-top: 22px;
          padding: 0 24px;
          min-width: 0;
        }

        .split-panel {
          border-radius: 14px;
          padding: 14px;
          position: relative;
        }

        .split-section .section-head h2 {
          font-size: 18px;
          letter-spacing: -0.02em;
        }

        .split-section .section-head a {
          font-size: 12px;
        }

        .card-grid {
          display: grid;
          grid-auto-rows: 1fr;
          gap: 10px;
        }

        .four-up {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }

        .best-seller-grid {
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          align-items: stretch;
        }

        .six-up {
          grid-template-columns: repeat(6, minmax(0, 1fr));
        }

        .product-card,
        .supplier-card {
          border-radius: 8px;
          overflow: hidden;
        }

        .split-section .supplier-card {
          height: 260px;
          min-height: 260px;
        }

        .split-section .product-card,
        .split-section .supplier-card {
          cursor: pointer;
          transition:
            transform 180ms ease,
            border-color 180ms ease,
            box-shadow 180ms ease;
        }

        .split-section .product-card:hover,
        .split-section .supplier-card:hover {
          border-color: #b9d5c0;
          box-shadow: 0 16px 30px rgba(31, 111, 53, 0.11);
          transform: translateY(-5px);
        }

        .split-section .product-card:active,
        .split-section .supplier-card:active {
          transform: translateY(-1px) scale(0.99);
        }

        .split-section .product-card:focus-visible,
        .split-section .supplier-card:focus-visible {
          outline: 3px solid rgba(45, 135, 70, 0.28);
          outline-offset: 3px;
        }

        .product-card {
          padding: 10px;
          box-sizing: border-box;
        }

        .split-section .product-card {
          display: flex;
          flex-direction: column;
          height: 100%;
          min-height: 320px;
        }

        .split-section .product-media {
          aspect-ratio: 4 / 3;
          min-height: 0;
          flex: 0 0 auto;
          margin-bottom: 12px;
          border-radius: 10px;
        }

        .split-section .product-media .home-product-image {
          width: 100%;
          height: 100%;
          max-height: none;
          object-fit: cover;
        }

        .split-section .product-placeholder {
          width: 62px;
          height: 78px;
          border-radius: 10px;
        }

        .product-media {
          position: relative;
          border-radius: 16px;
          min-height: 160px;
          display: grid;
          place-items: center;
          margin-bottom: 14px;
          overflow: hidden;
          transition: background-color 180ms ease, transform 180ms ease;
        }

        .home-eco-badge {
          position: absolute;
          top: 8px;
          right: 8px;
          z-index: 2;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          border: 1px solid rgba(4,120,87,.18);
          border-radius: 999px;
          padding: 3px 7px;
          background: rgba(236,253,245,.96);
          color: #047857;
          font-size: 9px;
          font-weight: 800;
          line-height: 1;
          box-shadow: 0 2px 8px rgba(4,120,87,.12);
        }

        .home-eco-badge img {
          width: 12px;
          height: 15px;
          border-radius: 2px;
          object-fit: cover;
        }

        .split-section .product-card:hover .product-media {
          transform: scale(1.02);
        }

        .media-0 {
          background: linear-gradient(180deg, #f6f7f6, #eef2ef);
        }

        .media-1 {
          background: linear-gradient(180deg, #f8faf8, #ecefea);
        }

        .media-2 {
          background: linear-gradient(180deg, #f5f7f8, #edf2f2);
        }

        .media-3 {
          background: linear-gradient(180deg, #f8faf5, #edf4ed);
        }

        .product-media img {
          width: auto;
          height: auto;
          max-width: 100%;
          max-height: 146px;
          object-fit: contain;
        }

        .product-media .home-product-image {
          width: 100%;
          height: 146px;
          object-fit: contain;
        }

        .product-media .home-eco-badge img {
          width: 12px;
          height: 15px;
          max-width: 12px;
          max-height: 15px;
        }

        .product-placeholder {
          width: 100%;
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(145deg, #f3f7f4, #e5eee8);
          box-shadow: inset 0 0 0 1px rgba(31, 111, 53, 0.06);
          display: grid;
          place-items: center;
        }

        .product-placeholder::after {
          content: "Image unavailable";
          color: #789083;
          font-size: 11px;
          font-weight: 600;
        }

        .product-info h3 {
          display: -webkit-box;
          min-height: 2.7em;
          margin-bottom: 10px;
          overflow: hidden;
          font-size: 14px;
          font-weight: 700;
          line-height: 1.35;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        .product-price-row {
          display: flex;
          min-width: 0;
          align-items: baseline;
          gap: 5px;
          margin-bottom: 8px;
        }

        .product-unit,
        .product-vendor,
        .product-info .verified-label {
          font-size: 12px;
        }

        .product-unit {
          flex: 0 0 auto;
          color: #60796b;
          font-weight: 500;
        }

        .product-moq {
          margin-bottom: 8px;
        }

        .split-section .product-info {
          display: flex;
          flex: 1 1 auto;
          flex-direction: column;
          min-height: 0;
        }

        .split-section .product-vendor {
          display: -webkit-box;
          min-height: 2.8em;
          overflow: hidden;
          line-height: 1.4;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        .product-price {
          font-size: 14px;
          font-weight: 700;
          color: #173326;
          line-height: 1.3;
          margin: 0;
        }

        .product-price span,
        .verified-label {
          color: #60796b;
          font-size: 13px;
          font-weight: 500;
        }

        .verified-label {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-top: 8px;
        }

        .split-section .product-info .verified-label {
          margin-top: auto;
          padding-top: 10px;
        }

        .verified-label::before {
          content: "";
          width: 8px;
          height: 8px;
          border-radius: 999px;
          background: #22833e;
        }

        .supplier-card {
          position: relative;
          padding: 12px;
          display: grid;
          grid-template-rows: 56px minmax(34px, auto) 18px 1fr auto;
          align-items: start;
          justify-items: center;
          text-align: center;
          gap: 8px;
        }

        .supplier-verified-img {
          position: absolute;
          top: 8px;
          right: 8px;
          width: 34px;
          height: 42px;
          object-fit: cover;
          border-radius: 6px;
          border: 2px solid #fff;
          box-shadow: 0 8px 18px rgba(15, 23, 42, 0.16);
          z-index: 2;
        }

        .supplier-mark {
          width: 56px;
          height: 56px;
          border-radius: 999px;
          display: grid;
          place-items: center;
          font-size: 18px;
          font-weight: 700;
          letter-spacing: -0.05em;
          transition: transform 180ms ease, box-shadow 180ms ease;
        }

        .split-section .supplier-card:hover .supplier-mark {
          transform: scale(1.08);
          box-shadow: 0 10px 20px rgba(31, 111, 53, 0.12);
        }

        .mark-0 {
          background: #edf6ef;
          color: #2f8746;
        }

        .mark-1 {
          background: #eef5f1;
          color: #2f7f4f;
        }

        .mark-2 {
          background: #edf4fb;
          color: #2c74b3;
        }

        .mark-3 {
          background: #faf1e8;
          color: #c07935;
        }

        .supplier-country {
          font-size: 12px;
        }

        .split-section .supplier-card h3 {
          font-size: 13px;
          line-height: 1.2;
        }

        .split-section .supplier-card .verified-label {
          font-size: 12px;
        }

        .supplier-rating {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 700;
          color: #173326;
          margin-top: 4px;
          align-self: end;
          font-size: 12px;
        }

        .stars {
          font-size: 12px;
          color: #2e7f43;
          letter-spacing: 0.08em;
        }

        .carousel-arrow {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          width: 38px;
          height: 38px;
          border-radius: 999px;
          background: #fff;
          border: 1px solid #dfebe3;
          box-shadow: 0 8px 18px rgba(17, 46, 31, 0.12);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: #28483a;
        }

        .carousel-arrow-left {
          left: -12px;
        }

        .carousel-arrow-right {
          right: -12px;
        }

        .compact-gap {
          margin-top: 16px;
        }

        .left-heavy {
          justify-content: flex-start;
        }

        .tag-row {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .tag-chip {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          border: 1px solid #deebe2;
          border-radius: 999px;
          background: #fff;
          color: #264738;
          font-size: 13px;
          cursor: pointer;
          transition:
            color 170ms ease,
            background-color 170ms ease,
            border-color 170ms ease,
            box-shadow 170ms ease,
            transform 170ms ease;
        }

        .tag-chip:hover {
          color: #fff;
          background: #287e40;
          border-color: #287e40;
          box-shadow: 0 8px 18px rgba(31, 111, 53, 0.18);
          transform: translateY(-3px);
        }

        .tag-chip:active {
          transform: translateY(0) scale(0.98);
        }

        .tag-chip:focus-visible {
          outline: 3px solid rgba(45, 135, 70, 0.28);
          outline-offset: 3px;
        }

        .trust-band {
          margin-top: 24px;
          margin-left: 24px;
          margin-right: 24px;
          border-radius: 24px;
          padding: 24px 28px;
          display: grid;
          grid-template-columns: auto 1fr auto;
          gap: 28px;
          align-items: center;
          background: #000000;
          transition: border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease;
        }

        .trust-band:hover {
          border-color: #c5dccb;
          box-shadow: 0 14px 28px rgba(31, 111, 53, 0.09);
          transform: translateY(-2px);
        }

        .trust-points {
          display: flex;
          flex-wrap: wrap;
          gap: 18px;
          justify-content: center;
        }

        .trust-point {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #ffffff;
          font-size: 14px;
          font-weight: 500;
          transition: color 170ms ease, transform 170ms ease;
        }

        .trust-point:hover {
          color: #cccecc;
          transform: translateY(-2px);
        }

        .trust-point svg {
          transition: transform 170ms ease;
        }

        .trust-point:hover svg {
          transform: scale(1.14);
        }

        .trust-certifications p {
          margin: 0 0 10px;
          font-size: 13px;
          color: #ffffff;
          text-align: right;
        }

        .certification-list {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          justify-content: flex-end;
        }

        .certification-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 80px;
          padding: 10px 12px;
          border-radius: 999px;
          background: #fff;
          border: 1px solid #d8e5dc;
          font-size: 13px;
          font-weight: 700;
          color: #1d3a2c;
          transition:
            color 170ms ease,
            background-color 170ms ease,
            border-color 170ms ease,
            box-shadow 170ms ease,
            transform 170ms ease;
        }

        .certification-badge:hover {
          color: #176d35;
          background: #f1f8f3;
          border-color: #b9d5c0;
          box-shadow: 0 7px 15px rgba(31, 111, 53, 0.1);
          transform: translateY(-2px);
        }

        .featured-products-section {
          margin-top: 28px;
          margin-bottom: 24px;
        }

        .featured-products-section .section-head a {
          transition: color 170ms ease, transform 170ms ease;
        }

        .featured-products-section .section-head a:hover {
          color: #176d35;
          text-decoration: underline;
          text-underline-offset: 4px;
          transform: translateX(-3px);
        }

        .featured-products-section .product-card {
          display: flex;
          height: 100%;
          flex-direction: column;
          cursor: pointer;
          transition: transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
        }

        .featured-products-section .product-info {
          display: flex;
          flex: 1 1 auto;
          flex-direction: column;
        }

        .featured-products-section .product-vendor {
          display: -webkit-box;
          min-height: 2.8em;
          overflow: hidden;
          line-height: 1.4;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        .featured-products-section .verified-label {
          margin-top: auto;
          padding-top: 10px;
        }

        .featured-products-section .product-card:hover {
          border-color: #b9d5c0;
          box-shadow: 0 16px 30px rgba(31, 111, 53, 0.11);
          transform: translateY(-5px);
        }

        .featured-products-section .product-card:active {
          transform: translateY(-1px) scale(0.99);
        }

        .featured-products-section .product-card:focus-visible {
          outline: 3px solid rgba(45, 135, 70, 0.28);
          outline-offset: 3px;
        }

        .featured-products-section .product-card:hover .product-media {
          transform: scale(1.02);
        }

        .compact-product-card .product-media {
          min-height: 134px;
        }

        @media (max-width: 1220px) {
          .menu-categories-button {
            width: 220px;
            min-width: 220px;
          }

          .hero-composition {
            grid-template-columns: 220px minmax(0, 1fr);
            grid-template-rows: auto;
          }

          .ad-card {
            grid-column: 2;
            grid-row: 3;
            height: 330px;
            min-height: 330px;
            max-height: 330px;
            margin-top: 4px;
          }

          .quick-action-grid {
            grid-column: 2;
            grid-row: 2;
          }

          .category-strip {
            grid-template-columns: repeat(5, minmax(0, 1fr));
          }

          .four-up {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .six-up {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .trust-band {
            grid-template-columns: 1fr;
            justify-items: start;
          }

          .trust-points,
          .certification-list {
            justify-content: flex-start;
          }

          .trust-certifications p {
            text-align: left;
          }
        }

        @media (max-width: 980px) {
          .shop-category-section {
            margin-top: 40px;
          }

          .market-shell {
            padding: 0 0 40px;
          }

          .market-header {
            width: 100%;
            max-width: 100vw;
            box-sizing: border-box;
          }

          .header-main {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 12px;
            width: 100%;
            max-width: 100%;
          }

          .brand-lockup {
            order: 1;
            flex: 1 1 auto;
            max-width: calc(100% - 154px);
          }

          .brand-lockup img {
            width: min(156px, 48vw);
          }

          .search-bar {
            order: 3;
            flex: 1 0 100%;
            width: 100%;
            max-width: calc(100vw - 48px);
            min-width: 0;
            box-sizing: border-box;
            grid-template-columns: auto minmax(0, 1fr) auto;
            min-height: 44px;
          }

          .search-category-control {
            display: none;
          }

          .account-actions {
            order: 2;
            flex: 0 0 auto;
            justify-content: flex-end;
            gap: 0;
          }

          .mobile-menu-slot {
            order: 2;
            display: flex;
            flex: 0 0 auto;
            justify-content: flex-end;
          }

          .mobile-auth-link {
            display: inline-flex;
          }

          .join-button,
          .sign-in-link {
            display: none;
          }

          .mobile-menu-toggle {
            display: inline-flex;
            align-items: center;
            justify-content: center;
          }

          .menu-row {
            display: none;
          }

          .menu-row-open {
            display: grid;
            justify-items: stretch;
            gap: 8px;
            padding: 10px 0 12px;
          }

          .menu-categories-button {
            width: 100%;
            min-width: 0;
          }

          .menu-tabs {
            display: grid;
            gap: 4px;
            min-height: 0;
            padding-left: 0;
            width: 100%;
          }

          .menu-tab {
            width: 100%;
            border-radius: 10px;
          }

          .menu-tab::after {
            display: none;
          }

          .mobile-menu-auth {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
            padding: 4px 0 0;
          }

          .mobile-menu-auth-primary:last-child,
          .mobile-menu-auth-secondary:last-child {
            grid-column: 1 / -1;
          }

          .hero-composition {
            grid-template-columns: 1fr;
            grid-template-rows: auto;
            padding: 0 14px;
            margin-top: 14px;
          }

          .sidebar-card,
          .ad-card {
            grid-column: auto;
            grid-row: auto;
            order: 2;
          }

          .sidebar-card {
            display: none;
          }

          .hero-stack {
            order: 1;
            grid-column: auto;
            grid-row: auto;
            height: auto;
          }

          .quick-action-grid {
            grid-column: auto;
            grid-row: auto;
            order: 1;
          }

          .hero-banner {
            grid-template-columns: 1fr;
            padding: 24px 20px 18px;
            height: 500px;
            min-height: 500px;
          }

          .hero-visual {
            min-height: 210px;
          }

          .quick-action-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .split-section {
            grid-template-columns: 1fr;
            padding: 0 14px;
          }

          .section-block {
            padding: 0 14px;
          }

          .trust-band {
            margin-left: 14px;
            margin-right: 14px;
          }
        }

        @media (max-width: 720px) {
          .market-header {
            padding: 14px 14px 0;
            width: 100%;
            max-width: 100vw;
            box-sizing: border-box;
          }

          .utility-bar {
            display: none;
          }

          .brand-lockup img {
            width: min(156px, 48vw);
          }

          .header-main {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 12px;
            width: 100%;
            max-width: 100%;
            padding-bottom: 12px;
          }

          .brand-lockup {
            order: 1;
            flex: 1 1 auto;
            max-width: calc(100% - 54px);
          }

          .search-bar {
            order: 3;
            flex: 1 0 100%;
            width: 100%;
            max-width: calc(100vw - 28px);
            min-width: 0;
            box-sizing: border-box;
            grid-template-columns: auto minmax(0, 1fr) auto;
            min-height: 44px;
            border-radius: 14px;
          }

          .search-bar svg {
            margin-left: 12px;
          }

          .search-bar input {
            padding: 0 10px;
            font-size: 14px;
          }

          .search-button {
            min-width: 46px;
            min-height: 44px;
          }

          .search-button svg {
            margin-left: 0;
          }

          .hero-banner {
            padding: 22px 16px 18px;
            border-radius: 18px;
            height: 440px;
            min-height: 440px;
          }

          .hero-ad-slide {
            padding: 24px 20px 30px;
          }

          .hero-ad-title {
            max-width: 90%;
          }

          .hero-copy h1 {
            font-size: clamp(30px, 8.5vw, 34px);
            line-height: 1.03;
            letter-spacing: -0.02em;
          }

          .hero-text {
            max-width: 100%;
            font-size: 14px;
          }

          .hero-visual {
            min-height: 180px;
            transform: scale(0.92);
            transform-origin: center top;
          }

          .search-category-control {
            display: none;
          }

          .account-actions {
            order: 2;
            flex: 0 0 auto;
            gap: 0;
          }

          .join-button,
          .sign-in-link {
            display: none;
          }

          .mobile-menu-toggle {
            width: 42px;
            height: 42px;
            border-radius: 14px;
          }

          .menu-row {
            border-top: 1px solid #edf2ee;
            margin-top: 2px;
          }

          .menu-categories-button {
            width: 100%;
            min-width: 0;
            height: 44px;
            border-radius: 0;
            padding: 0 14px;
            font-size: 14px;
          }

          .menu-tab {
            width: 100%;
            height: 42px;
            padding: 0 14px;
            font-size: 14px;
            border-radius: 10px;
          }

          .menu-tab::after {
            display: none;
          }

          .hero-buttons {
            flex-direction: column;
            align-items: stretch;
          }

          .quick-action-grid,
          .category-strip,
          .four-up,
          .six-up {
            grid-template-columns: 1fr;
          }

          .sidebar-link {
            padding: 0 16px;
            min-height: 34px;
            font-size: 11px;
          }

          .sidebar-cta {
            padding: 20px 16px;
            font-size: 14px;
            min-height: auto;
          }

          .quick-action-card {
            min-height: auto;
          }

          .section-head {
            align-items: flex-start;
            flex-direction: column;
          }

          .section-head h2 {
            font-size: 24px;
          }

          .carousel-arrow {
            display: none;
          }
        }
      `}</style>
    </main>
  );
}
