"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  CreditCard,
  ExternalLink,
  Minus,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  TableProperties,
  Trash2,
} from "lucide-react";
import { getValidSession } from "@/lib/supabaseAuth";
import {
  DEFAULT_PRICING_CONFIG,
  type PricingButtonVariant,
  type PricingConfig,
  type PricingFeatureGroup,
  type PricingPlan,
} from "@/lib/pricingConfig";

type EditorTab = "plans" | "features" | "popup";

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
        if (active) setNotice({ type: "err", text: "Could not load saved pricing config. Showing defaults." });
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
    if (!window.confirm("Reset the entire Pricing page back to default plans and features?")) {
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

  function updatePlan(index: number, patch: Partial<PricingPlan>) {
    setConfig((prev) => {
      const plans = prev.plans.map((p, i) => (i === index ? { ...p, ...patch } : p)) as PricingConfig["plans"];
      return { ...prev, plans };
    });
  }

  function updatePlanPrice(
    index: number,
    cycle: "quarterly" | "biannually" | "annually",
    value: string,
  ) {
    setConfig((prev) => {
      const plans = prev.plans.map((p, i) =>
        i === index ? { ...p, prices: { ...p.prices, [cycle]: value } } : p,
      ) as PricingConfig["plans"];
      return { ...prev, plans };
    });
  }

  function addFeatureGroup() {
    const newGroup: PricingFeatureGroup = {
      id: `group-${Date.now()}`,
      title: "New Feature Category",
      rows: [
        {
          id: `row-${Date.now()}`,
          label: "New Feature",
          values: ["minus", "check", "check", "check"],
        },
      ],
    };
    setConfig((prev) => ({ ...prev, featureGroups: [...prev.featureGroups, newGroup] }));
  }

  function updateGroupTitle(groupId: string, title: string) {
    setConfig((prev) => ({
      ...prev,
      featureGroups: prev.featureGroups.map((g) => (g.id === groupId ? { ...g, title } : g)),
    }));
  }

  function deleteGroup(groupId: string) {
    setConfig((prev) => ({
      ...prev,
      featureGroups: prev.featureGroups.filter((g) => g.id !== groupId),
    }));
  }

  function addFeatureRow(groupId: string) {
    setConfig((prev) => ({
      ...prev,
      featureGroups: prev.featureGroups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              rows: [
                ...g.rows,
                {
                  id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  label: "New Feature",
                  values: ["minus", "minus", "check", "check"],
                },
              ],
            }
          : g,
      ),
    }));
  }

  function updateFeatureRowLabel(groupId: string, rowId: string, label: string) {
    setConfig((prev) => ({
      ...prev,
      featureGroups: prev.featureGroups.map((g) =>
        g.id === groupId
          ? { ...g, rows: g.rows.map((r) => (r.id === rowId ? { ...r, label } : r)) }
          : g,
      ),
    }));
  }

  function updateFeatureRowValue(groupId: string, rowId: string, planIdx: 0 | 1 | 2 | 3, val: string) {
    setConfig((prev) => ({
      ...prev,
      featureGroups: prev.featureGroups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              rows: g.rows.map((r) => {
                if (r.id !== rowId) return r;
                const next = [...r.values] as [string, string, string, string];
                next[planIdx] = val;
                return { ...r, values: next };
              }),
            }
          : g,
      ),
    }));
  }

  function deleteFeatureRow(groupId: string, rowId: string) {
    setConfig((prev) => ({
      ...prev,
      featureGroups: prev.featureGroups.map((g) =>
        g.id === groupId ? { ...g, rows: g.rows.filter((r) => r.id !== rowId) } : g,
      ),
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
            borderTopColor: "#16a34a",
            borderRadius: "50%",
            animation: "spin .7s linear infinite",
          }}
        />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1180, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
      <style>{`
        .ap-hero {
          background: linear-gradient(135deg, #0a1a10 0%, #0f2a1b 65%, #0c2216 100%);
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
        .ap-btn-primary { background: #16a34a; color: #fff; }
        .ap-btn-primary:hover { background: #15803d; }
        .ap-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
        .ap-btn-ghost { background: rgba(255,255,255,0.1); color: #fff; border-color: rgba(255,255,255,0.2); }
        .ap-btn-ghost:hover { background: rgba(255,255,255,0.18); }
        .ap-btn-light { background: #fff; color: #1f2937; border-color: #d1d5db; }
        .ap-btn-light:hover { background: #f3f4f6; }
        .ap-tabs {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          background: #fff;
          padding: 8px;
          border-radius: 14px;
          border: 1px solid #e5e7eb;
        }
        .ap-tab {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 9px 16px;
          border-radius: 10px;
          border: none;
          background: transparent;
          color: #4b5563;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }
        .ap-tab.active { background: #0c6b58; color: #fff; }
        .ap-card {
          background: #fff;
          border: 1px solid #e2ebe5;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.03);
        }
        .ap-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
        .ap-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
        .ap-field { display: flex; flex-direction: column; gap: 5px; }
        .ap-field label { font-size: 12px; font-weight: 700; color: #26392d; }
        .ap-input, .ap-select {
          width: 100%;
          height: 38px;
          padding: 0 11px;
          border-radius: 9px;
          border: 1px solid #cbd5e1;
          background: #fff;
          font-size: 13px;
          box-sizing: border-box;
        }
        .ap-input:focus, .ap-select:focus {
          outline: none;
          border-color: #16a34a !important;
          box-shadow: 0 0 0 3px rgba(22,163,74,0.12);
        }
        .ap-cell-quick {
          display: flex;
          gap: 4px;
          align-items: center;
        }
        .ap-mini-btn {
          width: 26px;
          height: 26px;
          border-radius: 6px;
          border: 1px solid #d1d5db;
          background: #f9fafb;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
        }
        .ap-mini-btn.active {
          background: #dcfce7;
          border-color: #16a34a;
          color: #15803d;
        }
        @media (max-width: 900px) {
          .ap-grid-2, .ap-grid-3 { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Hero Header */}
      <div className="ap-hero">
        <div>
          <p style={{ margin: "0 0 4px", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#4ade80" }}>
            Dynamic Marketplace Pricing
          </p>
          <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 900 }}>Pricing Page Manager</h1>
          <p style={{ margin: 0, fontSize: 13, color: "rgba(255,255,255,0.65)" }}>
            Edit plans, billing prices, feature comparison rows, and the demo popup. Changes publish live to /pricing.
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
          <CreditCard size={15} /> Plans &amp; Prices
        </button>
        <button type="button" className={`ap-tab${tab === "features" ? " active" : ""}`} onClick={() => setTab("features")}>
          <TableProperties size={15} /> Feature Comparison Table
        </button>
        <button type="button" className={`ap-tab${tab === "popup" ? " active" : ""}`} onClick={() => setTab("popup")}>
          <Sparkles size={15} /> Demo Popup Modal
        </button>
      </div>

      {/* TAB 1: PLANS & PRICES */}
      {tab === "plans" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="ap-card">
            <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 800, color: "#10241b" }}>
              Headings &amp; Billing Cycle Labels
            </h2>
            <div className="ap-grid-2" style={{ marginBottom: 14 }}>
              <div className="ap-field">
                <label>Page Hero Heading</label>
                <input
                  className="ap-input"
                  value={config.heroTitle}
                  onChange={(e) => setConfig((p) => ({ ...p, heroTitle: e.target.value }))}
                />
              </div>
              <div className="ap-field">
                <label>Pricing Section Heading</label>
                <input
                  className="ap-input"
                  value={config.sectionTitle}
                  onChange={(e) => setConfig((p) => ({ ...p, sectionTitle: e.target.value }))}
                />
              </div>
            </div>
            <div className="ap-grid-3">
              <div className="ap-field">
                <label>Quarterly Tab Label</label>
                <input
                  className="ap-input"
                  value={config.billingLabels.quarterly}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      billingLabels: { ...p.billingLabels, quarterly: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="ap-field">
                <label>Bi-Annually Tab Label</label>
                <input
                  className="ap-input"
                  value={config.billingLabels.biannually}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      billingLabels: { ...p.billingLabels, biannually: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="ap-field">
                <label>Annually Tab Label</label>
                <input
                  className="ap-input"
                  value={config.billingLabels.annually}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      billingLabels: { ...p.billingLabels, annually: e.target.value },
                    }))
                  }
                />
              </div>
            </div>
          </div>

          <div className="ap-grid-2">
            {config.plans.map((plan, idx) => (
              <div
                key={plan.id}
                className="ap-card"
                style={{
                  borderColor: plan.isPopular ? "#16a34a" : "#e2ebe5",
                  boxShadow: plan.isPopular ? "0 6px 20px rgba(22,163,74,0.1)" : undefined,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#10241b" }}>
                    Plan #{idx + 1}: {plan.title}
                  </h3>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={Boolean(plan.isPopular)}
                      onChange={(e) => updatePlan(idx, { isPopular: e.target.checked })}
                    />
                    Popular Badge
                  </label>
                </div>

                <div className="ap-grid-2" style={{ marginBottom: 12 }}>
                  <div className="ap-field">
                    <label>Plan Title</label>
                    <input
                      className="ap-input"
                      value={plan.title}
                      onChange={(e) => updatePlan(idx, { title: e.target.value })}
                    />
                  </div>
                  <div className="ap-field">
                    <label>Best For</label>
                    <input
                      className="ap-input"
                      value={plan.bestFor}
                      onChange={(e) => updatePlan(idx, { bestFor: e.target.value })}
                    />
                  </div>
                </div>

                <div className="ap-grid-3" style={{ marginBottom: 12 }}>
                  <div className="ap-field">
                    <label>Quarterly Price</label>
                    <input
                      className="ap-input"
                      value={plan.prices.quarterly}
                      onChange={(e) => updatePlanPrice(idx, "quarterly", e.target.value)}
                      placeholder="e.g. ₹2,400"
                    />
                  </div>
                  <div className="ap-field">
                    <label>Bi-Annual Price</label>
                    <input
                      className="ap-input"
                      value={plan.prices.biannually}
                      onChange={(e) => updatePlanPrice(idx, "biannually", e.target.value)}
                      placeholder="e.g. ₹4,400"
                    />
                  </div>
                  <div className="ap-field">
                    <label>Annual Price</label>
                    <input
                      className="ap-input"
                      value={plan.prices.annually}
                      onChange={(e) => updatePlanPrice(idx, "annually", e.target.value)}
                      placeholder="e.g. ₹8,000"
                    />
                  </div>
                </div>

                <div className="ap-grid-2" style={{ marginBottom: 12 }}>
                  <div className="ap-field">
                    <label>CTA Button Text</label>
                    <input
                      className="ap-input"
                      value={plan.ctaText}
                      onChange={(e) => updatePlan(idx, { ctaText: e.target.value })}
                    />
                  </div>
                  <div className="ap-field">
                    <label>CTA Button Link</label>
                    <input
                      className="ap-input"
                      value={plan.ctaHref}
                      onChange={(e) => updatePlan(idx, { ctaHref: e.target.value })}
                      placeholder="/contact or /register?role=VENDOR"
                    />
                  </div>
                </div>

                <div className="ap-grid-3">
                  <div className="ap-field">
                    <label>Fixed Subtitle (optional)</label>
                    <input
                      className="ap-input"
                      value={plan.customSubtitle || ""}
                      onChange={(e) => updatePlan(idx, { customSubtitle: e.target.value })}
                      placeholder="Leave empty for cycle"
                    />
                  </div>
                  <div className="ap-field">
                    <label>Button Style</label>
                    <select
                      className="ap-select"
                      value={plan.buttonVariant}
                      onChange={(e) =>
                        updatePlan(idx, { buttonVariant: e.target.value as PricingButtonVariant })
                      }
                    >
                      <option value="primary">Green Primary</option>
                      <option value="secondary">White Outline</option>
                      <option value="dark">Dark Slate</option>
                    </select>
                  </div>
                  <div className="ap-field">
                    <label>Badge Label</label>
                    <input
                      className="ap-input"
                      value={plan.popularLabel || "MOST POPULAR"}
                      onChange={(e) => updatePlan(idx, { popularLabel: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: FEATURE COMPARISON TABLE */}
      {tab === "features" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <p style={{ margin: 0, fontSize: 13, color: "#4b5563" }}>
              Tip: Use the <strong>✓</strong> or <strong>—</strong> quick buttons for icons, or type any custom text (e.g. &ldquo;Unlimited&rdquo;, &ldquo;3 users&rdquo;).
            </p>
            <button type="button" className="ap-btn ap-btn-primary" onClick={addFeatureGroup}>
              <Plus size={15} /> Add Feature Section
            </button>
          </div>

          {config.featureGroups.map((group) => (
            <div key={group.id} className="ap-card">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
                <input
                  className="ap-input"
                  style={{ maxWidth: 360, fontWeight: 800, fontSize: 14 }}
                  value={group.title}
                  onChange={(e) => updateGroupTitle(group.id, e.target.value)}
                />
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="ap-btn ap-btn-light" onClick={() => addFeatureRow(group.id)}>
                    <Plus size={14} /> Add Row
                  </button>
                  <button
                    type="button"
                    className="ap-btn ap-btn-light"
                    style={{ color: "#dc2626" }}
                    onClick={() => deleteGroup(group.id)}
                  >
                    <Trash2 size={14} /> Delete Section
                  </button>
                </div>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 820 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #e5e7eb", fontSize: 12, color: "#4b5563" }}>
                      <th style={{ textAlign: "left", padding: "8px 6px", width: "22%" }}>Feature Name</th>
                      {config.plans.map((p) => (
                        <th key={`hdr-${p.id}`} style={{ textAlign: "left", padding: "8px 6px", width: "18%" }}>
                          {p.title}
                        </th>
                      ))}
                      <th style={{ width: 40 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((row) => (
                      <tr key={row.id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                        <td style={{ padding: "8px 6px" }}>
                          <input
                            className="ap-input"
                            style={{ height: 34 }}
                            value={row.label}
                            onChange={(e) => updateFeatureRowLabel(group.id, row.id, e.target.value)}
                          />
                        </td>
                        {([0, 1, 2, 3] as const).map((planIdx) => {
                          const cellVal = row.values[planIdx];
                          const isCheck = cellVal.trim().toLowerCase() === "check";
                          const isMinus = cellVal.trim().toLowerCase() === "minus";
                          return (
                            <td key={planIdx} style={{ padding: "8px 6px" }}>
                              <div className="ap-cell-quick">
                                <button
                                  type="button"
                                  title="Set Checkmark"
                                  className={`ap-mini-btn${isCheck ? " active" : ""}`}
                                  onClick={() => updateFeatureRowValue(group.id, row.id, planIdx, "check")}
                                >
                                  <Check size={13} />
                                </button>
                                <button
                                  type="button"
                                  title="Set Dash"
                                  className={`ap-mini-btn${isMinus ? " active" : ""}`}
                                  onClick={() => updateFeatureRowValue(group.id, row.id, planIdx, "minus")}
                                >
                                  <Minus size={13} />
                                </button>
                                <input
                                  className="ap-input"
                                  style={{ height: 30, fontSize: 12, padding: "0 8px" }}
                                  value={cellVal}
                                  onChange={(e) =>
                                    updateFeatureRowValue(group.id, row.id, planIdx, e.target.value)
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
                            onClick={() => deleteFeatureRow(group.id, row.id)}
                            style={{
                              width: 30,
                              height: 30,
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

      {/* TAB 3: POPUP MODAL */}
      {tab === "popup" && (
        <div className="ap-card" style={{ maxWidth: 680 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#10241b" }}>
              Demo Popup Modal Settings
            </h2>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={config.popup.enabled}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, popup: { ...p.popup, enabled: e.target.checked } }))
                }
              />
              Show Popup on /pricing
            </label>
          </div>

          <div className="ap-grid-2" style={{ marginBottom: 14 }}>
            <div className="ap-field">
              <label>Main Heading</label>
              <input
                className="ap-input"
                value={config.popup.heading}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, popup: { ...p.popup, heading: e.target.value } }))
                }
              />
            </div>
            <div className="ap-field">
              <label>Green Highlight Line</label>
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
              <label>CTA Button Text</label>
              <input
                className="ap-input"
                value={config.popup.ctaText}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, popup: { ...p.popup, ctaText: e.target.value } }))
                }
              />
            </div>
            <div className="ap-field">
              <label>CTA Button Link</label>
              <input
                className="ap-input"
                value={config.popup.ctaHref}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, popup: { ...p.popup, ctaHref: e.target.value } }))
                }
                placeholder="/contact"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
