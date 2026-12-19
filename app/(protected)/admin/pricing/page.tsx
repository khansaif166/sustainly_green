"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Check,
  CreditCard,
  ExternalLink,
  HelpCircle,
  Megaphone,
  Minus,
  Plus,
  RotateCcw,
  Save,
  TableProperties,
  Trash2,
} from "lucide-react";
import { getValidSession } from "@/lib/supabaseAuth";
import {
  DEFAULT_PRICING_CONFIG,
  type PricingAdItem,
  type PricingBadgeVariant,
  type PricingComparisonGroup,
  type PricingConfig,
  type PricingFaqItem,
  type PricingPlan,
  type PricingServiceItem,
  type PricingVerificationItem,
  type PricingWhyRow,
} from "@/lib/pricingConfig";

type EditorTab = "plans" | "comparison" | "ads-verify" | "services-why" | "faq-cta";

export default function AdminPricingPage() {
  const [config, setConfig] = useState<PricingConfig>(() =>
    structuredClone(DEFAULT_PRICING_CONFIG),
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [tab, setTab] = useState<EditorTab>("plans");
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const session = await getValidSession();
        if (!session?.accessToken) return;
        const res = await fetch("/api/admin/pricing", {
          headers: { Authorization: `Bearer ${session.accessToken}` },
          cache: "no-store",
        });
        const payload = await res.json();
        if (active && res.ok && payload?.config) {
          setConfig(payload.config);
        }
      } catch {
        if (active) {
          setNotice({
            type: "err",
            text: "Could not load saved pricing config. Showing defaults.",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  function flash(type: "ok" | "err", text: string) {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const session = await getValidSession();
      if (!session?.accessToken) {
        flash("err", "Session expired. Please sign in again.");
        return;
      }
      const res = await fetch("/api/admin/pricing", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({ config }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || "Failed to save pricing.");
      if (payload?.config) setConfig(payload.config);
      flash("ok", "Pricing page updated and published live!");
    } catch (error) {
      flash("err", error instanceof Error ? error.message : "Failed to save pricing.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!window.confirm("Reset the entire Pricing page back to default plans, ads, verification, and FAQs?")) {
      return;
    }
    setResetting(true);
    try {
      const session = await getValidSession();
      if (!session?.accessToken) return;
      const res = await fetch("/api/admin/pricing", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${session.accessToken}` },
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || "Failed to reset pricing.");
      setConfig(payload?.config || structuredClone(DEFAULT_PRICING_CONFIG));
      flash("ok", "Pricing reset to default configuration.");
    } catch (error) {
      flash("err", error instanceof Error ? error.message : "Failed to reset pricing.");
    } finally {
      setResetting(false);
    }
  }

  // --- PLAN HELPERS ---
  function updatePlan(index: number, patch: Partial<PricingPlan>) {
    setConfig((prev) => {
      const plans = prev.plans.map((p, i) =>
        i === index ? { ...p, ...patch } : p,
      ) as PricingConfig["plans"];
      return { ...prev, plans };
    });
  }

  // --- COMPARISON HELPERS ---
  function addComparisonGroup() {
    const newGroup: PricingComparisonGroup = {
      id: `group-${Date.now()}`,
      title: "New Category",
      rows: [
        {
          id: `row-${Date.now()}`,
          label: "New Feature",
          values: ["minus", "check", "check", "check", "check"],
        },
      ],
    };
    setConfig((prev) => ({
      ...prev,
      comparisonSection: {
        ...prev.comparisonSection,
        groups: [...prev.comparisonSection.groups, newGroup],
      },
    }));
  }

  function updateGroupTitle(groupId: string, title: string) {
    setConfig((prev) => ({
      ...prev,
      comparisonSection: {
        ...prev.comparisonSection,
        groups: prev.comparisonSection.groups.map((g) =>
          g.id === groupId ? { ...g, title } : g,
        ),
      },
    }));
  }

  function deleteGroup(groupId: string) {
    setConfig((prev) => ({
      ...prev,
      comparisonSection: {
        ...prev.comparisonSection,
        groups: prev.comparisonSection.groups.filter((g) => g.id !== groupId),
      },
    }));
  }

  function addComparisonRow(groupId: string) {
    setConfig((prev) => ({
      ...prev,
      comparisonSection: {
        ...prev.comparisonSection,
        groups: prev.comparisonSection.groups.map((g) =>
          g.id === groupId
            ? {
                ...g,
                rows: [
                  ...g.rows,
                  {
                    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    label: "New Feature",
                    values: ["minus", "minus", "check", "check", "check"],
                  },
                ],
              }
            : g,
        ),
      },
    }));
  }

  function updateComparisonRowLabel(groupId: string, rowId: string, label: string) {
    setConfig((prev) => ({
      ...prev,
      comparisonSection: {
        ...prev.comparisonSection,
        groups: prev.comparisonSection.groups.map((g) =>
          g.id === groupId
            ? { ...g, rows: g.rows.map((r) => (r.id === rowId ? { ...r, label } : r)) }
            : g,
        ),
      },
    }));
  }

  function updateComparisonRowValue(
    groupId: string,
    rowId: string,
    planIdx: 0 | 1 | 2 | 3 | 4,
    val: string,
  ) {
    setConfig((prev) => ({
      ...prev,
      comparisonSection: {
        ...prev.comparisonSection,
        groups: prev.comparisonSection.groups.map((g) =>
          g.id === groupId
            ? {
                ...g,
                rows: g.rows.map((r) => {
                  if (r.id !== rowId) return r;
                  const next = [...r.values] as [string, string, string, string, string];
                  next[planIdx] = val;
                  return { ...r, values: next };
                }),
              }
            : g,
        ),
      },
    }));
  }

  function deleteComparisonRow(groupId: string, rowId: string) {
    setConfig((prev) => ({
      ...prev,
      comparisonSection: {
        ...prev.comparisonSection,
        groups: prev.comparisonSection.groups.map((g) =>
          g.id === groupId ? { ...g, rows: g.rows.filter((r) => r.id !== rowId) } : g,
        ),
      },
    }));
  }

  // --- ADS HELPERS ---
  function updateAd(id: string, patch: Partial<PricingAdItem>) {
    setConfig((prev) => ({
      ...prev,
      adsSection: {
        ...prev.adsSection,
        items: prev.adsSection.items.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      },
    }));
  }

  function addAd() {
    setConfig((prev) => ({
      ...prev,
      adsSection: {
        ...prev.adsSection,
        items: [
          ...prev.adsSection.items,
          {
            id: `ad-${Date.now()}`,
            name: "New Ad Placement",
            label: "Sponsored",
            options: [{ duration: "30 days", price: "₹1,999" }],
            ctaHref: "/contact?topic=advertising",
          },
        ],
      },
    }));
  }

  function deleteAd(id: string) {
    setConfig((prev) => ({
      ...prev,
      adsSection: {
        ...prev.adsSection,
        items: prev.adsSection.items.filter((a) => a.id !== id),
      },
    }));
  }

  // --- VERIFICATION HELPERS ---
  function updateVerification(id: string, patch: Partial<PricingVerificationItem>) {
    setConfig((prev) => ({
      ...prev,
      verificationSection: {
        ...prev.verificationSection,
        items: prev.verificationSection.items.map((v) =>
          v.id === id ? { ...v, ...patch } : v,
        ),
      },
    }));
  }

  function addVerification() {
    setConfig((prev) => ({
      ...prev,
      verificationSection: {
        ...prev.verificationSection,
        items: [
          ...prev.verificationSection.items,
          {
            id: `ver-${Date.now()}`,
            name: "New Verification Service",
            badge: "Verified Badge",
            price: "₹999",
            desc: "Independent document review.",
            ctaHref: "/contact?topic=verification",
          },
        ],
      },
    }));
  }

  function deleteVerification(id: string) {
    setConfig((prev) => ({
      ...prev,
      verificationSection: {
        ...prev.verificationSection,
        items: prev.verificationSection.items.filter((v) => v.id !== id),
      },
    }));
  }

  // --- SERVICES & WHY HELPERS ---
  function updateService(id: string, patch: Partial<PricingServiceItem>) {
    setConfig((prev) => ({
      ...prev,
      servicesSection: {
        ...prev.servicesSection,
        items: prev.servicesSection.items.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      },
    }));
  }

  function addService() {
    setConfig((prev) => ({
      ...prev,
      servicesSection: {
        ...prev.servicesSection,
        items: [
          ...prev.servicesSection.items,
          {
            id: `svc-${Date.now()}`,
            name: "New Business Service",
            price: "From ₹1,499",
            ctaHref: "/contact?topic=service",
          },
        ],
      },
    }));
  }

  function deleteService(id: string) {
    setConfig((prev) => ({
      ...prev,
      servicesSection: {
        ...prev.servicesSection,
        items: prev.servicesSection.items.filter((s) => s.id !== id),
      },
    }));
  }

  function updateWhyRow(id: string, patch: Partial<PricingWhyRow>) {
    setConfig((prev) => ({
      ...prev,
      whySection: {
        ...prev.whySection,
        rows: prev.whySection.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      },
    }));
  }

  function addWhyRow() {
    setConfig((prev) => ({
      ...prev,
      whySection: {
        ...prev.whySection,
        rows: [
          ...prev.whySection.rows,
          {
            id: `why-${Date.now()}`,
            capability: "New Advantage",
            sustainlyGreen: "Included",
            conventional: "Restricted",
          },
        ],
      },
    }));
  }

  function deleteWhyRow(id: string) {
    setConfig((prev) => ({
      ...prev,
      whySection: {
        ...prev.whySection,
        rows: prev.whySection.rows.filter((r) => r.id !== id),
      },
    }));
  }

  // --- FAQ HELPERS ---
  function updateFaq(id: string, patch: Partial<PricingFaqItem>) {
    setConfig((prev) => ({
      ...prev,
      faqSection: {
        ...prev.faqSection,
        items: prev.faqSection.items.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      },
    }));
  }

  function addFaq() {
    setConfig((prev) => ({
      ...prev,
      faqSection: {
        ...prev.faqSection,
        items: [
          ...prev.faqSection.items,
          {
            id: `faq-${Date.now()}`,
            question: "New Question?",
            answer: "Enter answer here.",
          },
        ],
      },
    }));
  }

  function deleteFaq(id: string) {
    setConfig((prev) => ({
      ...prev,
      faqSection: {
        ...prev.faqSection,
        items: prev.faqSection.items.filter((f) => f.id !== id),
      },
    }));
  }

  if (loading) {
    return (
      <div style={{ minHeight: "50vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            width: 32,
            height: 32,
            border: "4px solid #dcfce7",
            borderTopColor: "#087E8B",
            borderRadius: "50%",
            animation: "spin .7s linear infinite",
          }}
        />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1240, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
      <style>{`
        .ap-hero {
          background: linear-gradient(135deg, #102A43 0%, #173b5c 65%, #087E8B 100%);
          border-radius: 20px;
          padding: 24px 26px;
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
        }
        .ap-btn {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 10px 16px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          border: 1px solid transparent;
          text-decoration: none;
          transition: all 150ms ease;
        }
        .ap-btn-primary { background: #F59E0B; color: #102A43 !important; }
        .ap-btn-primary:hover { background: #D97706; }
        .ap-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
        .ap-btn-teal { background: #087E8B; color: #fff !important; }
        .ap-btn-teal:hover { background: #06636e; }
        .ap-btn-ghost { background: rgba(255,255,255,0.12); color: #fff !important; border: 1px solid rgba(255,255,255,0.25) !important; }
        .ap-btn-ghost:hover { background: rgba(255,255,255,0.2); }
        .ap-btn-light { background: #fff; color: #102A43 !important; border: 1px solid #cbd5e1 !important; }
        .ap-btn-light:hover { background: #f5f7fa; }
        .ap-tabs {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          background: #fff;
          padding: 8px;
          border-radius: 14px;
          border: 1px solid #e2e8f0;
        }
        .ap-tab {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 9px 15px;
          border-radius: 10px;
          border: none;
          background: transparent;
          color: #475569;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }
        .ap-tab.active { background: #102A43; color: #fff; }
        .ap-card {
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 2px 10px rgba(16,42,67,0.03);
        }
        .ap-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
        .ap-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
        .ap-field { display: flex; flex-direction: column; gap: 5px; }
        .ap-field label { font-size: 12px; font-weight: 700; color: #102A43; }
        .ap-input, .ap-select, .ap-textarea {
          width: 100%;
          padding: 8px 11px;
          border-radius: 9px;
          border: 1px solid #cbd5e1;
          background: #fff;
          font-size: 13px;
          box-sizing: border-box;
          font-family: inherit;
        }
        .ap-input, .ap-select { height: 38px; padding: 0 11px; }
        .ap-textarea { min-height: 92px; resize: vertical; line-height: 1.5; }
        .ap-input:focus, .ap-select:focus, .ap-textarea:focus {
          outline: none;
          border-color: #087E8B !important;
          box-shadow: 0 0 0 3px rgba(8,126,139,0.12);
        }
        .ap-cell-quick { display: flex; gap: 4px; align-items: center; }
        .ap-mini-btn {
          width: 24px;
          height: 24px;
          border-radius: 6px;
          border: 1px solid #cbd5e1 !important;
          background: #f8fafc;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
        }
        .ap-mini-btn.active {
          background: #dcfce7;
          border-color: #2E9D68 !important;
          color: #166534;
        }
        @media (max-width: 900px) {
          .ap-grid-2, .ap-grid-3 { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Hero Header */}
      <div className="ap-hero">
        <div>
          <p style={{ margin: "0 0 4px", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#F59E0B" }}>
            Dynamic Marketplace Pricing
          </p>
          <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 900 }}>Pricing Page Manager</h1>
          <p style={{ margin: 0, fontSize: 13, color: "rgba(255,255,255,0.78)" }}>
            Edit all 5 plans, feature comparison rows, advertising add-ons, verification services, business services, FAQs, and CTAs. Publishes live to /pricing.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <Link href="/pricing" target="_blank" className="ap-btn ap-btn-ghost">
            Preview /pricing <ExternalLink size={14} />
          </Link>
          <button type="button" className="ap-btn ap-btn-ghost" onClick={handleReset} disabled={resetting}>
            <RotateCcw size={14} /> {resetting ? "Resetting…" : "Reset Defaults"}
          </button>
          <button type="button" className="ap-btn ap-btn-primary" onClick={handleSave} disabled={saving}>
            <Save size={15} /> {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>

      {notice && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 12,
            fontSize: 13,
            fontWeight: 700,
            background: notice.type === "ok" ? "#ecfdf5" : "#fef2f2",
            color: notice.type === "ok" ? "#065f46" : "#991b1b",
            border: `1px solid ${notice.type === "ok" ? "#a7f3d0" : "#fecaca"}`,
          }}
        >
          {notice.text}
        </div>
      )}

      {/* Tabs */}
      <div className="ap-tabs">
        <button type="button" className={`ap-tab${tab === "plans" ? " active" : ""}`} onClick={() => setTab("plans")}>
          <CreditCard size={15} /> Hero &amp; 5 Plans
        </button>
        <button type="button" className={`ap-tab${tab === "comparison" ? " active" : ""}`} onClick={() => setTab("comparison")}>
          <TableProperties size={15} /> Comparison Table
        </button>
        <button type="button" className={`ap-tab${tab === "ads-verify" ? " active" : ""}`} onClick={() => setTab("ads-verify")}>
          <Megaphone size={15} /> Advertising &amp; Verification
        </button>
        <button type="button" className={`ap-tab${tab === "services-why" ? " active" : ""}`} onClick={() => setTab("services-why")}>
          <Briefcase size={15} /> Services &amp; Why Us
        </button>
        <button type="button" className={`ap-tab${tab === "faq-cta" ? " active" : ""}`} onClick={() => setTab("faq-cta")}>
          <HelpCircle size={15} /> FAQs, CTA &amp; Popup
        </button>
      </div>

      {/* TAB 1: HERO & 5 PLANS */}
      {tab === "plans" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="ap-card">
            <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 800, color: "#102A43" }}>
              Hero &amp; Plans Section Copy
            </h2>
            <div className="ap-grid-2" style={{ marginBottom: 12 }}>
              <div className="ap-field">
                <label>Hero Eyebrow Pill</label>
                <input
                  className="ap-input"
                  value={config.hero.badgeText}
                  onChange={(e) => setConfig((p) => ({ ...p, hero: { ...p.hero, badgeText: e.target.value } }))}
                />
              </div>
              <div className="ap-field">
                <label>Hero Main Headline</label>
                <input
                  className="ap-input"
                  value={config.hero.title}
                  onChange={(e) => setConfig((p) => ({ ...p, hero: { ...p.hero, title: e.target.value } }))}
                />
              </div>
            </div>

            <div className="ap-field" style={{ marginBottom: 12 }}>
              <label>Hero Subtitle</label>
              <textarea
                className="ap-textarea"
                style={{ minHeight: 62 }}
                value={config.hero.subtitle}
                onChange={(e) => setConfig((p) => ({ ...p, hero: { ...p.hero, subtitle: e.target.value } }))}
              />
            </div>

            <div className="ap-grid-2" style={{ marginBottom: 12 }}>
              <div className="ap-field">
                <label>Hero Bullet Highlights (one per line)</label>
                <textarea
                  className="ap-textarea"
                  value={config.hero.highlights.join("\n")}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      hero: {
                        ...p.hero,
                        highlights: e.target.value.split("\n"),
                      },
                    }))
                  }
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div className="ap-field">
                  <label>Plans Section Heading</label>
                  <input
                    className="ap-input"
                    value={config.plansSection.heading}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        plansSection: { ...p.plansSection, heading: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="ap-grid-2">
                  <div className="ap-field">
                    <label>Annual Tab Label</label>
                    <input
                      className="ap-input"
                      value={config.plansSection.annualTabLabel}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          plansSection: { ...p.plansSection, annualTabLabel: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="ap-field">
                    <label>Monthly Tab Label</label>
                    <input
                      className="ap-input"
                      value={config.plansSection.monthlyTabLabel}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          plansSection: { ...p.plansSection, monthlyTabLabel: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="ap-grid-2">
              <div className="ap-field">
                <label>Billing Disclaimer</label>
                <input
                  className="ap-input"
                  value={config.plansSection.billingDisclaimer}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      plansSection: { ...p.plansSection, billingDisclaimer: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="ap-field">
                <label>Transparency Notice</label>
                <input
                  className="ap-input"
                  value={config.plansSection.transparencyNotice}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      plansSection: { ...p.plansSection, transparencyNotice: e.target.value },
                    }))
                  }
                />
              </div>
            </div>
          </div>

          {/* 5 PLAN CARDS */}
          <div className="ap-grid-2">
            {config.plans.map((plan, idx) => (
              <div
                key={plan.id}
                className="ap-card"
                style={{
                  borderColor: plan.highlight ? "#087E8B" : "#e2e8f0",
                  boxShadow: plan.highlight ? "0 6px 20px rgba(8,126,139,0.12)" : undefined,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#102A43" }}>
                    Plan #{idx + 1}: {plan.name}
                  </h3>
                  <div style={{ display: "flex", gap: 14 }}>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={plan.highlight}
                        onChange={(e) => updatePlan(idx, { highlight: e.target.checked })}
                      />
                      Highlight Card
                    </label>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={plan.isContact}
                        onChange={(e) => updatePlan(idx, { isContact: e.target.checked })}
                      />
                      Contact Form Flow
                    </label>
                  </div>
                </div>

                <div className="ap-grid-2" style={{ marginBottom: 10 }}>
                  <div className="ap-field">
                    <label>Plan Name</label>
                    <input
                      className="ap-input"
                      value={plan.name}
                      onChange={(e) => updatePlan(idx, { name: e.target.value })}
                    />
                  </div>
                  <div className="ap-field">
                    <label>Period Note</label>
                    <input
                      className="ap-input"
                      value={plan.periodNote}
                      onChange={(e) => updatePlan(idx, { periodNote: e.target.value })}
                    />
                  </div>
                </div>

                <div className="ap-grid-2" style={{ marginBottom: 10 }}>
                  <div className="ap-field">
                    <label>Annual Price Display</label>
                    <input
                      className="ap-input"
                      value={plan.annualPrice}
                      onChange={(e) => updatePlan(idx, { annualPrice: e.target.value })}
                    />
                  </div>
                  <div className="ap-field">
                    <label>Monthly Equivalent Display</label>
                    <input
                      className="ap-input"
                      value={plan.monthlyEq}
                      onChange={(e) => updatePlan(idx, { monthlyEq: e.target.value })}
                    />
                  </div>
                </div>

                <div className="ap-field" style={{ marginBottom: 10 }}>
                  <label>Target Audience Description</label>
                  <input
                    className="ap-input"
                    value={plan.audience}
                    onChange={(e) => updatePlan(idx, { audience: e.target.value })}
                  />
                </div>

                <div className="ap-grid-2" style={{ marginBottom: 10 }}>
                  <div className="ap-field">
                    <label>CTA Button Text</label>
                    <input
                      className="ap-input"
                      value={plan.ctaText}
                      onChange={(e) => updatePlan(idx, { ctaText: e.target.value })}
                    />
                  </div>
                  <div className="ap-field">
                    <label>CTA Route</label>
                    <input
                      className="ap-input"
                      value={plan.ctaHref}
                      onChange={(e) => updatePlan(idx, { ctaHref: e.target.value })}
                    />
                  </div>
                </div>

                <div className="ap-grid-3" style={{ marginBottom: 10 }}>
                  <div className="ap-field">
                    <label>Top Pill Badge</label>
                    <input
                      className="ap-input"
                      value={plan.badge}
                      placeholder="e.g. MOST POPULAR"
                      onChange={(e) => updatePlan(idx, { badge: e.target.value })}
                    />
                  </div>
                  <div className="ap-field">
                    <label>Badge Color</label>
                    <select
                      className="ap-select"
                      value={plan.badgeVariant}
                      onChange={(e) =>
                        updatePlan(idx, { badgeVariant: e.target.value as PricingBadgeVariant })
                      }
                    >
                      <option value="none">No Badge</option>
                      <option value="teal">Teal (#087E8B)</option>
                      <option value="navy">Navy (#102A43)</option>
                    </select>
                  </div>
                  <div className="ap-field">
                    <label>Features Prefix</label>
                    <input
                      className="ap-input"
                      value={plan.prefix}
                      placeholder="Everything in..., plus:"
                      onChange={(e) => updatePlan(idx, { prefix: e.target.value })}
                    />
                  </div>
                </div>

                <div className="ap-field">
                  <label>Feature Bullets (one per line)</label>
                  <textarea
                    className="ap-textarea"
                    style={{ minHeight: 130 }}
                    value={plan.features.join("\n")}
                    onChange={(e) =>
                      updatePlan(idx, { features: e.target.value.split("\n") })
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: COMPARISON TABLE */}
      {tab === "comparison" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <p style={{ margin: 0, fontSize: 13, color: "#475569" }}>
              Use <strong>✓</strong> (<code>check</code>) or <strong>—</strong> (<code>minus</code>) quick buttons, or enter custom text (e.g. &ldquo;Unlimited&rdquo;, &ldquo;Up to 5&rdquo;, &ldquo;Add-on&rdquo;).
            </p>
            <button type="button" className="ap-btn ap-btn-teal" onClick={addComparisonGroup}>
              <Plus size={15} /> Add Comparison Category
            </button>
          </div>

          {config.comparisonSection.groups.map((group) => (
            <div key={group.id} className="ap-card">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
                <input
                  className="ap-input"
                  style={{ maxWidth: 360, fontWeight: 800, fontSize: 14 }}
                  value={group.title}
                  onChange={(e) => updateGroupTitle(group.id, e.target.value)}
                />
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="ap-btn ap-btn-light" onClick={() => addComparisonRow(group.id)}>
                    <Plus size={14} /> Add Row
                  </button>
                  <button
                    type="button"
                    className="ap-btn ap-btn-light"
                    style={{ color: "#dc2626" }}
                    onClick={() => deleteGroup(group.id)}
                  >
                    <Trash2 size={14} /> Delete Category
                  </button>
                </div>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 960 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #e2e8f0", fontSize: 12, color: "#475569" }}>
                      <th style={{ textAlign: "left", padding: "8px 6px", width: "22%" }}>Feature</th>
                      {config.plans.map((p) => (
                        <th key={`hdr-${p.id}`} style={{ textAlign: "left", padding: "8px 5px", width: "15%" }}>
                          {p.name}
                        </th>
                      ))}
                      <th style={{ width: 38 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((row) => (
                      <tr key={row.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "8px 5px" }}>
                          <input
                            className="ap-input"
                            style={{ height: 32, fontSize: 12 }}
                            value={row.label}
                            onChange={(e) => updateComparisonRowLabel(group.id, row.id, e.target.value)}
                          />
                        </td>
                        {([0, 1, 2, 3, 4] as const).map((planIdx) => {
                          const cellVal = row.values[planIdx];
                          const isCheck = cellVal.trim().toLowerCase() === "check";
                          const isMinus = cellVal.trim().toLowerCase() === "minus";
                          return (
                            <td key={planIdx} style={{ padding: "8px 4px" }}>
                              <div className="ap-cell-quick">
                                <button
                                  type="button"
                                  title="Checkmark"
                                  className={`ap-mini-btn${isCheck ? " active" : ""}`}
                                  onClick={() => updateComparisonRowValue(group.id, row.id, planIdx, "check")}
                                >
                                  <Check size={12} />
                                </button>
                                <button
                                  type="button"
                                  title="Dash"
                                  className={`ap-mini-btn${isMinus ? " active" : ""}`}
                                  onClick={() => updateComparisonRowValue(group.id, row.id, planIdx, "minus")}
                                >
                                  <Minus size={12} />
                                </button>
                                <input
                                  className="ap-input"
                                  style={{ height: 28, fontSize: 11, padding: "0 6px" }}
                                  value={cellVal}
                                  onChange={(e) =>
                                    updateComparisonRowValue(group.id, row.id, planIdx, e.target.value)
                                  }
                                />
                              </div>
                            </td>
                          );
                        })}
                        <td style={{ padding: "8px 4px", textAlign: "center" }}>
                          <button
                            type="button"
                            title="Remove row"
                            onClick={() => deleteComparisonRow(group.id, row.id)}
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 7,
                              border: "1px solid #fee2e2",
                              background: "#fff5f5",
                              color: "#dc2626",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              cursor: "pointer",
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: ADVERTISING & VERIFICATION */}
      {tab === "ads-verify" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* ADVERTISING SECTION */}
          <div className="ap-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#102A43" }}>
                Advertising &amp; Promotional Products ({config.adsSection.items.length})
              </h2>
              <button type="button" className="ap-btn ap-btn-teal" onClick={addAd}>
                <Plus size={14} /> Add Ad Product
              </button>
            </div>

            <div className="ap-grid-3">
              {config.adsSection.items.map((ad) => (
                <div
                  key={ad.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 12,
                    padding: 14,
                    background: "#F5F7FA",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <input
                      className="ap-input"
                      style={{ fontWeight: 700 }}
                      value={ad.name}
                      onChange={(e) => updateAd(ad.id, { name: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => deleteAd(ad.id)}
                      style={{
                        width: 36,
                        height: 38,
                        borderRadius: 8,
                        border: "1px solid #fecaca",
                        background: "#fff",
                        color: "#dc2626",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                      title="Delete ad"
                    >
                      <Trash2 size={14} style={{ margin: "0 auto" }} />
                    </button>
                  </div>

                  <div className="ap-grid-2">
                    <div className="ap-field">
                      <label>Label</label>
                      <select
                        className="ap-select"
                        value={ad.label}
                        onChange={(e) =>
                          updateAd(ad.id, {
                            label: e.target.value === "Promoted" ? "Promoted" : "Sponsored",
                          })
                        }
                      >
                        <option value="Promoted">Promoted</option>
                        <option value="Sponsored">Sponsored</option>
                      </select>
                    </div>
                    <div className="ap-field">
                      <label>CTA Link</label>
                      <input
                        className="ap-input"
                        value={ad.ctaHref}
                        onChange={(e) => updateAd(ad.id, { ctaHref: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="ap-field">
                    <label>Duration | Price (one per line, e.g. 7 days | ₹299)</label>
                    <textarea
                      className="ap-textarea"
                      style={{ minHeight: 74 }}
                      value={ad.options.map((o) => `${o.duration} | ${o.price}`).join("\n")}
                      onChange={(e) => {
                        const parsed = e.target.value
                          .split("\n")
                          .map((line) => {
                            const [d, ...rest] = line.split("|");
                            return {
                              duration: (d || "").trim(),
                              price: rest.join("|").trim(),
                            };
                          })
                          .filter((o) => o.duration || o.price);
                        updateAd(ad.id, {
                          options: parsed.length > 0 ? parsed : [{ duration: "30 days", price: "₹999" }],
                        });
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* VERIFICATION SECTION */}
          <div className="ap-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#102A43" }}>
                Verification Services ({config.verificationSection.items.length})
              </h2>
              <button type="button" className="ap-btn ap-btn-teal" onClick={addVerification}>
                <Plus size={14} /> Add Verification Service
              </button>
            </div>

            <div className="ap-grid-2">
              {config.verificationSection.items.map((v) => (
                <div
                  key={v.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 12,
                    padding: 14,
                    background: "#F5F7FA",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <input
                      className="ap-input"
                      style={{ fontWeight: 700 }}
                      value={v.name}
                      onChange={(e) => updateVerification(v.id, { name: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => deleteVerification(v.id)}
                      style={{
                        width: 36,
                        height: 38,
                        borderRadius: 8,
                        border: "1px solid #fecaca",
                        background: "#fff",
                        color: "#dc2626",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      <Trash2 size={14} style={{ margin: "0 auto" }} />
                    </button>
                  </div>

                  <div className="ap-grid-2">
                    <div className="ap-field">
                      <label>Badge Pill Text</label>
                      <input
                        className="ap-input"
                        value={v.badge}
                        onChange={(e) => updateVerification(v.id, { badge: e.target.value })}
                      />
                    </div>
                    <div className="ap-field">
                      <label>Price</label>
                      <input
                        className="ap-input"
                        value={v.price}
                        onChange={(e) => updateVerification(v.id, { price: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="ap-field">
                    <label>Description</label>
                    <input
                      className="ap-input"
                      value={v.desc}
                      onChange={(e) => updateVerification(v.id, { desc: e.target.value })}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SERVICES & WHY US */}
      {tab === "services-why" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="ap-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#102A43" }}>
                Additional Business Services ({config.servicesSection.items.length})
              </h2>
              <button type="button" className="ap-btn ap-btn-teal" onClick={addService}>
                <Plus size={14} /> Add Service
              </button>
            </div>

            <div className="ap-grid-2">
              {config.servicesSection.items.map((svc) => (
                <div
                  key={svc.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 12,
                    padding: 12,
                    background: "#F5F7FA",
                    display: "grid",
                    gridTemplateColumns: "1fr 160px 36px",
                    gap: 8,
                    alignItems: "center",
                  }}
                >
                  <input
                    className="ap-input"
                    value={svc.name}
                    onChange={(e) => updateService(svc.id, { name: e.target.value })}
                  />
                  <input
                    className="ap-input"
                    value={svc.price}
                    onChange={(e) => updateService(svc.id, { price: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => deleteService(svc.id)}
                    style={{
                      width: 36,
                      height: 38,
                      borderRadius: 8,
                      border: "1px solid #fecaca",
                      background: "#fff",
                      color: "#dc2626",
                      cursor: "pointer",
                    }}
                  >
                    <Trash2 size={14} style={{ margin: "0 auto" }} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="ap-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#102A43" }}>
                Why Sustainly Green? Table ({config.whySection.rows.length} rows)
              </h2>
              <button type="button" className="ap-btn ap-btn-teal" onClick={addWhyRow}>
                <Plus size={14} /> Add Row
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {config.whySection.rows.map((row) => (
                <div
                  key={row.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1.2fr 1.2fr 36px",
                    gap: 8,
                    alignItems: "center",
                  }}
                >
                  <input
                    className="ap-input"
                    value={row.capability}
                    onChange={(e) => updateWhyRow(row.id, { capability: e.target.value })}
                    placeholder="Capability"
                  />
                  <input
                    className="ap-input"
                    value={row.sustainlyGreen}
                    onChange={(e) => updateWhyRow(row.id, { sustainlyGreen: e.target.value })}
                    placeholder="Sustainly Green"
                  />
                  <input
                    className="ap-input"
                    value={row.conventional}
                    onChange={(e) => updateWhyRow(row.id, { conventional: e.target.value })}
                    placeholder="Conventional Directories"
                  />
                  <button
                    type="button"
                    onClick={() => deleteWhyRow(row.id)}
                    style={{
                      width: 36,
                      height: 38,
                      borderRadius: 8,
                      border: "1px solid #fecaca",
                      background: "#fff5f5",
                      color: "#dc2626",
                      cursor: "pointer",
                    }}
                  >
                    <Trash2 size={14} style={{ margin: "0 auto" }} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: FAQS, FINAL CTA & POPUP */}
      {tab === "faq-cta" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="ap-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#102A43" }}>
                Frequently Asked Questions ({config.faqSection.items.length})
              </h2>
              <button type="button" className="ap-btn ap-btn-teal" onClick={addFaq}>
                <Plus size={14} /> Add FAQ
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {config.faqSection.items.map((faq, idx) => (
                <div
                  key={faq.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 12,
                    padding: 14,
                    background: "#F5F7FA",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span style={{ fontSize: 12, fontWeight: 800, color: "#087E8B", minWidth: 26 }}>
                      Q{idx + 1}
                    </span>
                    <input
                      className="ap-input"
                      style={{ fontWeight: 700 }}
                      value={faq.question}
                      onChange={(e) => updateFaq(faq.id, { question: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => deleteFaq(faq.id)}
                      style={{
                        width: 36,
                        height: 38,
                        borderRadius: 8,
                        border: "1px solid #fecaca",
                        background: "#fff",
                        color: "#dc2626",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      <Trash2 size={14} style={{ margin: "0 auto" }} />
                    </button>
                  </div>
                  <textarea
                    className="ap-textarea"
                    style={{ minHeight: 68 }}
                    value={faq.answer}
                    onChange={(e) => updateFaq(faq.id, { answer: e.target.value })}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="ap-grid-2">
            {/* Final CTA */}
            <div className="ap-card">
              <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 800, color: "#102A43" }}>
                Final Dark Conversion Banner
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div className="ap-field">
                  <label>Heading</label>
                  <input
                    className="ap-input"
                    value={config.finalCta.heading}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        finalCta: { ...p.finalCta, heading: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="ap-field">
                  <label>Subheading</label>
                  <input
                    className="ap-input"
                    value={config.finalCta.subheading}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        finalCta: { ...p.finalCta, subheading: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="ap-grid-2">
                  <div className="ap-field">
                    <label>Primary CTA Text</label>
                    <input
                      className="ap-input"
                      value={config.finalCta.primaryCtaText}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          finalCta: { ...p.finalCta, primaryCtaText: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="ap-field">
                    <label>Secondary CTA Text</label>
                    <input
                      className="ap-input"
                      value={config.finalCta.secondaryCtaText}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          finalCta: { ...p.finalCta, secondaryCtaText: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Optional Demo Popup */}
            <div className="ap-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#102A43" }}>
                  Optional Demo Popup Modal
                </h2>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={config.popup.enabled}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, popup: { ...p.popup, enabled: e.target.checked } }))
                    }
                  />
                  Enable Popup
                </label>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div className="ap-grid-2">
                  <div className="ap-field">
                    <label>Heading</label>
                    <input
                      className="ap-input"
                      value={config.popup.heading}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, popup: { ...p.popup, heading: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="ap-field">
                    <label>Highlight Line</label>
                    <input
                      className="ap-input"
                      value={config.popup.highlight}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, popup: { ...p.popup, highlight: e.target.value } }))
                      }
                    />
                  </div>
                </div>
                <div className="ap-grid-2">
                  <div className="ap-field">
                    <label>Button Text</label>
                    <input
                      className="ap-input"
                      value={config.popup.ctaText}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, popup: { ...p.popup, ctaText: e.target.value } }))
                      }
                    />
                  </div>
                  <div className="ap-field">
                    <label>Button Link</label>
                    <input
                      className="ap-input"
                      value={config.popup.ctaHref}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, popup: { ...p.popup, ctaHref: e.target.value } }))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
