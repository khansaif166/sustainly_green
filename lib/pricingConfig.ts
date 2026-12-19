export type PricingBadgeVariant = "none" | "teal" | "navy";

export type PricingPlan = {
  id: string;
  name: string;
  badge: string;
  badgeVariant: PricingBadgeVariant;
  highlight: boolean;
  annualPrice: string;
  monthlyEq: string;
  periodNote: string;
  audience: string;
  ctaText: string;
  ctaHref: string;
  isContact: boolean;
  prefix: string;
  features: string[];
};

/** Cell value: "check" renders a green checkmark, "minus" renders a dash, any other string renders bold text. */
export type PricingComparisonRow = {
  id: string;
  label: string;
  values: [string, string, string, string, string];
};

export type PricingComparisonGroup = {
  id: string;
  title: string;
  rows: PricingComparisonRow[];
};

export type PricingAdOption = {
  duration: string;
  price: string;
};

export type PricingAdItem = {
  id: string;
  name: string;
  label: "Promoted" | "Sponsored";
  options: PricingAdOption[];
  ctaHref: string;
};

export type PricingVerificationItem = {
  id: string;
  name: string;
  badge: string;
  price: string;
  desc: string;
  ctaHref: string;
};

export type PricingServiceItem = {
  id: string;
  name: string;
  price: string;
  ctaHref: string;
};

export type PricingWhyRow = {
  id: string;
  capability: string;
  sustainlyGreen: string;
  conventional: string;
};

export type PricingFaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type PricingPopupConfig = {
  enabled: boolean;
  heading: string;
  highlight: string;
  ctaText: string;
  ctaHref: string;
};

export type PricingConfig = {
  version: 2;
  hero: {
    badgeText: string;
    title: string;
    subtitle: string;
    highlights: string[];
    primaryCtaText: string;
    primaryCtaHref: string;
    secondaryCtaText: string;
    secondaryCtaHref: string;
  };
  plansSection: {
    heading: string;
    subheading: string;
    annualTabLabel: string;
    monthlyTabLabel: string;
    billingDisclaimer: string;
    transparencyNotice: string;
  };
  plans: [PricingPlan, PricingPlan, PricingPlan, PricingPlan, PricingPlan];
  comparisonSection: {
    heading: string;
    subheading: string;
    groups: PricingComparisonGroup[];
  };
  adsSection: {
    eyebrow: string;
    heading: string;
    subheading: string;
    items: PricingAdItem[];
  };
  verificationSection: {
    eyebrow: string;
    heading: string;
    subheading: string;
    items: PricingVerificationItem[];
  };
  servicesSection: {
    heading: string;
    subheading: string;
    items: PricingServiceItem[];
  };
  whySection: {
    heading: string;
    subheading: string;
    rows: PricingWhyRow[];
  };
  faqSection: {
    heading: string;
    subheading: string;
    items: PricingFaqItem[];
  };
  finalCta: {
    heading: string;
    subheading: string;
    primaryCtaText: string;
    primaryCtaHref: string;
    secondaryCtaText: string;
    secondaryCtaHref: string;
    trustItems: string[];
  };
  popup: PricingPopupConfig;
};

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  version: 2,
  hero: {
    badgeText: "Business Discovery • Sustainable Sourcing • B2B Growth",
    title: "Grow Your Business. Get Discovered. Make an Impact.",
    subtitle:
      "Everything your business needs to get discovered, showcase products, reach buyers and build credibility — all in one sustainability-focused business platform.",
    highlights: [
      "Unlimited standard product listings",
      "Zero transaction commission",
      "Business discovery & local visibility",
      "Buyer enquiries & RFQ opportunities",
      "Affordable plans for every business size in India (INR ₹)",
    ],
    primaryCtaText: "Get Started Free",
    primaryCtaHref: "/register?role=VENDOR&plan=community",
    secondaryCtaText: "Compare Plans",
    secondaryCtaHref: "#comparison",
  },
  plansSection: {
    heading: "Transparent plans for every stage of growth",
    subheading:
      "Start free with unlimited standard product listings and upgrade when you need enhanced visibility, analytics, or promotional credits.",
    annualTabLabel: "Annual Billing",
    monthlyTabLabel: "Monthly Equivalent",
    billingDisclaimer:
      "Billed annually in INR (₹), excluding applicable GST. Monthly equivalent is shown for comparison only; monthly checkout is not implied.",
    transparencyNotice:
      "All prices exclude applicable GST. Paid promotional placements are clearly distinguished from organic search results. Paid membership provides enhanced tools and visibility opportunities, and does not guarantee buyer leads or sales.",
  },
  plans: [
    {
      id: "community",
      name: "Community",
      badge: "",
      badgeVariant: "none",
      highlight: false,
      annualPrice: "FREE FOREVER",
      monthlyEq: "FREE FOREVER",
      periodNote: "No credit card required",
      audience: "Startups, small businesses and emerging sustainable suppliers.",
      ctaText: "Start Free",
      ctaHref: "/register?role=VENDOR&plan=community",
      isContact: false,
      prefix: "",
      features: [
        "Unlimited standard product and service listings",
        "Business profile",
        "Category and subcategory placement",
        "Standard search discoverability",
        "Business location and map integration",
        "Website and social media links",
        "Buyer enquiries",
        "RFQ reception",
        "Basic vendor dashboard",
        "Basic analytics",
        "Standard product catalogue",
        "Customer reviews and responses",
      ],
    },
    {
      id: "professional",
      name: "Professional",
      badge: "",
      badgeVariant: "none",
      highlight: false,
      annualPrice: "₹3,999/year",
      monthlyEq: "₹333/month eq.",
      periodNote: "Billed annually, excl. GST",
      audience: "Small businesses, MSMEs and growing suppliers.",
      ctaText: "Choose Professional",
      ctaHref: "/register?role=VENDOR&plan=professional",
      isContact: false,
      prefix: "Everything in Community, plus:",
      features: [
        "Enhanced business profile",
        "Enhanced product catalogue presentation",
        "Advanced product specifications",
        "SEO-friendly product pages",
        "Additional photos and videos",
        "Enhanced profile analytics",
        "Lead tracking dashboard",
        "Enquiry management",
        "Business profile performance insights",
        "2 promotional credits annually",
        "Priority support",
      ],
    },
    {
      id: "growth",
      name: "Growth",
      badge: "MOST POPULAR",
      badgeVariant: "teal",
      highlight: true,
      annualPrice: "₹8,999/year",
      monthlyEq: "₹750/month eq.",
      periodNote: "Billed annually, excl. GST",
      audience: "Manufacturers, recyclers, distributors and established suppliers.",
      ctaText: "Choose Growth",
      ctaHref: "/register?role=VENDOR&plan=growth",
      isContact: false,
      prefix: "Everything in Professional, plus:",
      features: [
        "Enhanced category search visibility",
        "Featured supplier opportunities",
        "10 featured product promotional credits annually",
        "Advanced product analytics",
        "Competitor visibility insights",
        "RFQ matching notifications",
        "Up to 5 business contacts",
        "Advanced lead management",
        "Regional visibility insights",
        "Promotional campaign credits",
        "Product performance reports",
        "Priority support",
      ],
    },
    {
      id: "impact",
      name: "Impact Partner",
      badge: "PREMIUM MEMBERSHIP",
      badgeVariant: "navy",
      highlight: false,
      annualPrice: "₹17,999/year",
      monthlyEq: "₹1,500/month eq.",
      periodNote: "Billed annually, excl. GST",
      audience: "Established sustainable manufacturers, exporters and premium businesses.",
      ctaText: "Become an Impact Partner",
      ctaHref: "/register?role=VENDOR&plan=impact-partner",
      isContact: false,
      prefix: "Everything in Growth, plus:",
      features: [
        "Premium supplier storefront",
        "Priority category visibility opportunities",
        "30 featured product promotional credits annually",
        "Premium product placement opportunities",
        "Advanced business intelligence",
        "Up to 10 team members",
        "Multi-location profile support (up to 5 locations)",
        "Priority RFQ alerts",
        "Campaign management assistance",
        "Dedicated account support",
        "Impact Partner recognition, subject to eligibility",
      ],
    },
    {
      id: "enterprise",
      name: "Enterprise",
      badge: "",
      badgeVariant: "none",
      highlight: false,
      annualPrice: "Starting ₹49,999/year",
      monthlyEq: "Custom annual billing",
      periodNote: "Excl. GST • Custom SLA",
      audience: "Large enterprises, groups and multi-location businesses.",
      ctaText: "Contact Enterprise Sales",
      ctaHref: "/contact?topic=enterprise",
      isContact: true,
      prefix: "All Impact Partner features, plus:",
      features: [
        "Multi-location management",
        "Multiple brands and divisions",
        "Custom storefront",
        "API and integrations",
        "Enterprise analytics",
        "Custom advertising campaigns",
        "Procurement support",
        "Dedicated account manager",
        "Custom onboarding",
        "Negotiated service-level agreements",
      ],
    },
  ],
  comparisonSection: {
    heading: "Compare Plans Feature by Feature",
    subheading:
      "Every plan includes unlimited standard product listings and zero transaction commission.",
    groups: [
      {
        id: "business-presence",
        title: "Business Presence",
        rows: [
          { id: "bp-1", label: "Business profile", values: ["check", "check", "check", "check", "check"] },
          { id: "bp-2", label: "Product listings", values: ["Unlimited", "Unlimited", "Unlimited", "Unlimited", "Unlimited"] },
          { id: "bp-3", label: "Product catalogue", values: ["Standard", "Enhanced", "Enhanced", "Premium", "Custom"] },
          { id: "bp-4", label: "Business location & map integration", values: ["check", "check", "check", "check", "check"] },
          { id: "bp-5", label: "Website and social links", values: ["check", "check", "check", "check", "check"] },
          { id: "bp-6", label: "Multiple locations", values: ["1", "1", "1", "Up to 5", "Custom"] },
        ],
      },
      {
        id: "discovery",
        title: "Discovery",
        rows: [
          { id: "ds-1", label: "Standard category search", values: ["check", "check", "check", "check", "check"] },
          { id: "ds-2", label: "Enhanced profile", values: ["minus", "check", "check", "check", "check"] },
          { id: "ds-3", label: "Enhanced search visibility", values: ["minus", "minus", "check", "Priority", "Custom"] },
          { id: "ds-4", label: "Featured supplier opportunities", values: ["minus", "minus", "check", "check", "check"] },
          { id: "ds-5", label: "Sponsored product placements", values: ["Add-on", "Add-on", "Add-on", "Add-on", "Custom"] },
          { id: "ds-6", label: "Local discovery", values: ["check", "check", "check", "check", "check"] },
        ],
      },
      {
        id: "lead-generation",
        title: "Lead Generation",
        rows: [
          { id: "lg-1", label: "Buyer enquiries", values: ["check", "check", "check", "check", "check"] },
          { id: "lg-2", label: "RFQ reception", values: ["check", "check", "check", "check", "check"] },
          { id: "lg-3", label: "Lead dashboard", values: ["Basic", "check", "check", "check", "check"] },
          { id: "lg-4", label: "Enquiry tracking", values: ["minus", "check", "check", "check", "check"] },
          { id: "lg-5", label: "RFQ alerts", values: ["minus", "minus", "Matching", "Priority", "Custom"] },
          { id: "lg-6", label: "Advanced lead management", values: ["minus", "minus", "check", "check", "check"] },
        ],
      },
      {
        id: "marketing",
        title: "Marketing",
        rows: [
          { id: "mk-1", label: "Product promotion", values: ["Add-on", "Add-on", "Add-on", "Add-on", "Custom"] },
          { id: "mk-2", label: "Featured product credits (annual)", values: ["minus", "2", "10", "30", "Custom"] },
          { id: "mk-3", label: "Sponsored category opportunities", values: ["Add-on", "Add-on", "Add-on", "Add-on", "Custom"] },
          { id: "mk-4", label: "Campaign support", values: ["minus", "minus", "minus", "check", "check"] },
          { id: "mk-5", label: "Promotional credits", values: ["minus", "2 / yr", "Included", "Included", "Custom"] },
        ],
      },
      {
        id: "analytics",
        title: "Analytics",
        rows: [
          { id: "an-1", label: "Profile analytics", values: ["Basic", "Enhanced", "Advanced", "Advanced", "Enterprise"] },
          { id: "an-2", label: "Product analytics", values: ["Basic", "Standard", "Advanced", "Advanced", "Enterprise"] },
          { id: "an-3", label: "Lead analytics", values: ["minus", "check", "check", "check", "check"] },
          { id: "an-4", label: "Competitor visibility insights", values: ["minus", "minus", "check", "check", "check"] },
          { id: "an-5", label: "Advanced business intelligence", values: ["minus", "minus", "minus", "check", "check"] },
        ],
      },
      {
        id: "credibility",
        title: "Credibility (Separate Verification)",
        rows: [
          { id: "cr-1", label: "Business identity verification eligibility", values: ["check", "check", "check", "check", "check"] },
          { id: "cr-2", label: "Supplier verification eligibility", values: ["check", "check", "check", "check", "check"] },
          { id: "cr-3", label: "Product document review", values: ["Add-on", "Add-on", "Add-on", "Add-on", "Custom"] },
          { id: "cr-4", label: "Environmental claim assessment", values: ["Add-on", "Add-on", "Add-on", "Add-on", "Custom"] },
        ],
      },
      {
        id: "business-management",
        title: "Business Management",
        rows: [
          { id: "bm-1", label: "Number of contacts", values: ["1", "1", "Up to 5", "Up to 10", "Unlimited"] },
          { id: "bm-2", label: "Team access", values: ["minus", "minus", "check", "Up to 10", "Custom"] },
          { id: "bm-3", label: "Multi-location management", values: ["minus", "minus", "minus", "Up to 5", "Unlimited"] },
          { id: "bm-4", label: "Enterprise API", values: ["minus", "minus", "minus", "minus", "check"] },
          { id: "bm-5", label: "Dedicated support", values: ["minus", "Priority", "Priority", "Dedicated", "Account Mgr"] },
        ],
      },
    ],
  },
  adsSection: {
    eyebrow: "Optional Add-On Visibility",
    heading: "Need More Visibility? Promote Your Business.",
    subheading:
      "Vendors can purchase advertising independently of their subscription plan. All paid placements display a clear Sponsored or Promoted label and are subject to available inventory and geographic traffic.",
    items: [
      {
        id: "ad-featured-product",
        name: "Featured Product",
        label: "Promoted",
        options: [
          { duration: "7 days", price: "₹299" },
          { duration: "15 days", price: "₹499" },
          { duration: "30 days", price: "₹899" },
        ],
        ctaHref: "/contact?topic=advertising&item=Featured+Product",
      },
      {
        id: "ad-featured-supplier",
        name: "Featured Supplier",
        label: "Promoted",
        options: [
          { duration: "7 days", price: "₹499" },
          { duration: "15 days", price: "₹899" },
          { duration: "30 days", price: "₹1,499" },
        ],
        ctaHref: "/contact?topic=advertising&item=Featured+Supplier",
      },
      {
        id: "ad-sponsored-category",
        name: "Sponsored Category",
        label: "Sponsored",
        options: [
          { duration: "7 days", price: "₹999" },
          { duration: "30 days", price: "₹3,499" },
        ],
        ctaHref: "/contact?topic=advertising&item=Sponsored+Category",
      },
      {
        id: "ad-category-banner",
        name: "Category Banner",
        label: "Sponsored",
        options: [{ duration: "30 days", price: "₹4,999" }],
        ctaHref: "/contact?topic=advertising&item=Category+Banner",
      },
      {
        id: "ad-homepage-banner",
        name: "Homepage Banner",
        label: "Sponsored",
        options: [{ duration: "30 days", price: "₹4,999" }],
        ctaHref: "/contact?topic=advertising&item=Homepage+Banner",
      },
      {
        id: "ad-local-city",
        name: "Local City Promotion",
        label: "Promoted",
        options: [
          { duration: "7 days", price: "₹499" },
          { duration: "30 days", price: "₹1,499" },
        ],
        ctaHref: "/contact?topic=advertising&item=Local+City+Promotion",
      },
      {
        id: "ad-regional-campaign",
        name: "Regional Campaign",
        label: "Sponsored",
        options: [{ duration: "30 days", price: "₹3,999" }],
        ctaHref: "/contact?topic=advertising&item=Regional+Campaign",
      },
      {
        id: "ad-state-campaign",
        name: "State Campaign",
        label: "Sponsored",
        options: [{ duration: "30 days", price: "₹7,999" }],
        ctaHref: "/contact?topic=advertising&item=State+Campaign",
      },
      {
        id: "ad-national-campaign",
        name: "National Campaign",
        label: "Sponsored",
        options: [{ duration: "30 days", price: "₹19,999 onwards" }],
        ctaHref: "/contact?topic=advertising&item=National+Campaign",
      },
    ],
  },
  verificationSection: {
    eyebrow: "Independent Credibility",
    heading: "Build Trust. Demonstrate Credibility.",
    subheading:
      "Verification services are purchased separately from membership subscriptions. Verification requires supporting documentary evidence and is not guaranteed by purchasing a membership or paying a review fee.",
    items: [
      {
        id: "ver-identity",
        name: "Business Identity Verification",
        badge: "Business Identity Checked",
        price: "₹499",
        desc: "Checks basic business registration documents against public records.",
        ctaHref: "/contact?topic=verification&item=Business+Identity+Verification",
      },
      {
        id: "ver-supplier",
        name: "Enhanced Supplier Verification",
        badge: "Supplier Verified",
        price: "₹999",
        desc: "Extended review of operational presence, GST/entity documents, and contact details.",
        ctaHref: "/contact?topic=verification&item=Enhanced+Supplier+Verification",
      },
      {
        id: "ver-product-doc",
        name: "Product Documentation Review",
        badge: "Product Documentation Reviewed",
        price: "From ₹999",
        desc: "Manual review of technical datasheets and supplier-provided test reports.",
        ctaHref: "/contact?topic=verification&item=Product+Documentation+Review",
      },
      {
        id: "ver-cert",
        name: "Certification Validation",
        badge: "Certification Validated",
        price: "From ₹1,499",
        desc: "Validates third-party certificates for authenticity and active validity period.",
        ctaHref: "/contact?topic=verification&item=Certification+Validation",
      },
      {
        id: "ver-env-claims",
        name: "Environmental Claims Assessment",
        badge: "Environmental Claims Assessed",
        price: "From ₹2,499",
        desc: "Structured review of submitted evidence supporting sustainability claims.",
        ctaHref: "/contact?topic=verification&item=Environmental+Claims+Assessment",
      },
    ],
  },
  servicesSection: {
    heading: "Additional Business Services",
    subheading:
      "Optional growth and sustainability services, clearly separated from standard subscription inclusions.",
    items: [
      { id: "svc-1", name: "Google Business Profile management", price: "From ₹1,499/month", ctaHref: "/contact?topic=service&item=Google+Business+Profile" },
      { id: "svc-2", name: "SEO/AEO services", price: "From ₹2,999/month", ctaHref: "/contact?topic=service&item=SEO+AEO+Services" },
      { id: "svc-3", name: "Social media management", price: "From ₹2,999/month", ctaHref: "/contact?topic=service&item=Social+Media+Management" },
      { id: "svc-4", name: "Product catalogue enhancement", price: "From ₹999", ctaHref: "/contact?topic=service&item=Catalogue+Enhancement" },
      { id: "svc-5", name: "Digital company brochure", price: "₹499", ctaHref: "/contact?topic=service&item=Digital+Company+Brochure" },
      { id: "svc-6", name: "B2B lead research", price: "From ₹1,999", ctaHref: "/contact?topic=service&item=B2B+Lead+Research" },
      { id: "svc-7", name: "ESG documentation assistance", price: "Custom quotation", ctaHref: "/contact?topic=service&item=ESG+Documentation" },
      { id: "svc-8", name: "Utility efficiency assessment", price: "Custom quotation", ctaHref: "/contact?topic=service&item=Utility+Efficiency+Assessment" },
    ],
  },
  whySection: {
    heading: "Why Sustainly Green?",
    subheading:
      "Built for transparent B2B discovery and MSME-friendly growth without restrictive listing caps or commissions.",
    rows: [
      { id: "w-1", capability: "Unlimited standard listings", sustainlyGreen: "Included on all plans, including Free", conventional: "Often capped or charged per listing" },
      { id: "w-2", capability: "Zero transaction commission", sustainlyGreen: "0% commission on all buyer deals", conventional: "Often charge % fees or lead credits" },
      { id: "w-3", capability: "Sustainability-focused discovery", sustainlyGreen: "Purpose-built for eco & ESG sourcing", conventional: "Generalist directories with broad noise" },
      { id: "w-4", capability: "Business & product-level credibility", sustainlyGreen: "Independent verification & document badges", conventional: "Pay-to-rank badges without review" },
      { id: "w-5", capability: "B2B buyer enquiries & RFQs", sustainlyGreen: "Included on all plans", conventional: "Often locked behind high-tier packages" },
      { id: "w-6", capability: "Local & national discovery", sustainlyGreen: "City, district, state & PIN-code ready", conventional: "Often upsold as separate city packs" },
      { id: "w-7", capability: "Optional promotional advertising", sustainlyGreen: "Independent & clearly labelled Sponsored", conventional: "Bundled into rigid annual contracts" },
      { id: "w-8", capability: "Affordable MSME-friendly plans", sustainlyGreen: "Starts free; paid plans from ₹3,999/yr", conventional: "High minimum annual commitments" },
      { id: "w-9", capability: "One ecosystem for business growth", sustainlyGreen: "Profile, catalogue, ads, verification & services", conventional: "Fragmented across multiple tools" },
    ],
  },
  faqSection: {
    heading: "Frequently Asked Questions",
    subheading:
      "Clear, straightforward answers about membership plans, listings, verification, and billing.",
    items: [
      {
        id: "faq-1",
        question: "Can I join Sustainly Green for free?",
        answer:
          "Yes. The Community plan is free forever and includes your business profile, category placement, buyer enquiries, RFQ reception, and unlimited standard product and service listings.",
      },
      {
        id: "faq-2",
        question: "Are product listings unlimited?",
        answer:
          "Yes. Every Sustainly Green membership plan—from Community to Enterprise—includes unlimited standard product and service listings with no per-listing fees.",
      },
      {
        id: "faq-3",
        question: "Is there any transaction commission?",
        answer:
          "No. Sustainly Green charges zero transaction commission on enquiries, RFQs, or deals generated between buyers and suppliers.",
      },
      {
        id: "faq-4",
        question: "Can I receive buyer enquiries on the free plan?",
        answer:
          "Yes. Free Community members can receive both direct buyer enquiries and RFQ opportunities through the basic vendor dashboard.",
      },
      {
        id: "faq-5",
        question: "What is the difference between Community and Professional?",
        answer:
          "Professional (₹3,999/year) upgrades your storefront with enhanced catalogue presentation, advanced specifications, SEO-friendly product pages, additional media, lead tracking, enhanced analytics, 2 annual promotional credits, and priority support.",
      },
      {
        id: "faq-6",
        question: "What additional benefits does Growth provide?",
        answer:
          "Growth (₹8,999/year) adds enhanced category search visibility, featured supplier opportunities, 10 annual featured product credits, competitor visibility insights, RFQ matching notifications, up to 5 business contacts, and advanced lead management.",
      },
      {
        id: "faq-7",
        question: "How does Impact Partner membership work?",
        answer:
          "Impact Partner (₹17,999/year) is designed for established manufacturers and exporters, offering a premium storefront, priority visibility opportunities, 30 annual promotional credits, up to 10 team members, up to 5 locations, campaign assistance, and dedicated account support. Recognition is subject to eligibility.",
      },
      {
        id: "faq-8",
        question: "Can I promote individual products?",
        answer:
          "Yes. You can purchase Featured Product promotions independently of your plan for 7 days (₹299), 15 days (₹499), or 30 days (₹899). All paid placements are clearly labelled as Promoted or Sponsored.",
      },
      {
        id: "faq-9",
        question: "Can I target specific cities or states?",
        answer:
          "Yes. Local City Promotions, Regional Campaigns, State Campaigns, and National Campaigns can be purchased separately, subject to available inventory and geographic traffic.",
      },
      {
        id: "faq-10",
        question: "Is supplier verification included?",
        answer:
          "Verification is optional and separate from membership subscriptions. Purchasing a plan or paying a verification fee does not guarantee approval—supporting documentary evidence is required.",
      },
      {
        id: "faq-11",
        question: "Does payment guarantee leads or sales?",
        answer:
          "No. Membership plans and advertising placements provide enhanced discovery tools, visibility opportunities, and analytics. They do not guarantee a specific number of leads or sales.",
      },
      {
        id: "faq-12",
        question: "Can I upgrade or downgrade my plan?",
        answer:
          "Yes. You can upgrade your membership at any time through your vendor dashboard, and plan changes or downgrades can be managed prior to your next annual renewal.",
      },
      {
        id: "faq-13",
        question: "What happens when my membership expires?",
        answer:
          "If a paid plan is not renewed, your account reverts to the free Community plan. Your business profile and standard product listings remain active.",
      },
      {
        id: "faq-14",
        question: "Can international businesses register?",
        answer:
          "Sustainly Green currently focuses on the Indian market with INR (₹) pricing. International businesses interested in listing or exporting to India can contact our team for onboarding assistance.",
      },
      {
        id: "faq-15",
        question: "How can I purchase enterprise services?",
        answer:
          'Enterprise plans start at ₹49,999/year. Click "Contact Enterprise Sales" to discuss multi-location management, multiple brands, custom storefronts, API integrations, and negotiated SLAs.',
      },
    ],
  },
  finalCta: {
    heading: "Your Business Deserves to Be Discovered.",
    subheading:
      "Join a growing ecosystem of businesses building a more sustainable future.",
    primaryCtaText: "Create Your Free Business Profile",
    primaryCtaHref: "/register?role=VENDOR&plan=community",
    secondaryCtaText: "Talk to Our Team",
    secondaryCtaHref: "/contact",
    trustItems: [
      "Free to get started",
      "Unlimited standard listings",
      "Zero transaction commission",
      "Plans for every business size",
    ],
  },
  popup: {
    enabled: false,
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

function strArr(val: unknown, fallback: string[]): string[] {
  if (!Array.isArray(val)) return [...fallback];
  const cleaned = val
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned : [...fallback];
}

function badgeVariant(val: unknown, fallback: PricingBadgeVariant): PricingBadgeVariant {
  if (val === "none" || val === "teal" || val === "navy") return val;
  return fallback;
}

export function normalizePricingConfig(input: unknown): PricingConfig {
  if (!input || typeof input !== "object") {
    return structuredClone(DEFAULT_PRICING_CONFIG);
  }
  const src = input as Partial<PricingConfig>;
  // Automatically upgrade any legacy v1 4-plan config to the v2 5-plan architecture
  if (src.version !== 2) {
    return structuredClone(DEFAULT_PRICING_CONFIG);
  }

  const rawPlans = Array.isArray(src.plans) ? src.plans : [];
  const plans = DEFAULT_PRICING_CONFIG.plans.map((defPlan, idx) => {
    const incoming = rawPlans[idx] as Partial<PricingPlan> | undefined;
    return {
      id: str(incoming?.id, defPlan.id),
      name: str(incoming?.name, defPlan.name),
      badge: rawStr(incoming?.badge, defPlan.badge),
      badgeVariant: badgeVariant(incoming?.badgeVariant, defPlan.badgeVariant),
      highlight:
        typeof incoming?.highlight === "boolean" ? incoming.highlight : defPlan.highlight,
      annualPrice: str(incoming?.annualPrice, defPlan.annualPrice),
      monthlyEq: str(incoming?.monthlyEq, defPlan.monthlyEq),
      periodNote: rawStr(incoming?.periodNote, defPlan.periodNote),
      audience: str(incoming?.audience, defPlan.audience),
      ctaText: str(incoming?.ctaText, defPlan.ctaText),
      ctaHref: str(incoming?.ctaHref, defPlan.ctaHref),
      isContact:
        typeof incoming?.isContact === "boolean" ? incoming.isContact : defPlan.isContact,
      prefix: rawStr(incoming?.prefix, defPlan.prefix),
      features: strArr(incoming?.features, defPlan.features),
    };
  }) as [PricingPlan, PricingPlan, PricingPlan, PricingPlan, PricingPlan];

  const rawGroups = Array.isArray(src.comparisonSection?.groups)
    ? src.comparisonSection.groups
    : null;
  const groups: PricingComparisonGroup[] =
    rawGroups && rawGroups.length > 0
      ? rawGroups.map((g, gIdx) => {
          const group = g as Partial<PricingComparisonGroup>;
          const rawRows = Array.isArray(group?.rows) ? group.rows : [];
          return {
            id: str(group?.id, `group-${gIdx + 1}`),
            title: str(group?.title, `Category ${gIdx + 1}`),
            rows: rawRows.map((r, rIdx) => {
              const row = r as Partial<PricingComparisonRow>;
              const vals = Array.isArray(row?.values) ? row.values : [];
              return {
                id: str(row?.id, `row-${gIdx + 1}-${rIdx + 1}`),
                label: str(row?.label, `Feature ${rIdx + 1}`),
                values: [
                  rawStr(vals[0], "minus"),
                  rawStr(vals[1], "minus"),
                  rawStr(vals[2], "minus"),
                  rawStr(vals[3], "minus"),
                  rawStr(vals[4], "minus"),
                ] as [string, string, string, string, string],
              };
            }),
          };
        })
      : structuredClone(DEFAULT_PRICING_CONFIG.comparisonSection.groups);

  const rawAds = Array.isArray(src.adsSection?.items) ? src.adsSection.items : null;
  const ads: PricingAdItem[] =
    rawAds && rawAds.length > 0
      ? rawAds.map((item, idx) => {
          const a = item as Partial<PricingAdItem>;
          const rawOpts = Array.isArray(a?.options) ? a.options : [];
          const options =
            rawOpts.length > 0
              ? rawOpts.map((o) => ({
                  duration: str((o as Partial<PricingAdOption>)?.duration, "30 days"),
                  price: str((o as Partial<PricingAdOption>)?.price, "₹999"),
                }))
              : [{ duration: "30 days", price: "₹999" }];
          return {
            id: str(a?.id, `ad-${idx + 1}`),
            name: str(a?.name, `Ad Option ${idx + 1}`),
            label: a?.label === "Promoted" ? "Promoted" : "Sponsored",
            options,
            ctaHref: str(a?.ctaHref, "/contact?topic=advertising"),
          };
        })
      : structuredClone(DEFAULT_PRICING_CONFIG.adsSection.items);

  const rawVers = Array.isArray(src.verificationSection?.items)
    ? src.verificationSection.items
    : null;
  const verifications: PricingVerificationItem[] =
    rawVers && rawVers.length > 0
      ? rawVers.map((item, idx) => {
          const v = item as Partial<PricingVerificationItem>;
          return {
            id: str(v?.id, `ver-${idx + 1}`),
            name: str(v?.name, `Verification ${idx + 1}`),
            badge: str(v?.badge, "Verified"),
            price: str(v?.price, "₹999"),
            desc: str(v?.desc, "Independent review of submitted business documentation."),
            ctaHref: str(v?.ctaHref, "/contact?topic=verification"),
          };
        })
      : structuredClone(DEFAULT_PRICING_CONFIG.verificationSection.items);

  const rawSvcs = Array.isArray(src.servicesSection?.items)
    ? src.servicesSection.items
    : null;
  const services: PricingServiceItem[] =
    rawSvcs && rawSvcs.length > 0
      ? rawSvcs.map((item, idx) => {
          const s = item as Partial<PricingServiceItem>;
          return {
            id: str(s?.id, `svc-${idx + 1}`),
            name: str(s?.name, `Service ${idx + 1}`),
            price: str(s?.price, "Custom quotation"),
            ctaHref: str(s?.ctaHref, "/contact?topic=service"),
          };
        })
      : structuredClone(DEFAULT_PRICING_CONFIG.servicesSection.items);

  const rawWhy = Array.isArray(src.whySection?.rows) ? src.whySection.rows : null;
  const whyRows: PricingWhyRow[] =
    rawWhy && rawWhy.length > 0
      ? rawWhy.map((item, idx) => {
          const w = item as Partial<PricingWhyRow>;
          return {
            id: str(w?.id, `why-${idx + 1}`),
            capability: str(w?.capability, `Capability ${idx + 1}`),
            sustainlyGreen: str(w?.sustainlyGreen, "Included"),
            conventional: str(w?.conventional, "Limited"),
          };
        })
      : structuredClone(DEFAULT_PRICING_CONFIG.whySection.rows);

  const rawFaqs = Array.isArray(src.faqSection?.items) ? src.faqSection.items : null;
  const faqs: PricingFaqItem[] =
    rawFaqs && rawFaqs.length > 0
      ? rawFaqs.map((item, idx) => {
          const f = item as Partial<PricingFaqItem>;
          return {
            id: str(f?.id, `faq-${idx + 1}`),
            question: str(f?.question, `Question ${idx + 1}`),
            answer: str(f?.answer, ""),
          };
        })
      : structuredClone(DEFAULT_PRICING_CONFIG.faqSection.items);

  const popupIn = src.popup as Partial<PricingPopupConfig> | undefined;

  return {
    version: 2,
    hero: {
      badgeText: str(src.hero?.badgeText, DEFAULT_PRICING_CONFIG.hero.badgeText),
      title: str(src.hero?.title, DEFAULT_PRICING_CONFIG.hero.title),
      subtitle: str(src.hero?.subtitle, DEFAULT_PRICING_CONFIG.hero.subtitle),
      highlights: strArr(src.hero?.highlights, DEFAULT_PRICING_CONFIG.hero.highlights),
      primaryCtaText: str(src.hero?.primaryCtaText, DEFAULT_PRICING_CONFIG.hero.primaryCtaText),
      primaryCtaHref: str(src.hero?.primaryCtaHref, DEFAULT_PRICING_CONFIG.hero.primaryCtaHref),
      secondaryCtaText: str(src.hero?.secondaryCtaText, DEFAULT_PRICING_CONFIG.hero.secondaryCtaText),
      secondaryCtaHref: str(src.hero?.secondaryCtaHref, DEFAULT_PRICING_CONFIG.hero.secondaryCtaHref),
    },
    plansSection: {
      heading: str(src.plansSection?.heading, DEFAULT_PRICING_CONFIG.plansSection.heading),
      subheading: str(src.plansSection?.subheading, DEFAULT_PRICING_CONFIG.plansSection.subheading),
      annualTabLabel: str(src.plansSection?.annualTabLabel, DEFAULT_PRICING_CONFIG.plansSection.annualTabLabel),
      monthlyTabLabel: str(src.plansSection?.monthlyTabLabel, DEFAULT_PRICING_CONFIG.plansSection.monthlyTabLabel),
      billingDisclaimer: str(src.plansSection?.billingDisclaimer, DEFAULT_PRICING_CONFIG.plansSection.billingDisclaimer),
      transparencyNotice: str(src.plansSection?.transparencyNotice, DEFAULT_PRICING_CONFIG.plansSection.transparencyNotice),
    },
    plans,
    comparisonSection: {
      heading: str(src.comparisonSection?.heading, DEFAULT_PRICING_CONFIG.comparisonSection.heading),
      subheading: str(src.comparisonSection?.subheading, DEFAULT_PRICING_CONFIG.comparisonSection.subheading),
      groups,
    },
    adsSection: {
      eyebrow: str(src.adsSection?.eyebrow, DEFAULT_PRICING_CONFIG.adsSection.eyebrow),
      heading: str(src.adsSection?.heading, DEFAULT_PRICING_CONFIG.adsSection.heading),
      subheading: str(src.adsSection?.subheading, DEFAULT_PRICING_CONFIG.adsSection.subheading),
      items: ads,
    },
    verificationSection: {
      eyebrow: str(src.verificationSection?.eyebrow, DEFAULT_PRICING_CONFIG.verificationSection.eyebrow),
      heading: str(src.verificationSection?.heading, DEFAULT_PRICING_CONFIG.verificationSection.heading),
      subheading: str(src.verificationSection?.subheading, DEFAULT_PRICING_CONFIG.verificationSection.subheading),
      items: verifications,
    },
    servicesSection: {
      heading: str(src.servicesSection?.heading, DEFAULT_PRICING_CONFIG.servicesSection.heading),
      subheading: str(src.servicesSection?.subheading, DEFAULT_PRICING_CONFIG.servicesSection.subheading),
      items: services,
    },
    whySection: {
      heading: str(src.whySection?.heading, DEFAULT_PRICING_CONFIG.whySection.heading),
      subheading: str(src.whySection?.subheading, DEFAULT_PRICING_CONFIG.whySection.subheading),
      rows: whyRows,
    },
    faqSection: {
      heading: str(src.faqSection?.heading, DEFAULT_PRICING_CONFIG.faqSection.heading),
      subheading: str(src.faqSection?.subheading, DEFAULT_PRICING_CONFIG.faqSection.subheading),
      items: faqs,
    },
    finalCta: {
      heading: str(src.finalCta?.heading, DEFAULT_PRICING_CONFIG.finalCta.heading),
      subheading: str(src.finalCta?.subheading, DEFAULT_PRICING_CONFIG.finalCta.subheading),
      primaryCtaText: str(src.finalCta?.primaryCtaText, DEFAULT_PRICING_CONFIG.finalCta.primaryCtaText),
      primaryCtaHref: str(src.finalCta?.primaryCtaHref, DEFAULT_PRICING_CONFIG.finalCta.primaryCtaHref),
      secondaryCtaText: str(src.finalCta?.secondaryCtaText, DEFAULT_PRICING_CONFIG.finalCta.secondaryCtaText),
      secondaryCtaHref: str(src.finalCta?.secondaryCtaHref, DEFAULT_PRICING_CONFIG.finalCta.secondaryCtaHref),
      trustItems: strArr(src.finalCta?.trustItems, DEFAULT_PRICING_CONFIG.finalCta.trustItems),
    },
    popup: {
      enabled:
        typeof popupIn?.enabled === "boolean"
          ? popupIn.enabled
          : DEFAULT_PRICING_CONFIG.popup.enabled,
      heading: str(popupIn?.heading, DEFAULT_PRICING_CONFIG.popup.heading),
      highlight: str(popupIn?.highlight, DEFAULT_PRICING_CONFIG.popup.highlight),
      ctaText: str(popupIn?.ctaText, DEFAULT_PRICING_CONFIG.popup.ctaText),
      ctaHref: str(popupIn?.ctaHref, DEFAULT_PRICING_CONFIG.popup.ctaHref),
    },
  };
}
