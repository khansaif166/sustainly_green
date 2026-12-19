import { cache } from "react";
import type { Metadata } from "next";
import {
  fetchActiveCategories,
  fetchApprovedProducts,
  fetchApprovedVendors,
  fetchPublishedBlogs,
} from "@/lib/supabasePublic";
import { getSiteUrl, SITE_NAME, SITE_DESCRIPTION } from "@/lib/site";
import { hasPublicPrice, isPriceOnRequest, priceUnitSuffix } from "@/lib/productPricing";
import HomeClient, {
  type BlogCard,
  type CategoryItem,
  type ProductCard,
  type SupplierCard,
} from "./HomeClient";

export const revalidate = 900;

const title = "India's B2B Sustainability Marketplace";
const description = SITE_DESCRIPTION;
const canonical = getSiteUrl();

export const metadata: Metadata = {
  title: { absolute: `${title} | ${SITE_NAME}` },
  description,
  alternates: { canonical },
  openGraph: {
    type: "website",
    title: `${title} | ${SITE_NAME}`,
    description,
    url: canonical,
    siteName: SITE_NAME,
    images: [{ url: "/logo.png", alt: SITE_NAME }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} | ${SITE_NAME}`,
    description,
    images: ["/logo.png"],
  },
};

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

function mapProductToCard(
  product: Awaited<ReturnType<typeof fetchApprovedProducts>>[number],
  index: number,
  vendorMap: Map<string, { city?: string; state?: string }>,
): ProductCard {
  const amount = product.price;
  const currency = product.currency;
  const price =
    amount !== undefined && hasPublicPrice(amount, product.priceType)
      ? (currency === "INR"
          ? `₹${amount.toLocaleString("en-IN")}`
          : `${currency} ${amount.toLocaleString()}`) +
        priceUnitSuffix(product.priceUnit)
      : isPriceOnRequest(product.priceType)
        ? ""
        : "Price on request";
  const vendorMeta = vendorMap.get(product.vendorId);
  return {
    id: product.id,
    title: product.title || `Product ${index + 1}`,
    price,
    minimumOrder: product.moq && product.moq > 0 ? String(product.moq) : undefined,
    vendor: product.vendorName,
    image: product.images[0] || undefined,
    ecoVerified: product.ecoVerified,
    categoryName: product.categoryName,
    vendorCity: vendorMeta?.city,
    vendorState: vendorMeta?.state,
  };
}

const getHomepageData = cache(async () => {
  let initialCategories: CategoryItem[] = sidebarCategories;
  try {
    const categories = await fetchActiveCategories("all");

    if (categories.length > 0) {
      initialCategories = categories.map((item, index) => ({
        id: item.id,
        slug: item.slug,
        name: item.name,
        icon: categoryIcon(item, index),
        imageUrl: item.imageUrl,
      }));
    }
  } catch {}

  let initialFeaturedSuppliers: SupplierCard[] = staticSuppliers;
  const vendorGeoMap = new Map<string, { city?: string; state?: string }>();
  try {
    const vendors = await fetchApprovedVendors(1000);

    if (vendors.length > 0) {
      for (const v of vendors) {
        vendorGeoMap.set(v.id, { city: v.city, state: v.state });
      }
      initialFeaturedSuppliers = vendors.map((vendor, index) => {
        const companyName = vendor.companyName || `Supplier ${index + 1}`;
        return {
          id: vendor.id,
          slug: vendor.slug,
          name: companyName,
          country: vendor.country || vendor.location || "India",
          state: vendor.state || vendor.city || undefined,
          subcategories: vendor.subCategories,
          rating: vendor.isUnclaimed ? "Listed" : "4.8",
          mark: vendor.logoText,
          badge: vendor.isUnclaimed ? "Unclaimed" : "Claimed",
          isUnclaimed: vendor.isUnclaimed,
          listingVerified: vendor.listingVerified,
          listingBadgeType: vendor.listingBadgeType,
          publicContact: vendor.publicContact,
          claim_status: (vendor as any).claim_status || (vendor.isUnclaimed ? "UNCLAIMED" : "CLAIMED"),
          logoUrl: vendor.logoUrl,
        };
      });
    }
  } catch {}

  let initialNewProducts: ProductCard[] = staticProducts;
  let initialFeaturedProducts: ProductCard[] = [
    ...staticFeaturedProducts,
    ...staticProducts,
  ].slice(0, 10);
  let initialNearYouProducts: ProductCard[] = staticFeaturedProducts.slice(0, 6);
  let initialRecommendedProducts: ProductCard[] = staticFeaturedProducts.slice(0, 6);
  try {
    const [latestProducts, flaggedFeatured] = await Promise.all([
      fetchApprovedProducts({ listingType: "Product", limit: 36 }),
      fetchApprovedProducts({ listingType: "Product", featured: true, limit: 12 }).catch(() => []),
    ]);

    if (latestProducts.length > 0) {
      const latestCards = latestProducts.map((p, i) => mapProductToCard(p, i, vendorGeoMap));
      const featuredCardsRaw = flaggedFeatured.map((p, i) => mapProductToCard(p, i, vendorGeoMap));

      // 1) New Products (1 line — newest products)
      initialNewProducts = latestCards.slice(0, 8);

      // 2) Featured Products (2 lines — up to 10 cards: flagged featured first, padded with latest)
      const featuredIds = new Set(featuredCardsRaw.map((p) => p.id));
      const paddedFeatured = [
        ...featuredCardsRaw,
        ...latestCards.filter((p) => !featuredIds.has(p.id)),
      ];
      initialFeaturedProducts = paddedFeatured.slice(0, 10);

      // 3) Near You Products (initial fallback before client detects/selects location)
      const withLocation = latestCards.filter((p) => p.vendorCity || p.vendorState);
      initialNearYouProducts = (withLocation.length >= 4 ? withLocation : latestCards).slice(0, 8);

      // 4) Recommended Products (eco-verified first, then diverse remaining listings)
      const ecoFirst = latestCards.filter((p) => p.ecoVerified);
      const ecoIds = new Set(ecoFirst.map((p) => p.id));
      const remaining = latestCards.filter((p) => !ecoIds.has(p.id));
      initialRecommendedProducts = [...ecoFirst, ...remaining].slice(0, 8);
    }
  } catch {}

  let initialLatestBlogs: BlogCard[] = [];
  try {
    const blogs = await fetchPublishedBlogs({ limit: 3 });
    initialLatestBlogs = blogs.map((blog) => {
      const text = blog.content.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
      const excerpt = blog.excerpt || text;
      return {
        id: blog.id,
        slug: blog.slug,
        title: blog.title,
        excerpt: excerpt.length > 150 ? `${excerpt.slice(0, 149).trimEnd()}…` : excerpt,
        image: blog.image,
        createdAt: blog.createdAt,
      };
    });
  } catch {}

  return {
    initialCategories,
    initialNewProducts,
    initialFeaturedProducts,
    initialNearYouProducts,
    initialRecommendedProducts,
    initialFeaturedSuppliers,
    initialLatestBlogs,
  };
});

export default async function HomePage() {
  const {
    initialCategories,
    initialNewProducts,
    initialFeaturedProducts,
    initialNearYouProducts,
    initialRecommendedProducts,
    initialFeaturedSuppliers,
    initialLatestBlogs,
  } = await getHomepageData();

  return (
    <HomeClient
      initialCategories={initialCategories}
      initialBestSellers={initialNewProducts}
      initialFeaturedProducts={initialFeaturedProducts}
      initialNearYouProducts={initialNearYouProducts}
      initialRecommendedProducts={initialRecommendedProducts}
      initialFeaturedSuppliers={initialFeaturedSuppliers}
      initialLatestBlogs={initialLatestBlogs}
    />
  );
}
