export type PricingButtonVariant = "primary" | "secondary" | "dark";

export type PricingPlan = {
  id: string;
  title: string;
  prices: {
    quarterly: string;
    biannually: string;
    annually: string;
  };
  /** Optional fixed subtitle (e.g. "Forever Free"). When blank, uses billing cycle subtitle. */
  customSubtitle?: string;
  bestFor: string;
  ctaText: string;
  ctaHref: string;
  buttonVariant: PricingButtonVariant;
  isPopular?: boolean;
  popularLabel?: string;
};

/** Cell value: "check" renders a green checkmark, "minus" renders a grey dash, any other string renders text. */
export type PricingFeatureRow = {
  id: string;
  label: string;
  values: [string, string, string, string];
};

export type PricingFeatureGroup = {
  id: string;
  title: string;
  rows: PricingFeatureRow[];
};

export type PricingPopupConfig = {
  enabled: boolean;
  heading: string;
  highlight: string;
  ctaText: string;
  ctaHref: string;
};

export type PricingConfig = {
  heroTitle: string;
  sectionTitle: string;
  billingLabels: {
    quarterly: string;
    biannually: string;
    annually: string;
  };
  billingSubtitles: {
    quarterly: string;
    biannually: string;
    annually: string;
  };
  plans: [PricingPlan, PricingPlan, PricingPlan, PricingPlan];
  featureGroups: PricingFeatureGroup[];
  popup: PricingPopupConfig;
};

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  heroTitle: "The green marketplace built for you.",
  sectionTitle: "Choose your growth plan",
  billingLabels: {
    quarterly: "Quarterly",
    biannually: "Bi-Annually",
    annually: "Annually (Save 20%)",
  },
  billingSubtitles: {
    quarterly: "per quarter",
    biannually: "per bi-annual",
    annually: "per year",
  },
  plans: [
    {
      id: "community",
      title: "Community",
      prices: { quarterly: "Free", biannually: "Free", annually: "Free" },
      customSubtitle: "Forever Free",
      bestFor: "New brands & discovery",
      ctaText: "Register Profile",
      ctaHref: "/register?role=VENDOR",
      buttonVariant: "primary",
      isPopular: false,
      popularLabel: "MOST POPULAR",
    },
    {
      id: "verified",
      title: "Verified",
      prices: { quarterly: "₹2,400", biannually: "₹4,400", annually: "₹8,000" },
      customSubtitle: "",
      bestFor: "SMEs needing credibility",
      ctaText: "Get Verified",
      ctaHref: "/contact?plan=verified",
      buttonVariant: "primary",
      isPopular: false,
      popularLabel: "MOST POPULAR",
    },
    {
      id: "growth",
      title: "Growth",
      prices: { quarterly: "₹4,200", biannually: "₹8,000", annually: "₹15,000" },
      customSubtitle: "",
      bestFor: "Active B2B suppliers",
      ctaText: "Grow Your Reach",
      ctaHref: "/contact?plan=growth",
      buttonVariant: "primary",
      isPopular: true,
      popularLabel: "MOST POPULAR",
    },
    {
      id: "impact",
      title: "Impact Partner",
      prices: { quarterly: "₹10,000", biannually: "₹18,000", annually: "₹35,000" },
      customSubtitle: "",
      bestFor: "Established organizations",
      ctaText: "Become a Partner",
      ctaHref: "/contact?plan=impact-partner",
      buttonVariant: "primary",
      isPopular: false,
      popularLabel: "MOST POPULAR",
    },
  ],
  featureGroups: [
    {
      id: "visibility-trust",
      title: "Visibility & Trust",
      rows: [
        { id: "r1", label: "Search Ranking", values: ["Standard", "Featured", "Featured", "Premium placement"] },
        { id: "r2", label: "Trust Badge", values: ["minus", "Supplier Verified", "Supplier & Eco Verified", "Supplier & Eco Verified"] },
        { id: "r3", label: "Directory Listing", values: ["Basic", "Rich", "Rich", "Rich"] },
        { id: "r4", label: "Profile Type", values: ["Self-managed", "Claimed + Verified", "Claimed + Enhanced", "Premium Partner Profile"] },
        { id: "r5", label: "Homepage Spotlight", values: ["No", "No", "Limited rotation", "Included rotation"] },
        { id: "r6", label: "Buyer Recommendations", values: ["No", "Standard", "Priority", "Priority"] },
      ],
    },
    {
      id: "profile-content",
      title: "Profile & Content",
      rows: [
        { id: "r7", label: "Digital Profile", values: ["check", "check", "check", "check"] },
        { id: "r8", label: "Company Bio", values: ["Standard, source-based", "Vendor-written, up to 500 words", "Rich branded overview", "Full story + sustainability narrative"] },
        { id: "r9", label: "Photo & Video Gallery", values: ["Logo + 3 images", "Logo + 8 images", "Logo + 15 images + 1 video", "Gallery + video + downloadable assets"] },
        { id: "r10", label: "Business Info", values: ["check", "check", "check", "check"] },
        { id: "r11", label: "Trade Details", values: ["check", "check", "check", "check"] },
        { id: "r12", label: "Sustainability Claims", values: ["check", "check", "check", "check"] },
        { id: "r13", label: "Certifications Shown", values: ["check", "check", "check", "check"] },
      ],
    },
    {
      id: "leads-growth",
      title: "Leads & Growth",
      rows: [
        { id: "r14", label: "Product Listings", values: ["Unlimited", "Unlimited", "Unlimited", "Unlimited"] },
        { id: "r15", label: "RFQ & Enquiries", values: ["check", "check", "check", "check"] },
        { id: "r16", label: "Performance Analytics", values: ["check", "check", "check", "check"] },
      ],
    },
    {
      id: "support-team",
      title: "Support & Team",
      rows: [
        { id: "r17", label: "Customer Support", values: ["Email", "Priority email", "Priority Email & Call", "Account manager / quarterly review"] },
        { id: "r18", label: "Renewal Alerts", values: ["check", "check", "check", "check"] },
        { id: "r19", label: "Team Seats", values: ["1 admin", "2 users", "3 users", "10 users"] },
      ],
    },
    {
      id: "premium-esg",
      title: "Premium ESG Add-ons",
      rows: [
        { id: "r20", label: "ESG Advisory", values: ["minus", "minus", "minus", "check"] },
        { id: "r21", label: "Certification Help", values: ["minus", "minus", "check", "check"] },
      ],
    },
  ],
  popup: {
    enabled: true,
    heading: "New to Sustainly Green?",
    highlight: "Talk to our experts",
    ctaText: "Schedule a free demo",
    ctaHref: "/contact",
  },
};

function str(val: unknown, fallback: string): string {
  return typeof val === "string" && val.trim() ? val.trim() : fallback;
}

function rawStr(val: unknown, fallback: string): string {
  return typeof val === "string" ? val.trim() : fallback;
}

function variant(val: unknown, fallback: PricingButtonVariant): PricingButtonVariant {
  if (val === "primary" || val === "secondary" || val === "dark") return val;
  return fallback;
}

export function normalizePricingConfig(input: unknown): PricingConfig {
  if (!input || typeof input !== "object") {
    return structuredClone(DEFAULT_PRICING_CONFIG);
  }
  const src = input as Partial<PricingConfig>;
  const rawPlans = Array.isArray(src.plans) ? src.plans : [];

  const plans = DEFAULT_PRICING_CONFIG.plans.map((defPlan, idx) => {
    const incoming = rawPlans[idx] as Partial<PricingPlan> | undefined;
    return {
      id: str(incoming?.id, defPlan.id),
      title: str(incoming?.title, defPlan.title),
      prices: {
        quarterly: str(incoming?.prices?.quarterly, defPlan.prices.quarterly),
        biannually: str(incoming?.prices?.biannually, defPlan.prices.biannually),
        annually: str(incoming?.prices?.annually, defPlan.prices.annually),
      },
      customSubtitle: rawStr(incoming?.customSubtitle, defPlan.customSubtitle || ""),
      bestFor: str(incoming?.bestFor, defPlan.bestFor),
      ctaText: str(incoming?.ctaText, defPlan.ctaText),
      ctaHref: str(incoming?.ctaHref, defPlan.ctaHref),
      buttonVariant: variant(incoming?.buttonVariant, defPlan.buttonVariant),
      isPopular: typeof incoming?.isPopular === "boolean" ? incoming.isPopular : Boolean(defPlan.isPopular),
      popularLabel: str(incoming?.popularLabel, defPlan.popularLabel || "MOST POPULAR"),
    };
  }) as [PricingPlan, PricingPlan, PricingPlan, PricingPlan];

  const rawGroups = Array.isArray(src.featureGroups) ? src.featureGroups : null;
  const featureGroups: PricingFeatureGroup[] =
    rawGroups && rawGroups.length > 0
      ? rawGroups.map((g, gIdx) => {
          const group = g as Partial<PricingFeatureGroup>;
          const rawRows = Array.isArray(group?.rows) ? group.rows : [];
          return {
            id: str(group?.id, `group-${gIdx + 1}`),
            title: str(group?.title, `Section ${gIdx + 1}`),
            rows: rawRows.map((r, rIdx) => {
              const row = r as Partial<PricingFeatureRow>;
              const vals = Array.isArray(row?.values) ? row.values : [];
              return {
                id: str(row?.id, `row-${gIdx + 1}-${rIdx + 1}`),
                label: str(row?.label, `Feature ${rIdx + 1}`),
                values: [
                  rawStr(vals[0], "minus"),
                  rawStr(vals[1], "minus"),
                  rawStr(vals[2], "minus"),
                  rawStr(vals[3], "minus"),
                ] as [string, string, string, string],
              };
            }),
          };
        })
      : structuredClone(DEFAULT_PRICING_CONFIG.featureGroups);

  const popupIn = src.popup as Partial<PricingPopupConfig> | undefined;

  return {
    heroTitle: str(src.heroTitle, DEFAULT_PRICING_CONFIG.heroTitle),
    sectionTitle: str(src.sectionTitle, DEFAULT_PRICING_CONFIG.sectionTitle),
    billingLabels: {
      quarterly: str(src.billingLabels?.quarterly, DEFAULT_PRICING_CONFIG.billingLabels.quarterly),
      biannually: str(src.billingLabels?.biannually, DEFAULT_PRICING_CONFIG.billingLabels.biannually),
      annually: str(src.billingLabels?.annually, DEFAULT_PRICING_CONFIG.billingLabels.annually),
    },
    billingSubtitles: {
      quarterly: str(src.billingSubtitles?.quarterly, DEFAULT_PRICING_CONFIG.billingSubtitles.quarterly),
      biannually: str(src.billingSubtitles?.biannually, DEFAULT_PRICING_CONFIG.billingSubtitles.biannually),
      annually: str(src.billingSubtitles?.annually, DEFAULT_PRICING_CONFIG.billingSubtitles.annually),
    },
    plans,
    featureGroups,
    popup: {
      enabled: typeof popupIn?.enabled === "boolean" ? popupIn.enabled : DEFAULT_PRICING_CONFIG.popup.enabled,
      heading: str(popupIn?.heading, DEFAULT_PRICING_CONFIG.popup.heading),
      highlight: str(popupIn?.highlight, DEFAULT_PRICING_CONFIG.popup.highlight),
      ctaText: str(popupIn?.ctaText, DEFAULT_PRICING_CONFIG.popup.ctaText),
      ctaHref: str(popupIn?.ctaHref, DEFAULT_PRICING_CONFIG.popup.ctaHref),
    },
  };
}
