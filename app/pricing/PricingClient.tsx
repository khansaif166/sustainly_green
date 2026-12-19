"use client";

import { useState, useEffect, Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "../components/Header";
import Footer from "../components/layouts/Footer";
import { X } from "lucide-react";
import {
  DEFAULT_PRICING_CONFIG,
  type PricingConfig,
} from "@/lib/pricingConfig";

type ModalPayload = {
  title: string;
  item: string;
  price: string;
  route: string;
  isContact?: boolean;
};

function CheckIcon({ className = "w-4 h-4 shrink-0" }: { className?: string }) {
  return (
    <svg
      className={className}
      style={{ color: "#2E9D68" }}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

function renderComparisonCell(raw: string) {
  const trimmed = (raw || "").trim();
  const lower = trimmed.toLowerCase();
  if (lower === "check" || lower === "true" || lower === "✓" || lower === "yes_check") {
    return <CheckIcon className="w-4 h-4 shrink-0 mx-auto" />;
  }
  if (lower === "minus" || lower === "false" || lower === "-" || lower === "—" || lower === "") {
    return <span className="text-slate-300 font-medium">—</span>;
  }
  return (
    <span className="text-xs font-semibold" style={{ color: "#102A43" }}>
      {trimmed}
    </span>
  );
}

export default function PricingClient({
  initialConfig = DEFAULT_PRICING_CONFIG,
}: {
  initialConfig?: PricingConfig;
}) {
  const router = useRouter();
  const [config, setConfig] = useState<PricingConfig>(initialConfig);
  const [billingMode, setBillingMode] = useState<"annual" | "monthly">("annual");
  const [mobilePlanFilter, setMobilePlanFilter] = useState<string>("all");
  const [openFaqIds, setOpenFaqIds] = useState<Record<string, boolean>>({});
  const [actionModal, setActionModal] = useState<ModalPayload | null>(null);
  const [showPopup, setShowPopup] = useState(false);

  // Sync latest admin updates
  useEffect(() => {
    let active = true;
    fetch("/api/pricing", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (active && payload?.ok && payload.config) {
          setConfig(payload.config);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Optional demo popup if Admin enables it
  useEffect(() => {
    if (!config.popup.enabled) return;
    const timer = setTimeout(() => setShowPopup(true), 1500);
    return () => clearTimeout(timer);
  }, [config.popup.enabled]);

  // Close action modal on Escape
  useEffect(() => {
    if (!actionModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActionModal(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [actionModal]);

  const toggleFaq = (id: string) => {
    setOpenFaqIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleConfirmModal = () => {
    if (!actionModal) return;
    const target = actionModal.route || "/register?role=VENDOR";
    setActionModal(null);
    router.push(target);
  };

  const colKeys = ["community", "professional", "growth", "impact", "enterprise"] as const;

  const isColVisible = (colKey: string) =>
    mobilePlanFilter === "all" || mobilePlanFilter === colKey;

  return (
    <>
      <Header />

      <div className="sg-pricing-page bg-white" style={{ color: "#172B3A" }}>
        <style>{`
          .sg-pricing-page {
            font-family: var(--font-jakarta), 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            color: #172B3A;
            background-color: #FFFFFF;
            -webkit-font-smoothing: antialiased;
          }
          .sg-pricing-page .sg-map-grid-bg {
            background-image: radial-gradient(#CBD5E1 1px, transparent 1px);
            background-size: 20px 20px;
          }
          .sg-pricing-page .sg-table-scroll::-webkit-scrollbar {
            height: 8px;
          }
          .sg-pricing-page .sg-table-scroll::-webkit-scrollbar-track {
            background: #F5F7FA;
            border-radius: 9999px;
          }
          .sg-pricing-page .sg-table-scroll::-webkit-scrollbar-thumb {
            background: #CBD5E1;
            border-radius: 9999px;
          }
          .sg-pricing-page .sg-table-scroll::-webkit-scrollbar-thumb:hover {
            background: #94A3B8;
          }
          /* Explicit button borders so global button { border: none } cannot strip them */
          .sg-pricing-page .sg-btn-outline {
            border: 1px solid #CBD5E1 !important;
            background-color: #FFFFFF;
            color: #102A43 !important;
          }
          .sg-pricing-page .sg-btn-outline:hover {
            background-color: #F5F7FA;
          }
          .sg-pricing-page .sg-btn-surface {
            border: 1px solid #E2E8F0 !important;
            background-color: #F5F7FA;
            color: #102A43 !important;
          }
          .sg-pricing-page .sg-btn-surface:hover {
            background-color: #E2E8F0;
          }
          .sg-pricing-page .sg-btn-ad {
            border: 1px solid #CBD5E1 !important;
            background-color: #FFFFFF;
            color: #102A43 !important;
          }
          .sg-pricing-page .sg-btn-ad:hover {
            background-color: #102A43 !important;
            border-color: #102A43 !important;
            color: #FFFFFF !important;
          }
          .sg-pricing-page .sg-btn-verify {
            border: 1px solid #E2E8F0 !important;
            background-color: #F5F7FA;
            color: #102A43 !important;
          }
          .sg-pricing-page .sg-btn-verify:hover {
            background-color: #102A43 !important;
            border-color: #102A43 !important;
            color: #FFFFFF !important;
          }
          .sg-pricing-page .sg-btn-orange {
            background-color: #F59E0B;
            color: #102A43 !important;
          }
          .sg-pricing-page .sg-btn-orange:hover {
            background-color: #D97706;
          }
          .sg-pricing-page .sg-btn-navy {
            background-color: #102A43;
            color: #FFFFFF !important;
          }
          .sg-pricing-page .sg-btn-navy:hover {
            background-color: #172B3A;
          }
          .sg-pricing-page .sg-btn-dark-ghost {
            background-color: rgba(255, 255, 255, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.25) !important;
            color: #FFFFFF !important;
          }
          .sg-pricing-page .sg-btn-dark-ghost:hover {
            background-color: rgba(255, 255, 255, 0.2);
          }
          .sg-pricing-page .sg-nav-anchor {
            color: #475569 !important;
          }
          .sg-pricing-page .sg-nav-anchor:hover {
            color: #102A43 !important;
          }
        `}</style>

        {/* STICKY PRICING QUICK-JUMP BAR */}
        <div
          className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur border-b border-slate-200/80"
          role="navigation"
          aria-label="Pricing sections"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-6 overflow-x-auto scrollbar-hide text-sm font-medium">
              <a href="#plans" className="sg-nav-anchor whitespace-nowrap transition-colors">
                Plans
              </a>
              <a href="#comparison" className="sg-nav-anchor whitespace-nowrap transition-colors">
                Compare
              </a>
              <a href="#advertising" className="sg-nav-anchor whitespace-nowrap transition-colors">
                Advertising
              </a>
              <a href="#verification" className="sg-nav-anchor whitespace-nowrap transition-colors">
                Verification
              </a>
              <a href="#faq" className="sg-nav-anchor whitespace-nowrap transition-colors">
                FAQ
              </a>
            </div>

            <div className="hidden sm:flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setActionModal({
                    title: "Contact Sales Team",
                    item: "Sales Consultation",
                    price: "Free Call",
                    route: "/contact",
                    isContact: true,
                  })
                }
                className="text-sm font-semibold px-3 py-1.5 rounded-lg transition-colors hover:bg-[#F5F7FA]"
                style={{ color: "#102A43" }}
              >
                Contact Sales
              </button>
              <button
                type="button"
                onClick={() =>
                  setActionModal({
                    title: "Create Your Free Account",
                    item: `${config.plans[0].name} Plan`,
                    price: config.plans[0].annualPrice,
                    route: config.plans[0].ctaHref,
                  })
                }
                className="sg-btn-orange text-sm font-semibold px-4 py-1.5 rounded-lg transition-colors shadow-sm"
              >
                {config.hero.primaryCtaText}
              </button>
            </div>
          </div>
        </div>

        <main>
          {/* SECTION 1: HERO */}
          <section className="relative bg-white border-b border-slate-200/80 overflow-hidden">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                {/* Left Copy */}
                <div className="lg:col-span-6 space-y-6">
                  <div
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-slate-200 text-xs font-semibold tracking-wide uppercase"
                    style={{ backgroundColor: "#F5F7FA", color: "#102A43" }}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: "#2E9D68" }}
                    />
                    {config.hero.badgeText}
                  </div>

                  <h1
                    className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight leading-[1.12]"
                    style={{ color: "#102A43" }}
                  >
                    {config.hero.title}
                  </h1>

                  <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                    {config.hero.subtitle}
                  </p>

                  {/* Supporting Highlights */}
                  <ul
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-sm font-medium"
                    style={{ color: "#172B3A" }}
                  >
                    {config.hero.highlights.map((item, idx) => (
                      <li
                        key={`hl-${idx}`}
                        className={`flex items-center gap-2 ${
                          idx === config.hero.highlights.length - 1 &&
                          config.hero.highlights.length % 2 === 1
                            ? "sm:col-span-2"
                            : ""
                        }`}
                      >
                        <CheckIcon />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {/* CTAs */}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActionModal({
                          title: "Create Your Free Business Profile",
                          item: `${config.plans[0].name} Plan`,
                          price: config.plans[0].annualPrice,
                          route: config.hero.primaryCtaHref,
                        })
                      }
                      className="sg-btn-orange px-6 py-3 rounded-xl font-semibold text-sm sm:text-base transition-colors shadow-sm"
                    >
                      {config.hero.primaryCtaText}
                    </button>
                    <a
                      href={config.hero.secondaryCtaHref}
                      className="sg-btn-outline px-6 py-3 rounded-xl font-semibold text-sm sm:text-base transition-colors"
                    >
                      {config.hero.secondaryCtaText}
                    </a>
                  </div>
                </div>

                {/* Right Product UI Mockup */}
                <div className="lg:col-span-6">
                  <div
                    className="border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm"
                    style={{ backgroundColor: "#F5F7FA" }}
                  >
                    {/* Top Browser Bar */}
                    <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                      </div>
                      <div className="px-3 py-1 bg-white border border-slate-200 rounded-md text-[11px] text-slate-500 font-medium truncate">
                        sustainlygreen.com/dashboard/overview
                      </div>
                      <span
                        className="text-[11px] font-semibold shrink-0"
                        style={{ color: "#087E8B" }}
                      >
                        Preview UI
                      </span>
                    </div>

                    {/* Profile Summary Card */}
                    <div className="bg-white border border-slate-200 rounded-xl p-4 mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-11 h-11 rounded-lg text-white flex items-center justify-center font-bold text-sm shrink-0"
                          style={{ backgroundColor: "#102A43" }}
                        >
                          AV
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-sm font-bold" style={{ color: "#102A43" }}>
                              Apex Solar &amp; Storage Pvt Ltd
                            </h2>
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold"
                              style={{
                                backgroundColor: "rgba(8, 126, 139, 0.1)",
                                color: "#087E8B",
                              }}
                            >
                              <svg
                                className="w-3 h-3"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2.5}
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                              </svg>
                              Verified
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            Pune, Maharashtra • Renewable Energy • Unlimited Catalogue
                          </p>
                        </div>
                      </div>
                      <span
                        className="text-xs font-semibold px-2.5 py-1 rounded-md self-start sm:self-center shrink-0"
                        style={{
                          backgroundColor: "rgba(46, 157, 104, 0.1)",
                          color: "#2E9D68",
                        }}
                      >
                        Active Storefront
                      </span>
                    </div>

                    {/* Metrics & Sparkline Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                      <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium text-slate-500">
                            Profile Impressions
                          </span>
                          <span
                            className="text-[11px] font-semibold"
                            style={{ color: "#2E9D68" }}
                          >
                            +24%
                          </span>
                        </div>
                        <div className="text-xl font-bold mb-2" style={{ color: "#102A43" }}>
                          4,820
                        </div>
                        <svg
                          className="w-full h-10"
                          viewBox="0 0 200 40"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                        >
                          <rect x="4" y="24" width="14" height="16" rx="2" fill="#CBD5E1" />
                          <rect x="24" y="20" width="14" height="20" rx="2" fill="#CBD5E1" />
                          <rect x="44" y="26" width="14" height="14" rx="2" fill="#CBD5E1" />
                          <rect x="64" y="16" width="14" height="24" rx="2" fill="#087E8B" opacity="0.6" />
                          <rect x="84" y="18" width="14" height="22" rx="2" fill="#087E8B" opacity="0.7" />
                          <rect x="104" y="12" width="14" height="28" rx="2" fill="#087E8B" />
                          <rect x="124" y="14" width="14" height="26" rx="2" fill="#087E8B" />
                          <rect x="144" y="8" width="14" height="32" rx="2" fill="#2E9D68" />
                          <rect x="164" y="10" width="14" height="30" rx="2" fill="#2E9D68" />
                          <rect x="184" y="4" width="14" height="36" rx="2" fill="#102A43" />
                        </svg>
                      </div>

                      {/* Product Catalogue Mini */}
                      <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium text-slate-500">
                            Product Catalogue
                          </span>
                          <span
                            className="text-[11px] font-semibold"
                            style={{ color: "#102A43" }}
                          >
                            Unlimited
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div
                            className="flex items-center justify-between text-xs py-1 px-2 rounded"
                            style={{ backgroundColor: "#F5F7FA" }}
                          >
                            <span className="font-medium truncate" style={{ color: "#102A43" }}>
                              540W Mono PERC Panel
                            </span>
                            <span className="text-slate-500 shrink-0 ml-2">Active</span>
                          </div>
                          <div
                            className="flex items-center justify-between text-xs py-1 px-2 rounded"
                            style={{ backgroundColor: "#F5F7FA" }}
                          >
                            <span className="font-medium truncate" style={{ color: "#102A43" }}>
                              10kW Hybrid Inverter
                            </span>
                            <span
                              className="font-semibold shrink-0 ml-2"
                              style={{ color: "#087E8B" }}
                            >
                              Promoted
                            </span>
                          </div>
                          <div
                            className="flex items-center justify-between text-xs py-1 px-2 rounded"
                            style={{ backgroundColor: "#F5F7FA" }}
                          >
                            <span className="font-medium truncate" style={{ color: "#102A43" }}>
                              LFP Battery Bank 48V
                            </span>
                            <span className="text-slate-500 shrink-0 ml-2">Active</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Incoming Buyer Enquiries */}
                    <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="text-xs font-semibold" style={{ color: "#102A43" }}>
                          Incoming Buyer Enquiries &amp; RFQs
                        </span>
                        <span className="text-[11px] text-slate-500">Real-time inbox</span>
                      </div>
                      <div className="space-y-2">
                        <div
                          className="flex items-center justify-between gap-2 text-xs pl-2.5 py-0.5"
                          style={{ borderLeft: "2px solid #087E8B" }}
                        >
                          <div className="truncate">
                            <span className="font-semibold" style={{ color: "#102A43" }}>
                              RFQ: 50kW Rooftop Array
                            </span>
                            <span className="text-slate-500"> • Industrial Buyer, Ahmedabad</span>
                          </div>
                          <span
                            className="px-2 py-0.5 rounded border border-slate-200 font-medium shrink-0"
                            style={{ backgroundColor: "#F5F7FA", color: "#102A43" }}
                          >
                            New
                          </span>
                        </div>
                        <div
                          className="flex items-center justify-between gap-2 text-xs pl-2.5 py-0.5"
                          style={{ borderLeft: "2px solid #2E9D68" }}
                        >
                          <div className="truncate">
                            <span className="font-semibold" style={{ color: "#102A43" }}>
                              Enquiry: Commercial Inverters
                            </span>
                            <span className="text-slate-500"> • EPC Contractor, Bengaluru</span>
                          </div>
                          <span
                            className="px-2 py-0.5 rounded border border-slate-200 text-slate-600 font-medium shrink-0"
                            style={{ backgroundColor: "#F5F7FA" }}
                          >
                            2h ago
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 2 & 3: PRICING TOGGLE & 5 SUBSCRIPTION PLANS */}
          <section
            id="plans"
            className="py-16 lg:py-20 border-b border-slate-200/80 scroll-mt-14"
            style={{ backgroundColor: "#F5F7FA" }}
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <h2
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                  style={{ color: "#102A43" }}
                >
                  {config.plansSection.heading}
                </h2>
                <p className="mt-3 text-slate-600 text-sm sm:text-base">
                  {config.plansSection.subheading}
                </p>

                {/* Functional Segmented Control */}
                <div
                  className="mt-6 inline-flex items-center p-1 bg-white border border-slate-200 rounded-xl shadow-xs"
                  role="tablist"
                  aria-label="Billing display toggle"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={billingMode === "annual"}
                    onClick={() => setBillingMode("annual")}
                    className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                    style={
                      billingMode === "annual"
                        ? { backgroundColor: "#102A43", color: "#FFFFFF" }
                        : { backgroundColor: "transparent", color: "#475569" }
                    }
                  >
                    {config.plansSection.annualTabLabel}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={billingMode === "monthly"}
                    onClick={() => setBillingMode("monthly")}
                    className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                    style={
                      billingMode === "monthly"
                        ? { backgroundColor: "#102A43", color: "#FFFFFF" }
                        : { backgroundColor: "transparent", color: "#475569" }
                    }
                  >
                    {config.plansSection.monthlyTabLabel}
                  </button>
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  {config.plansSection.billingDisclaimer}
                </p>
              </div>

              {/* 5 Differentiated Pricing Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5 items-stretch">
                {config.plans.map((plan, idx) => {
                  const displayPrice =
                    billingMode === "annual" ? plan.annualPrice : plan.monthlyEq;
                  const isHighlight = plan.highlight;
                  const isCommunity = idx === 0 || plan.id === "community";

                  return (
                    <div
                      key={plan.id}
                      className={`relative bg-white rounded-2xl p-5 flex flex-col transition-all ${
                        isHighlight
                          ? "shadow-md"
                          : "border border-slate-200 hover:border-slate-300"
                      }`}
                      style={
                        isHighlight
                          ? {
                              border: "1.5px solid #087E8B",
                              boxShadow:
                                "0 0 0 1px #087E8B, 0 8px 24px -6px rgba(8, 126, 139, 0.16)",
                            }
                          : undefined
                      }
                    >
                      {plan.badge && plan.badgeVariant !== "none" && (
                        <div
                          className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase text-white"
                          style={{
                            backgroundColor:
                              plan.badgeVariant === "teal" ? "#087E8B" : "#102A43",
                          }}
                        >
                          {plan.badge}
                        </div>
                      )}

                      <div className="mb-4">
                        <h3 className="text-base font-bold" style={{ color: "#102A43" }}>
                          {plan.name}
                        </h3>
                        <div
                          className="mt-2 text-2xl font-extrabold tracking-tight leading-snug"
                          style={{ color: "#102A43" }}
                        >
                          {displayPrice}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {plan.periodNote}
                        </div>
                        <p className="mt-3 text-xs text-slate-600 leading-relaxed min-h-[2.5rem]">
                          {plan.audience}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setActionModal({
                            title: plan.ctaText,
                            item: `${plan.name} Plan`,
                            price: plan.annualPrice,
                            route: plan.ctaHref,
                            isContact: plan.isContact,
                          })
                        }
                        className={`w-full py-2.5 px-3 rounded-xl text-xs transition-colors mb-5 ${
                          isHighlight
                            ? "sg-btn-orange font-bold"
                            : isCommunity
                            ? "sg-btn-navy font-semibold"
                            : "sg-btn-surface font-semibold"
                        }`}
                      >
                        {plan.ctaText}
                      </button>

                      <div className="border-t border-slate-100 pt-4 flex-1">
                        {plan.prefix && (
                          <div
                            className="text-[11px] font-bold mb-2.5"
                            style={{ color: "#102A43" }}
                          >
                            {plan.prefix}
                          </div>
                        )}
                        <ul className="space-y-2 text-xs text-slate-700">
                          {plan.features.map((feat, fIdx) => (
                            <li key={`${plan.id}-f-${fIdx}`} className="flex items-start gap-2">
                              <CheckIcon className="w-4 h-4 shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Important Compliance & Transparency Note */}
              <div className="mt-8 p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <svg
                    className="w-4 h-4 shrink-0 mt-0.5"
                    style={{ color: "#087E8B" }}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <p>
                    <strong style={{ color: "#102A43" }}>Transparency notice:</strong>{" "}
                    {config.plansSection.transparencyNotice}
                  </p>
                </div>
                <a
                  href="#comparison"
                  className="font-semibold hover:underline shrink-0"
                  style={{ color: "#087E8B" }}
                >
                  View full comparison →
                </a>
              </div>
            </div>
          </section>

          {/* SECTION 4: THE UNLIMITED LISTING ADVANTAGE */}
          <section className="py-16 lg:py-20 bg-white border-b border-slate-200/80">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-6 space-y-5">
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: "#087E8B" }}
                  >
                    Unlimited Catalogue
                  </span>
                  <h2
                    className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                    style={{ color: "#102A43" }}
                  >
                    List Without Limits. Grow Without Barriers.
                  </h2>
                  <p className="text-slate-600 leading-relaxed">
                    Unlike platforms that restrict product catalogue size, Sustainly Green
                    provides unlimited standard product and service listings across all
                    supplier membership plans.
                  </p>

                  <div className="space-y-4 pt-2">
                    <div className="flex items-start gap-3.5">
                      <div
                        className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: "#F5F7FA", color: "#102A43" }}
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                          />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-sm font-bold" style={{ color: "#102A43" }}>
                          Showcase your complete product portfolio
                        </h3>
                        <p className="text-sm text-slate-600 mt-0.5">
                          Add every SKU, variant, and service line without worrying about tier
                          caps or per-listing fees.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <div
                        className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: "#F5F7FA", color: "#102A43" }}
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-sm font-bold" style={{ color: "#102A43" }}>
                          Build individual product discovery pages
                        </h3>
                        <p className="text-sm text-slate-600 mt-0.5">
                          Give buyers direct access to specifications, pricing inquiries, and
                          documentation for each item.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <div
                        className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: "#F5F7FA", color: "#102A43" }}
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                          />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-sm font-bold" style={{ color: "#102A43" }}>
                          Improve organic discoverability
                        </h3>
                        <p className="text-sm text-slate-600 mt-0.5">
                          Detailed product information helps B2B buyers find your business
                          naturally via category and search queries.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Modern Catalogue Visual */}
                <div className="lg:col-span-6">
                  <div
                    className="border border-slate-200 rounded-2xl p-5"
                    style={{ backgroundColor: "#F5F7FA" }}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                          Supplier Catalogue
                        </div>
                        <div className="text-sm font-bold" style={{ color: "#102A43" }}>
                          Showing 4 of ∞ Standard Listings
                        </div>
                      </div>
                      <span
                        className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold"
                        style={{ color: "#2E9D68" }}
                      >
                        ₹0 / listing
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                        <div
                          className="h-16 rounded-lg border border-slate-100 mb-3 flex items-center justify-center text-xs font-semibold"
                          style={{
                            backgroundColor: "rgba(16, 42, 67, 0.05)",
                            color: "rgba(16, 42, 67, 0.65)",
                          }}
                        >
                          Recycled Packaging
                        </div>
                        <div className="text-sm font-bold" style={{ color: "#102A43" }}>
                          Kraft Corrugated Box
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">FSC Grade • MOQ 500</div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                        <div
                          className="h-16 rounded-lg border border-slate-100 mb-3 flex items-center justify-center text-xs font-semibold"
                          style={{
                            backgroundColor: "rgba(8, 126, 139, 0.06)",
                            color: "rgba(8, 126, 139, 0.9)",
                          }}
                        >
                          Water Treatment
                        </div>
                        <div className="text-sm font-bold" style={{ color: "#102A43" }}>
                          Industrial RO Membrane
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">High Recovery • B2B</div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                        <div
                          className="h-16 rounded-lg border border-slate-100 mb-3 flex items-center justify-center text-xs font-semibold"
                          style={{
                            backgroundColor: "rgba(46, 157, 104, 0.06)",
                            color: "rgba(46, 157, 104, 0.95)",
                          }}
                        >
                          LED Lighting
                        </div>
                        <div className="text-sm font-bold" style={{ color: "#102A43" }}>
                          120W High Bay Fixture
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          IP66 Rated • 5Y Warranty
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                        <div className="h-16 rounded-lg bg-slate-100 border border-slate-200/70 mb-3 flex items-center justify-center text-xs font-semibold text-slate-500">
                          + Add Next SKU
                        </div>
                        <div className="text-sm font-bold" style={{ color: "#102A43" }}>
                          Unlimited Additions
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">Included on all plans</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 5: FEATURE COMPARISON TABLE (#comparison) */}
          <section
            id="comparison"
            className="py-16 lg:py-20 border-b border-slate-200/80 scroll-mt-14"
            style={{ backgroundColor: "#F5F7FA" }}
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div>
                  <h2
                    className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                    style={{ color: "#102A43" }}
                  >
                    {config.comparisonSection.heading}
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-slate-600">
                    {config.comparisonSection.subheading}
                  </p>
                </div>

                {/* Mobile Plan Filter Dropdown */}
                <div className="md:hidden">
                  <label
                    htmlFor="mobilePlanFilter"
                    className="block text-xs font-semibold text-slate-600 mb-1"
                  >
                    Filter Plan Column
                  </label>
                  <select
                    id="mobilePlanFilter"
                    value={mobilePlanFilter}
                    onChange={(e) => setMobilePlanFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium focus:outline-none"
                    style={{ color: "#102A43" }}
                  >
                    <option value="all">Show All Plans (Scrollable)</option>
                    {config.plans.map((p, idx) => (
                      <option key={p.id} value={colKeys[idx]}>
                        {p.name} ({p.annualPrice})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto sg-table-scroll">
                  <table
                    className={`w-full text-left border-collapse ${
                      mobilePlanFilter === "all" ? "min-w-[760px]" : ""
                    }`}
                  >
                    <thead className="sticky top-0 z-10 bg-white border-b border-slate-200">
                      <tr>
                        <th className="py-4 px-5 text-xs font-bold uppercase tracking-wider text-slate-500 w-[260px]">
                          Features
                        </th>
                        {config.plans.map((plan, idx) => {
                          const key = colKeys[idx];
                          if (!isColVisible(key)) return null;
                          const isGrowth = plan.highlight;
                          return (
                            <th
                              key={`th-${plan.id}`}
                              className="py-4 px-4 text-sm font-bold text-center"
                              style={{
                                color: isGrowth ? "#087E8B" : "#102A43",
                                backgroundColor: isGrowth
                                  ? "rgba(8, 126, 139, 0.05)"
                                  : undefined,
                              }}
                            >
                              {plan.name}
                              <div className="text-xs font-normal text-slate-500 mt-0.5">
                                {plan.annualPrice}
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {config.comparisonSection.groups.map((group) => (
                        <Fragment key={group.id}>
                          <tr style={{ backgroundColor: "rgba(245, 247, 250, 0.85)" }}>
                            <td
                              colSpan={mobilePlanFilter === "all" ? 6 : 2}
                              className="py-2.5 px-5 text-xs font-bold uppercase tracking-wider"
                              style={{ color: "#102A43" }}
                            >
                              {group.title}
                            </td>
                          </tr>
                          {group.rows.map((row) => (
                            <tr
                              key={row.id}
                              className="hover:bg-[#F5F7FA]/50 transition-colors"
                            >
                              <td className="py-3 px-5 text-slate-700 font-medium">
                                {row.label}
                              </td>
                              {colKeys.map((key, cIdx) => {
                                if (!isColVisible(key)) return null;
                                const isGrowth = config.plans[cIdx]?.highlight;
                                return (
                                  <td
                                    key={`${row.id}-${key}`}
                                    className="py-3 px-4 text-center"
                                    style={{
                                      backgroundColor: isGrowth
                                        ? "rgba(8, 126, 139, 0.05)"
                                        : undefined,
                                    }}
                                  >
                                    {renderComparisonCell(row.values[cIdx])}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 6: ADVERTISING AND PROMOTIONAL PRODUCTS (#advertising) */}
          <section
            id="advertising"
            className="py-16 lg:py-20 bg-white border-b border-slate-200/80 scroll-mt-14"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl mb-10">
                <span
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: "#087E8B" }}
                >
                  {config.adsSection.eyebrow}
                </span>
                <h2
                  className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight"
                  style={{ color: "#102A43" }}
                >
                  {config.adsSection.heading}
                </h2>
                <p className="mt-3 text-slate-600 text-sm sm:text-base">
                  {config.adsSection.subheading}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {config.adsSection.items.map((ad) => (
                  <div
                    key={ad.id}
                    className="border border-slate-200 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
                    style={{ backgroundColor: "#F5F7FA" }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className="text-base font-bold" style={{ color: "#102A43" }}>
                          {ad.name}
                        </h3>
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0"
                          style={{
                            backgroundColor: "rgba(16, 42, 67, 0.1)",
                            color: "#102A43",
                          }}
                        >
                          {ad.label}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {ad.options.map((opt, oIdx) => (
                          <div
                            key={`${ad.id}-opt-${oIdx}`}
                            className="flex items-center justify-between text-sm bg-white border border-slate-200 rounded-lg px-3 py-2"
                          >
                            <span className="text-slate-600">{opt.duration}</span>
                            <span className="font-bold" style={{ color: "#102A43" }}>
                              {opt.price}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setActionModal({
                          title: `Book ${ad.name}`,
                          item: `${ad.name} (${ad.label})`,
                          price: ad.options[0]
                            ? `${ad.options[0].price} (${ad.options[0].duration})`
                            : "Custom",
                          route: ad.ctaHref || "/contact?topic=advertising",
                          isContact: true,
                        })
                      }
                      className="sg-btn-ad mt-4 w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors"
                    >
                      Request Placement
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION 7: LOCAL AND HYPERLOCAL DISCOVERY */}
          <section
            className="py-16 lg:py-20 border-b border-slate-200/80"
            style={{ backgroundColor: "#F5F7FA" }}
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-5 space-y-5">
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: "#087E8B" }}
                  >
                    Geographic Reach
                  </span>
                  <h2
                    className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                    style={{ color: "#102A43" }}
                  >
                    Be Discovered Where Your Customers Are.
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600">
                    Connect with nearby B2B buyers and industrial procurement teams across
                    Indian cities, districts, and states.
                  </p>
                  <ul
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 text-sm font-medium"
                    style={{ color: "#172B3A" }}
                  >
                    {[
                      "City-based search",
                      "District-based discovery",
                      "State-level supplier discovery",
                      "PIN-code targeting",
                      "Nearby suppliers & location-based discovery",
                      "Multiple business branches",
                      "Local category advertising & geographic campaigns",
                    ].map((point) => (
                      <li key={point} className="flex items-center gap-2.5">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: "#087E8B" }}
                        />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Regional Map Preview */}
                <div className="lg:col-span-7">
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200">
                      <div className="flex items-center gap-2">
                        <svg
                          className="w-4 h-4"
                          style={{ color: "#102A43" }}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                        </svg>
                        <span className="text-sm font-bold" style={{ color: "#102A43" }}>
                          India Regional Supplier Discovery
                        </span>
                      </div>
                      <span
                        className="text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-slate-200 text-slate-600"
                        style={{ backgroundColor: "#F5F7FA" }}
                      >
                        Preview UI • Subject to backend availability
                      </span>
                    </div>

                    <div className="relative sg-map-grid-bg rounded-xl border border-slate-200 h-72 sm:h-80 overflow-hidden p-4 flex items-center justify-center bg-slate-50/70">
                      <div className="relative w-full h-full max-w-md mx-auto">
                        {/* Delhi NCR */}
                        <div className="absolute top-6 left-1/3 flex items-center gap-1.5 bg-white border border-slate-200 rounded-full px-2.5 py-1 shadow-xs">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: "#102A43" }}
                          />
                          <span className="text-xs font-semibold" style={{ color: "#102A43" }}>
                            Delhi NCR
                          </span>
                        </div>
                        {/* Ahmedabad */}
                        <div className="absolute top-24 left-8 flex items-center gap-1.5 bg-white border border-slate-200 rounded-full px-2.5 py-1 shadow-xs">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: "#087E8B" }}
                          />
                          <span className="text-xs font-semibold" style={{ color: "#102A43" }}>
                            Ahmedabad
                          </span>
                        </div>
                        {/* Kolkata */}
                        <div className="absolute top-28 right-6 flex items-center gap-1.5 bg-white border border-slate-200 rounded-full px-2.5 py-1 shadow-xs">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: "#2E9D68" }}
                          />
                          <span className="text-xs font-semibold" style={{ color: "#102A43" }}>
                            Kolkata
                          </span>
                        </div>
                        {/* Mumbai / Pune */}
                        <div
                          className="absolute top-40 left-12 flex items-center gap-1.5 text-white rounded-full px-3 py-1 shadow-sm"
                          style={{ backgroundColor: "#102A43" }}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: "#F59E0B" }}
                          />
                          <span className="text-xs font-semibold">Mumbai / Pune</span>
                        </div>
                        {/* Hyderabad */}
                        <div className="absolute top-44 right-1/3 flex items-center gap-1.5 bg-white border border-slate-200 rounded-full px-2.5 py-1 shadow-xs">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: "#087E8B" }}
                          />
                          <span className="text-xs font-semibold" style={{ color: "#102A43" }}>
                            Hyderabad
                          </span>
                        </div>
                        {/* Bengaluru */}
                        <div className="absolute bottom-8 left-1/3 flex items-center gap-1.5 bg-white border border-slate-200 rounded-full px-2.5 py-1 shadow-xs">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: "#2E9D68" }}
                          />
                          <span className="text-xs font-semibold" style={{ color: "#102A43" }}>
                            Bengaluru
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 8: VERIFICATION SERVICES (#verification) */}
          <section
            id="verification"
            className="py-16 lg:py-20 bg-white border-b border-slate-200/80 scroll-mt-14"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl mb-10">
                <span
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: "#087E8B" }}
                >
                  {config.verificationSection.eyebrow}
                </span>
                <h2
                  className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight"
                  style={{ color: "#102A43" }}
                >
                  {config.verificationSection.heading}
                </h2>
                <p className="mt-3 text-slate-600 text-sm sm:text-base">
                  {config.verificationSection.subheading}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {config.verificationSection.items.map((v) => (
                  <div
                    key={v.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between hover:border-[#087E8B]/50 transition-colors"
                  >
                    <div>
                      <div
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold mb-3"
                        style={{
                          backgroundColor: "rgba(8, 126, 139, 0.1)",
                          color: "#087E8B",
                        }}
                      >
                        <svg
                          className="w-3.5 h-3.5 shrink-0"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                          />
                        </svg>
                        {v.badge}
                      </div>
                      <h3 className="text-base font-bold" style={{ color: "#102A43" }}>
                        {v.name}
                      </h3>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{v.desc}</p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-base font-extrabold" style={{ color: "#102A43" }}>
                        {v.price}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setActionModal({
                            title: "Apply for Verification",
                            item: v.name,
                            price: v.price,
                            route: v.ctaHref || "/contact?topic=verification",
                            isContact: true,
                          })
                        }
                        className="sg-btn-verify px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION 9: ADDITIONAL BUSINESS SERVICES */}
          <section
            className="py-16 lg:py-20 border-b border-slate-200/80"
            style={{ backgroundColor: "#F5F7FA" }}
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl mb-10">
                <h2
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                  style={{ color: "#102A43" }}
                >
                  {config.servicesSection.heading}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-600">
                  {config.servicesSection.subheading}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {config.servicesSection.items.map((svc) => (
                  <div
                    key={svc.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <h3
                        className="text-sm font-bold leading-snug"
                        style={{ color: "#102A43" }}
                      >
                        {svc.name}
                      </h3>
                      <div
                        className="mt-1.5 text-sm font-semibold"
                        style={{ color: "#087E8B" }}
                      >
                        {svc.price}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setActionModal({
                          title: "Enquire About Service",
                          item: svc.name,
                          price: svc.price,
                          route: svc.ctaHref || "/contact?topic=service",
                          isContact: true,
                        })
                      }
                      className="text-left text-xs font-semibold transition-colors hover:underline"
                      style={{ color: "#102A43" }}
                    >
                      Enquire →
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION 10: WHY SUSTAINLY GREEN? */}
          <section className="py-16 lg:py-20 bg-white border-b border-slate-200/80">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <h2
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                  style={{ color: "#102A43" }}
                >
                  {config.whySection.heading}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-600">
                  {config.whySection.subheading}
                </p>
              </div>

              <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[540px]">
                    <thead>
                      <tr
                        className="border-b border-slate-200"
                        style={{ backgroundColor: "#F5F7FA" }}
                      >
                        <th className="py-3.5 px-5 text-xs font-bold uppercase tracking-wider text-slate-500">
                          Capability
                        </th>
                        <th
                          className="py-3.5 px-5 text-sm font-bold"
                          style={{ color: "#102A43" }}
                        >
                          Sustainly Green
                        </th>
                        <th className="py-3.5 px-5 text-sm font-semibold text-slate-500">
                          Conventional Directories &amp; Marketplaces
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {config.whySection.rows.map((row) => (
                        <tr key={row.id} className="hover:bg-[#F5F7FA]/50 transition-colors">
                          <td
                            className="py-3.5 px-5 font-semibold"
                            style={{ color: "#102A43" }}
                          >
                            {row.capability}
                          </td>
                          <td className="py-3.5 px-5" style={{ color: "#172B3A" }}>
                            <span className="inline-flex items-center gap-2">
                              <CheckIcon className="w-4 h-4 shrink-0" />
                              {row.sustainlyGreen}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-slate-500">{row.conventional}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 11: FAQ (#faq) */}
          <section
            id="faq"
            className="py-16 lg:py-20 border-b border-slate-200/80 scroll-mt-14"
            style={{ backgroundColor: "#F5F7FA" }}
          >
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-10">
                <h2
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                  style={{ color: "#102A43" }}
                >
                  {config.faqSection.heading}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-600">
                  {config.faqSection.subheading}
                </p>
              </div>

              <div className="space-y-3">
                {config.faqSection.items.map((faq) => {
                  const isOpen = Boolean(openFaqIds[faq.id]);
                  return (
                    <div
                      key={faq.id}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggleFaq(faq.id)}
                        className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 font-semibold text-sm sm:text-base hover:bg-[#F5F7FA]/60 transition-colors"
                        style={{ color: "#102A43" }}
                      >
                        <span>{faq.question}</span>
                        <svg
                          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION 12: FINAL CONVERSION CTA */}
          <section className="py-16 lg:py-20 text-white" style={{ backgroundColor: "#102A43" }}>
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                {config.finalCta.heading}
              </h2>
              <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto">
                {config.finalCta.subheading}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    setActionModal({
                      title: config.finalCta.primaryCtaText,
                      item: `${config.plans[0].name} Plan`,
                      price: config.plans[0].annualPrice,
                      route: config.finalCta.primaryCtaHref,
                    })
                  }
                  className="sg-btn-orange px-7 py-3.5 rounded-xl font-bold text-sm sm:text-base transition-colors shadow-sm"
                >
                  {config.finalCta.primaryCtaText}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActionModal({
                      title: config.finalCta.secondaryCtaText,
                      item: "Business Consultation",
                      price: "Free Call",
                      route: config.finalCta.secondaryCtaHref,
                      isContact: true,
                    })
                  }
                  className="sg-btn-dark-ghost px-7 py-3.5 rounded-xl font-semibold text-sm sm:text-base transition-colors"
                >
                  {config.finalCta.secondaryCtaText}
                </button>
              </div>

              <div className="mt-10 pt-8 border-t border-white/15 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-slate-300">
                {config.finalCta.trustItems.map((trust, idx) => (
                  <span key={`trust-${idx}`} className="flex items-center gap-2">
                    <CheckIcon />
                    {trust}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>

      <Footer />

      {/* ACCESSIBLE ACTION / CHECKOUT MODAL */}
      {actionModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          style={{ backgroundColor: "rgba(16, 42, 67, 0.6)" }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sgPricingModalTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActionModal(null);
          }}
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 relative">
            <button
              type="button"
              aria-label="Close modal"
              onClick={() => setActionModal(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-[#102A43] hover:bg-[#F5F7FA]"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center mb-3">
              <Image
                src="/log.webp"
                alt="Sustainly Green"
                width={130}
                height={34}
                className="h-7 w-auto object-contain"
              />
            </div>

            <div
              className="text-xs font-bold uppercase tracking-wider mb-1"
              style={{ color: "#087E8B" }}
            >
              Sustainly Green Action
            </div>
            <h3
              id="sgPricingModalTitle"
              className="text-xl font-bold"
              style={{ color: "#102A43" }}
            >
              {actionModal.title}
            </h3>

            <div
              className="mt-4 p-4 rounded-xl border border-slate-200 space-y-1.5"
              style={{ backgroundColor: "#F5F7FA" }}
            >
              <div className="flex items-center justify-between text-sm gap-3">
                <span className="text-slate-600">Selection:</span>
                <span className="font-bold text-right" style={{ color: "#102A43" }}>
                  {actionModal.item}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm gap-3">
                <span className="text-slate-600">Pricing:</span>
                <span className="font-bold text-right" style={{ color: "#102A43" }}>
                  {actionModal.price}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 pt-1">
                All paid prices are in INR (₹) and exclude applicable GST.
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-600 leading-relaxed">
              {actionModal.isContact
                ? "Our team will get in touch to finalize requirements, timelines, and custom invoicing for your business."
                : "Continue to set up your Sustainly Green business profile and unlock your selected membership features."}
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                style={{
                  border: "1px solid #CBD5E1",
                  backgroundColor: "#FFFFFF",
                  color: "#102A43",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmModal}
                className="px-5 py-2 rounded-lg text-sm font-semibold transition-colors"
                style={{
                  backgroundColor: "#F59E0B",
                  color: "#102A43",
                }}
              >
                {actionModal.isContact ? "Open Contact Form" : "Proceed to Registration"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OPTIONAL ADMIN-CONTROLLED DEMO POPUP MODAL */}
      {config.popup.enabled && showPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 transition-opacity duration-300">
          <div className="relative w-full max-w-2xl bg-[#f4f1ea] rounded-3xl shadow-2xl p-6 md:p-8 overflow-visible">
            <button
              type="button"
              onClick={() => setShowPopup(false)}
              className="absolute top-4 right-4 z-20 text-gray-500 hover:text-gray-900 transition bg-white/50 rounded-full p-1.5"
              aria-label="Close popup"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative z-10 w-full md:w-1/2 pr-0 md:pr-4">
              <div className="flex items-center mb-4">
                <Image
                  src="/log.webp"
                  alt="Sustainly Green"
                  width={165}
                  height={44}
                  className="h-9 w-auto object-contain"
                />
              </div>

              <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 leading-tight mb-1">
                {config.popup.heading}
              </h2>
              <h3
                className="text-2xl md:text-3xl font-extrabold mb-6"
                style={{ color: "#0c6b58" }}
              >
                {config.popup.highlight}
              </h3>

              <Link
                href={config.popup.ctaHref || "/contact"}
                onClick={() => setShowPopup(false)}
                className="inline-block font-bold py-3 px-6 rounded-full transition shadow-sm text-sm"
                style={{ backgroundColor: "#F59E0B", color: "#102A43" }}
              >
                {config.popup.ctaText}
              </Link>
            </div>

            <Image
              src="/pricing-expert-cutout.png"
              alt="Talk to an expert"
              width={956}
              height={1422}
              className="hidden md:block absolute bottom-0 right-2 h-[115%] w-auto max-w-[45%] object-contain object-bottom z-0 pointer-events-none drop-shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
}
