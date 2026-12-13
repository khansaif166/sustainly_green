"use client";

import { useEffect, useRef, useState } from "react";
import {
  CalendarDays, FileSpreadsheet, Users, Globe, ArrowRight, CheckCircle2, XCircle,
  X, Eye, Mail, Phone, MessageCircle, Building2, Package, AlertTriangle, ExternalLink, RotateCcw,
} from "lucide-react";
import { getStoredSession } from "@/lib/supabaseAuth";
import {
  RFQ_STATUS_LABELS, RFQ_TIMELINE_LABELS, RFQ_TYPE_LABELS, rfqLabel,
} from "@/lib/rfqLabels";
import {
  OUTCOME_LABELS, PIPELINE_STAGE_LABELS, pipelineStage, reachedDepth, todayInIndia,
  type PipelineStage, type PipelineSummary as Summary, type RfqOutcome,
} from "@/lib/rfqPipeline";
import PipelineSummary, { StageBadge, type StageFilter } from "./_components/PipelineSummary";
import RfqTracking, { type Note, type Tracking } from "./_components/RfqTracking";

/** The admin status shows CANCELLED as REJECTED; the pipeline needs the stored value. */
function toDbStatus(adminStatus: string) {
  return adminStatus === "REJECTED" ? "CANCELLED" : adminStatus;
}

const STATUS_META: Record<string, { bg: string; color: string; dot: string }> = {
  RFQ_REQUESTED: { bg: "#faf5ff", color: "#7e22ce", dot: "#a855f7"  },
  ACCEPTED:      { bg: "#f0fdf4", color: "#15803d", dot: "#22c55e"  },
  REJECTED:      { bg: "#fef2f2", color: "#991b1b", dot: "#ef4444"  },
};
const OTHER_STATUS = { bg: "#f3f4f6", color: "#4b5563", dot: "#9ca3af" };

type Lead = {
  id: string; type: "GLOBAL" | "DIRECT";
  name: string; email: string; phone: string;
  title: string; requirementType: string; category: string;
  quantity: string; country: string; timeline: string; details: string;
  buyerId: string; vendorId: string; productId: string;
  status: string; createdAt: string; rawDate: Date;
  hasQuote: boolean; outcome: RfqOutcome; followUpOn: string;
};

function leadStage(lead: Pick<Lead, "vendorId" | "status" | "hasQuote" | "outcome">): PipelineStage {
  return pipelineStage({ vendorId: lead.vendorId, dbStatus: toDbStatus(lead.status), hasQuote: lead.hasQuote, outcome: lead.outcome });
}

type RfqDetail = {
  id: string; type: "GLOBAL" | "DIRECT"; status: string;
  title: string; requirementType: string; category: string;
  quantity: string; country: string; timeline: string; details: string;
  createdAt: string; updatedAt: string;
  buyer: { id: string; name: string; email: string; phone: string; company: string; designation: string; location: string; website: string; adminHref: string };
  product: { id: string; title: string; href: string } | null;
  vendor: { id: string; name: string; href: string; adminHref: string; hasLogin: boolean } | null;
  vendorResponse: { price: number | null; currency: string; deliveryTimeline: string; message: string; respondedAt: string | null } | null;
  contactShared: boolean;
  hasQuote: boolean;
  stage: PipelineStage;
  trackingAvailable: boolean;
  tracking: Tracking;
  notes: Note[];
};

function formatDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

/**
 * WhatsApp needs the number with country code and digits only. Indian numbers
 * written as 10 digits, or with a leading 0 (098765…), get the 91 prefix.
 */
function whatsappHref(phone: string) {
  let digits = phone.replace(/\D/g, "").replace(/^00/, "");
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length < 10) return "";
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`;
}

export default function LeadsPage() {
  const [leads,      setLeads]      = useState<Lead[]>([]);
  const [filtered,   setFiltered]   = useState<Lead[]>([]);
  const [activeTab,  setActiveTab]  = useState("ALL");
  const [nextOffset, setNextOffset] = useState(0);
  const [hasMore,    setHasMore]    = useState(true);
  const [loading,    setLoading]    = useState(false);
  const [dateFrom,   setDateFrom]   = useState("");
  const [dateTo,     setDateTo]     = useState("");
  const [error,      setError]      = useState("");

  const [openId,        setOpenId]        = useState<string | null>(null);
  const [detail,        setDetail]        = useState<RfqDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError,   setDetailError]   = useState("");
  const [savingStatus,  setSavingStatus]  = useState(false);
  const requestedId = useRef<string | null>(null);
  const closeButton = useRef<HTMLButtonElement | null>(null);

  const [summary,           setSummary]           = useState<Summary | null>(null);
  const [trackingAvailable, setTrackingAvailable] = useState(true);
  const [stageFilter,       setStageFilter]       = useState<StageFilter>(null);

  const pageSize = 15;

  useEffect(() => { loadLeads(false); loadSummary(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadSummary() {
    try {
      const session = getStoredSession();
      if (!session) return;
      const res = await fetch("/api/admin/leads/summary", { headers: { Authorization: `Bearer ${session.accessToken}` } });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error?.message || "Unable to load the RFQ pipeline.");
      setSummary(payload.summary);
      setTrackingAvailable(Boolean(payload.trackingAvailable));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load the RFQ pipeline.");
    }
  }

  /**
   * Stage filters must cover every RFQ, not just the loaded page, so picking
   * one loads the remaining pages first (the list is small; 100 per request).
   */
  async function loadAllLeads() {
    const session = getStoredSession();
    if (!session) return;
    setLoading(true);
    try {
      const all: Lead[] = [];
      for (let offset = 0; offset < 10_000;) {
        const res = await fetch(`/api/admin/leads?${new URLSearchParams({ limit: "100", offset: String(offset) })}`, {
          headers: { Authorization: `Bearer ${session.accessToken}` },
        });
        const payload = await res.json();
        if (!res.ok) throw new Error(payload?.error?.message || "Unable to load leads.");
        const page: Lead[] = (payload.leads || []).map(normalizeRFQ);
        all.push(...page);
        offset += page.length;
        if (!payload.hasMore || !page.length) break;
      }
      setLeads(all);
      setNextOffset(all.length);
      setHasMore(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load leads.");
    } finally { setLoading(false); }
  }

  function selectStage(stage: StageFilter) {
    setStageFilter(stage);
    if (stage && hasMore) loadAllLeads();
  }

  async function loadLeads(next = false) {
    if (loading) return;
    setLoading(true);
    try {
      const session = getStoredSession();
      if (!session) throw new Error("Please login again to load leads.");
      const offset = next ? nextOffset : 0;
      const res = await fetch(
        `/api/admin/leads?${new URLSearchParams({ limit: String(pageSize), offset: String(offset) })}`,
        { headers: { Authorization: `Bearer ${session.accessToken}` } },
      );
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error?.message || "Unable to load leads.");
      const newLeads: Lead[] = (payload.leads || []).map(normalizeRFQ);
      setLeads(prev => {
        const merged = next ? [...prev, ...newLeads] : newLeads;
        return Array.from(new Map(merged.map(item => [item.id, item])).values());
      });
      setNextOffset(payload.nextOffset || offset + newLeads.length);
      setHasMore(Boolean(payload.hasMore));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load leads.");
    } finally { setLoading(false); }
  }

  function normalizeRFQ(raw: Record<string, unknown>): Lead {
    const d = raw as Record<string, string>;
    return {
      hasQuote:        Boolean(raw.hasQuote),
      outcome:         (["WON", "LOST"].includes(d.outcome) ? d.outcome : "OPEN") as RfqOutcome,
      followUpOn:      d.followUpOn || "",
      id:              d.id,
      type:            d.type === "DIRECT" ? "DIRECT" : "GLOBAL",
      name:            d.name || "",
      email:           d.email || "",
      phone:           d.phone || "",
      title:           d.title || "",
      requirementType: d.requirementType || "",
      category:        d.category || "",
      quantity:        d.quantity || "",
      country:         d.country || "",
      timeline:        d.timeline || "",
      details:         d.details || "",
      buyerId:         d.buyerId || "",
      vendorId:        d.vendorId || "",
      productId:       d.productId || "",
      status:          d.status,
      createdAt:       d.createdAt || "",
      rawDate:         d.rawDate ? new Date(d.rawDate) : new Date(),
    };
  }

  useEffect(() => {
    let data = [...leads];
    if (activeTab !== "ALL") data = data.filter(l => l.type === activeTab);
    // Local-time day boundaries. new Date("YYYY-MM-DD") is midnight UTC
    // (5:30 am in India), which dropped early-morning RFQs from "from", and
    // "to" must include the whole day.
    if (dateFrom) data = data.filter(l => l.rawDate >= new Date(`${dateFrom}T00:00:00`));
    if (dateTo)   data = data.filter(l => l.rawDate <= new Date(`${dateTo}T23:59:59.999`));
    if (stageFilter === "FOLLOW_UP_DUE") {
      const today = todayInIndia();
      data = data.filter(l => {
        const stage = leadStage(l);
        return stage !== "WON" && stage !== "LOST" && stage !== "REJECTED" && Boolean(l.followUpOn) && l.followUpOn <= today;
      });
    } else if (stageFilter) {
      data = data.filter(l => leadStage(l) === stageFilter);
    }
    setFiltered(data);
  }, [activeTab, dateFrom, dateTo, leads, stageFilter]);

  async function openDetail(id: string) {
    // Only the most recently opened RFQ may update the panel; a slower earlier
    // request must not overwrite it.
    requestedId.current = id;
    setOpenId(id); setDetail(null); setDetailError(""); setDetailLoading(true);
    try {
      const session = getStoredSession();
      if (!session) throw new Error("Please login again.");
      const res = await fetch(`/api/admin/leads/${id}`, { headers: { Authorization: `Bearer ${session.accessToken}` } });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error?.message || "Unable to load this RFQ.");
      if (requestedId.current === id) setDetail(payload.rfq);
    } catch (e) {
      if (requestedId.current === id) setDetailError(e instanceof Error ? e.message : "Unable to load this RFQ.");
    } finally {
      if (requestedId.current === id) setDetailLoading(false);
    }
  }

  function closeDetail() { requestedId.current = null; setOpenId(null); setDetail(null); setDetailError(""); setDetailLoading(false); }

  useEffect(() => {
    if (!openId) return;
    closeButton.current?.focus(); // keyboard users land in the panel
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeDetail(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openId]);

  async function updateStatus(id: string, status: "ACCEPTED" | "REJECTED" | "OPEN") {
    const session = getStoredSession();
    if (!session) { setError("Please login again."); return; }
    setSavingStatus(true);
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${session.accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error?.message || "Unable to update the RFQ status.");
      const saved: string = payload.status;
      setLeads(prev => prev.map(l => l.id === id ? { ...l, status: saved } : l));
      setDetail(prev => prev && prev.id === id
        ? { ...prev, status: saved, stage: pipelineStage({ vendorId: prev.vendor?.id, dbStatus: toDbStatus(saved), hasQuote: prev.hasQuote, outcome: prev.tracking.outcome }) }
        : prev);
      setError("");
      loadSummary(); // the funnel counts depend on status
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update the RFQ status.");
    } finally { setSavingStatus(false); }
  }

  async function exportExcel() {
    const XLSX = await import("xlsx");
    const rows = filtered.map(l => ({
      "Date": l.rawDate.toLocaleString("en-IN"),
      "Pipeline stage": PIPELINE_STAGE_LABELS[leadStage(l)],
      "Outcome": OUTCOME_LABELS[l.outcome],
      "Next follow-up": l.followUpOn,
      "Status": rfqLabel(RFQ_STATUS_LABELS, l.status),
      "Type": l.type === "DIRECT" ? "Sent to a vendor" : "General (no vendor)",
      "Buyer name": l.name,
      "Email": l.email,
      "Phone": l.phone,
      "Requirement": l.title,
      "Product or service": rfqLabel(RFQ_TYPE_LABELS, l.requirementType),
      "Category": l.category,
      "Quantity": l.quantity,
      "Delivery location": l.country,
      "Timeline": rfqLabel(RFQ_TIMELINE_LABELS, l.timeline),
      "Additional details": l.details,
      "RFQ ID": l.id,
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook  = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "RFQs");
    XLSX.writeFile(workbook, `rfqs-${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  const globalCount = leads.filter(l => l.type === "GLOBAL").length;
  const directCount = leads.filter(l => l.type === "DIRECT").length;

  function StatusBadge({ status }: { status: string }) {
    const sm = STATUS_META[status] || OTHER_STATUS;
    return (
      <span className="ald-badge" style={{ background: sm.bg, color: sm.color }}>
        <span style={{ width: 5, height: 5, borderRadius: "50%", background: sm.dot }} />
        {rfqLabel(RFQ_STATUS_LABELS, status)}
      </span>
    );
  }

  function StatusActions({ id, status, compact }: { id: string; status: string; compact?: boolean }) {
    return (
      <div className="ald-act-wrap" onClick={e => e.stopPropagation()}>
        {status !== "ACCEPTED" && (
          <button className="ald-btn-accept" disabled={savingStatus} onClick={() => updateStatus(id, "ACCEPTED")}>
            <CheckCircle2 size={11} />Accept
          </button>
        )}
        {status !== "REJECTED" && (
          <button className="ald-btn-reject" disabled={savingStatus} onClick={() => updateStatus(id, "REJECTED")}>
            <XCircle size={11} />Reject
          </button>
        )}
        {(status === "ACCEPTED" || status === "REJECTED") && (
          <button className="ald-btn-reset" disabled={savingStatus} onClick={() => updateStatus(id, "OPEN")} title="Mark as new again">
            <RotateCcw size={11} />{compact ? "" : "Reset"}
          </button>
        )}
      </div>
    );
  }

  function Field({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
    return (
      <div className={`ald-field${wide ? " wide" : ""}`}>
        <p className="ald-field-label">{label}</p>
        <p className="ald-field-value">{value || <span className="ald-muted">Not given</span>}</p>
      </div>
    );
  }

  return (
    <>
      <style>{`
        .ald-page{display:flex;flex-direction:column;gap:18px;padding-bottom:40px}
        .ald-hero{background:linear-gradient(135deg,#0a1a10 0%,#0f2318 60%,#0c1e13 100%);border-radius:22px;padding:22px 26px;position:relative;overflow:hidden}
        .ald-hero::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 380px 230px at 90% 50%,rgba(22,163,74,.18) 0%,transparent 65%);pointer-events:none}
        .ald-hero-inner{position:relative;z-index:1;display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
        .ald-hero-title{font-size:21px;font-weight:900;color:#fff;margin:0 0 3px;letter-spacing:-.025em}
        .ald-hero-sub{font-size:13px;color:rgba(255,255,255,.38);margin:0}
        .ald-hero-stats{display:flex;gap:20px}
        .ald-hero-stat{text-align:right}
        .ald-hero-stat-val{font-size:26px;font-weight:900;color:#4ade80;letter-spacing:-.03em;line-height:1;margin:0;font-variant-numeric:tabular-nums}
        .ald-hero-stat-label{font-size:10.5px;color:rgba(255,255,255,.3);margin:3px 0 0;font-weight:600;text-transform:uppercase;letter-spacing:.05em}

        .ald-bar{background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:18px;padding:14px 16px;display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between}
        .ald-tabs{display:flex;gap:4px;background:#f3f4f6;border-radius:50px;padding:3px}
        .ald-tab{padding:7px 16px;border-radius:50px;font-size:12.5px;font-weight:700;border:none;cursor:pointer;font-family:inherit;background:transparent;color:#6b7280;transition:all .15s}
        .ald-tab.on{background:#fff;color:#111;box-shadow:0 1px 4px rgba(0,0,0,.1)}
        .ald-filters{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
        .ald-date{display:flex;align-items:center;gap:7px;border:1.5px solid rgba(0,0,0,.1);border-radius:12px;padding:7px 12px;font-size:13px;background:#fff}
        .ald-date input{border:none;outline:none;font-size:13px;font-family:inherit;background:transparent;color:#374151}
        .ald-export{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:50px;font-size:12.5px;font-weight:700;background:#16a34a;color:#fff;border:none;cursor:pointer;font-family:inherit;box-shadow:0 2px 8px rgba(22,163,74,.2);transition:all .15s}
        .ald-export:hover{background:#15803d}
        .ald-legend{font-size:12px;color:#6b7280;margin:0;line-height:1.5}
        .ald-legend b{color:#374151}

        .ald-err{background:#fef2f2;border:1px solid rgba(220,38,38,.15);border-radius:14px;padding:11px 15px;font-size:13px;color:#b91c1c;display:flex;justify-content:space-between;gap:12px;align-items:center}
        .ald-err button{background:none;border:none;color:#b91c1c;cursor:pointer;padding:2px;display:flex}

        .ald-table-wrap{background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:20px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.04)}
        .ald-table{width:100%;border-collapse:collapse;font-size:13px;min-width:820px}
        .ald-table th{text-align:left;font-size:11px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:.05em;padding:12px 16px;border-bottom:1px solid #f3f4f6;background:#fafafa}
        .ald-table td{padding:11px 16px;border-bottom:1px solid #f9fafb;vertical-align:middle;color:#374151}
        .ald-table tbody tr{cursor:pointer}
        .ald-table tr:last-child td{border-bottom:none}
        .ald-table tbody tr:hover td{background:#f8faf9}
        .ald-table tbody tr:focus-visible{outline:2px solid #16a34a;outline-offset:-2px}
        .ald-avatar{width:32px;height:32px;border-radius:10px;background:#f0fdf4;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#16a34a;flex-shrink:0}
        .ald-badge{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:50px;font-size:11px;font-weight:700;white-space:nowrap}
        .ald-type-global{background:#eff6ff;color:#3b82f6}
        .ald-type-direct{background:#f0fdf4;color:#16a34a}
        .ald-follow{font-size:11px;font-weight:600;color:#6b7280;margin:4px 0 0;white-space:nowrap}
        .ald-follow.due{color:#b45309;font-weight:800}
        .ald-req{max-width:230px}
        .ald-req-title{font-weight:600;color:#111;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0}
        .ald-req-sub{font-size:11.5px;color:#9ca3af;margin:2px 0 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

        .ald-act-wrap{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
        .ald-btn-view,.ald-btn-accept,.ald-btn-reject,.ald-btn-reset{display:inline-flex;align-items:center;gap:3px;padding:5px 12px;border-radius:50px;font-size:11.5px;font-weight:700;cursor:pointer;font-family:inherit;border:none;white-space:nowrap;transition:opacity .15s,background .15s}
        .ald-btn-view{background:#eff6ff;color:#2563eb}
        .ald-btn-view:hover{background:#dbeafe}
        .ald-btn-accept{background:#16a34a;color:#fff}
        .ald-btn-accept:hover{opacity:.85}
        .ald-btn-reject{background:#fef2f2;color:#dc2626}
        .ald-btn-reject:hover{background:#fee2e2}
        .ald-btn-reset{background:#f3f4f6;color:#4b5563}
        .ald-btn-reset:hover{background:#e5e7eb}
        .ald-act-wrap button:disabled{opacity:.5;cursor:wait}

        .ald-more{display:inline-flex;align-items:center;gap:6px;padding:9px 20px;border-radius:50px;font-size:13px;font-weight:700;background:#fff;border:1.5px solid rgba(0,0,0,.1);color:#374151;cursor:pointer;font-family:inherit;transition:all .15s}
        .ald-more:hover{background:#f9fafb}
        .ald-empty{padding:40px 24px;text-align:center;font-size:13.5px;color:#9ca3af}
        .ald-loading{padding:24px;text-align:center;font-size:13px;color:#9ca3af}

        /* Detail panel */
        .ald-overlay{position:fixed;inset:0;background:rgba(10,20,14,.45);backdrop-filter:blur(2px);z-index:60}
        .ald-panel{position:fixed;top:0;right:0;bottom:0;width:min(560px,100vw);background:#fff;z-index:61;display:flex;flex-direction:column;box-shadow:-12px 0 40px rgba(0,0,0,.18)}
        .ald-panel-head{padding:18px 22px 14px;border-bottom:1px solid #f3f4f6;display:flex;gap:12px;align-items:flex-start;justify-content:space-between}
        .ald-panel-title{font-size:17px;font-weight:800;color:#111;margin:0 0 6px;line-height:1.3;overflow-wrap:anywhere}
        .ald-panel-meta{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12px;color:#6b7280}
        .ald-close{background:#f3f4f6;border:none;border-radius:10px;width:34px;height:34px;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0}
        .ald-close:hover{background:#e5e7eb}
        .ald-panel-body{flex:1;overflow-y:auto;padding:18px 22px 24px;display:flex;flex-direction:column;gap:18px}
        .ald-panel-foot{padding:14px 22px;border-top:1px solid #f3f4f6;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
        .ald-section{display:flex;flex-direction:column;gap:10px}
        .ald-section-title{font-size:11px;font-weight:800;color:#9ca3af;text-transform:uppercase;letter-spacing:.06em;margin:0;display:flex;align-items:center;gap:6px}
        .ald-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px}
        @media(max-width:480px){.ald-grid{grid-template-columns:1fr}}
        .ald-field.wide{grid-column:1/-1}
        .ald-field-label{font-size:11.5px;font-weight:600;color:#6b7280;margin:0 0 2px}
        .ald-field-value{font-size:13.5px;color:#111;margin:0;overflow-wrap:anywhere;line-height:1.45}
        .ald-muted{color:#9ca3af;font-style:italic}
        .ald-details{background:#f8faf9;border:1px solid rgba(0,0,0,.06);border-radius:12px;padding:12px 14px;font-size:13.5px;color:#1f2937;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;margin:0}
        .ald-contact-row{display:flex;gap:8px;flex-wrap:wrap}
        .ald-contact{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:50px;font-size:12.5px;font-weight:700;text-decoration:none;border:1.5px solid rgba(0,0,0,.08);color:#374151;background:#fff}
        .ald-contact:hover{border-color:#16a34a;color:#15803d}
        .ald-link{color:#15803d;font-size:13px;font-weight:700;text-decoration:none;display:inline-flex;align-items:center;gap:4px;width:fit-content}
        .ald-link:hover{text-decoration:underline}
        .ald-note{border-radius:12px;padding:11px 13px;font-size:12.5px;line-height:1.5;display:flex;gap:9px;align-items:flex-start}
        .ald-note-warn{background:#fffbeb;border:1px solid rgba(217,119,6,.2);color:#92400e}
        .ald-note-ok{background:#f0fdf4;border:1px solid rgba(22,163,74,.15);color:#166534}
        .ald-id{font-size:11px;color:#9ca3af;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
      `}</style>

      <div className="ald-page">

        {/* Hero */}
        <div className="ald-hero">
          <div className="ald-hero-inner">
            <div>
              <h1 className="ald-hero-title">Leads & RFQs</h1>
              <p className="ald-hero-sub">All customer inquiries and quote requests. Click any row to see every detail.</p>
            </div>
            <div className="ald-hero-stats">
              <div className="ald-hero-stat">
                <p className="ald-hero-stat-val">{leads.length}</p>
                <p className="ald-hero-stat-label">Total</p>
              </div>
              <div className="ald-hero-stat">
                <p className="ald-hero-stat-val" style={{ color: "#93c5fd" }}>{globalCount}</p>
                <p className="ald-hero-stat-label">Global</p>
              </div>
              <div className="ald-hero-stat">
                <p className="ald-hero-stat-val">{directCount}</p>
                <p className="ald-hero-stat-label">Direct</p>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="ald-err" role="alert">
            <span>{error}</span>
            <button onClick={() => setError("")} aria-label="Dismiss"><X size={14} /></button>
          </div>
        )}

        <PipelineSummary summary={summary} trackingAvailable={trackingAvailable} active={stageFilter} onSelect={selectStage} />

        {/* Filter bar */}
        <div className="ald-bar">
          <div className="ald-tabs">
            {["ALL", "GLOBAL", "DIRECT"].map(t => (
              <button key={t} onClick={() => setActiveTab(t)} className={`ald-tab${activeTab === t ? " on" : ""}`}>{t}</button>
            ))}
          </div>
          <div className="ald-filters">
            <div className="ald-date">
              <CalendarDays size={14} color="#9ca3af" />
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} aria-label="From date" />
            </div>
            <div className="ald-date">
              <CalendarDays size={14} color="#9ca3af" />
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} aria-label="To date" />
            </div>
            <button onClick={exportExcel} className="ald-export">
              <FileSpreadsheet size={14} /> Export Excel
            </button>
          </div>
          <p className="ald-legend" style={{ flexBasis: "100%" }}>
            <b>Global</b>: a general requirement, not sent to any vendor yet. <b>Direct</b>: sent from a product or vendor page to that vendor.
          </p>
        </div>

        {/* Table */}
        <div className="ald-table-wrap" style={{ overflowX: "auto" }}>
          <table className="ald-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Requirement</th>
                <th>Qty</th>
                <th>Location</th>
                <th>Stage</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(l => {
                const initials = (l.name || "?").slice(0, 2).toUpperCase();
                return (
                  <tr
                    key={l.id}
                    tabIndex={0}
                    onClick={() => openDetail(l.id)}
                    // Only when the row itself is focused: Enter on a button
                    // inside the row must just press that button. preventDefault
                    // stops the same key press from also "clicking" the panel's
                    // Close button, which receives focus as the panel opens.
                    onKeyDown={e => {
                      if (e.key !== "Enter" || e.target !== e.currentTarget) return;
                      e.preventDefault();
                      openDetail(l.id);
                    }}
                    aria-label={`View RFQ from ${l.name || "unknown buyer"}: ${l.title}`}
                  >
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                        <div className="ald-avatar">{initials}</div>
                        <div style={{ minWidth: 0 }}>
                          <p style={{ fontWeight: 600, color: "#111", margin: 0 }}>{l.name || "—"}</p>
                          <p style={{ fontSize: 11.5, color: "#9ca3af", margin: 0 }}>{l.email || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="ald-req">
                      <p className="ald-req-title">{l.title || "—"}</p>
                      <p className="ald-req-sub">{l.details || rfqLabel(RFQ_TYPE_LABELS, l.requirementType) || ""}</p>
                    </td>
                    <td>{l.quantity || "—"}</td>
                    <td style={{ textTransform: "capitalize" }}>{l.country || "—"}</td>
                    <td>
                      <StageBadge stage={leadStage(l)} />
                      {l.followUpOn && !["WON", "LOST", "REJECTED"].includes(leadStage(l)) && (
                        <p className={`ald-follow${l.followUpOn <= todayInIndia() ? " due" : ""}`}>
                          Follow up {new Date(`${l.followUpOn}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                        </p>
                      )}
                    </td>
                    <td><StatusBadge status={l.status} /></td>
                    <td style={{ fontSize: 11.5, color: "#9ca3af", whiteSpace: "nowrap" }}>{l.createdAt}</td>
                    <td>
                      <div className="ald-act-wrap" onClick={e => e.stopPropagation()}>
                        <button className="ald-btn-view" onClick={() => openDetail(l.id)}><Eye size={11} />View</button>
                        <StatusActions id={l.id} status={l.status} compact />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && !loading && <div className="ald-empty">No leads found.</div>}
          {loading && <div className="ald-loading">Loading leads…</div>}
        </div>

        {/* Load more */}
        {hasMore && (
          <div>
            <button onClick={() => loadLeads(true)} className="ald-more" disabled={loading}>
              {loading ? "Loading…" : <><ArrowRight size={14} /> Load More</>}
            </button>
          </div>
        )}

      </div>

      {/* Detail panel */}
      {openId && (
        <>
          <div className="ald-overlay" onClick={closeDetail} />
          <aside className="ald-panel" role="dialog" aria-modal="true" aria-label="RFQ details">
            <div className="ald-panel-head">
              <div style={{ minWidth: 0 }}>
                <p className="ald-panel-title">{detail?.title || (detailLoading ? "Loading RFQ…" : "RFQ")}</p>
                {detail && (
                  <div className="ald-panel-meta">
                    <StageBadge stage={detail.stage} />
                    <StatusBadge status={detail.status} />
                    <span className={`ald-badge ${detail.type === "GLOBAL" ? "ald-type-global" : "ald-type-direct"}`}>
                      {detail.type === "GLOBAL" ? <Globe size={10} /> : <Users size={10} />}{detail.type}
                    </span>
                    <span>Submitted {formatDateTime(detail.createdAt)}</span>
                  </div>
                )}
              </div>
              <button ref={closeButton} className="ald-close" onClick={closeDetail} aria-label="Close"><X size={16} color="#374151" /></button>
            </div>

            <div className="ald-panel-body">
              {detailLoading && <p className="ald-loading">Loading…</p>}
              {detailError && <div className="ald-err" role="alert"><span>{detailError}</span></div>}

              {detail && (
                <>
                  <RfqTracking
                    key={detail.id}
                    rfqId={detail.id}
                    stage={detail.stage}
                    reachedDepth={reachedDepth({ vendorId: detail.vendor?.id, dbStatus: toDbStatus(detail.status), hasQuote: detail.hasQuote, outcome: detail.tracking.outcome })}
                    tracking={detail.tracking}
                    notes={detail.notes}
                    available={detail.trackingAvailable}
                    onSaved={(tracking, stage) => {
                      setDetail(prev => prev && prev.id === detail.id ? { ...prev, tracking, stage } : prev);
                      setLeads(prev => prev.map(l => l.id === detail.id ? { ...l, outcome: tracking.outcome, followUpOn: tracking.followUpOn } : l));
                      loadSummary();
                    }}
                    onNoteAdded={note => setDetail(prev => prev && prev.id === detail.id ? { ...prev, notes: [note, ...prev.notes] } : prev)}
                  />

                  <section className="ald-section">
                    <p className="ald-section-title"><Package size={12} />Requirement</p>
                    <div className="ald-grid">
                      <Field label="What they need" value={detail.title} wide />
                      <Field label="Product or service" value={rfqLabel(RFQ_TYPE_LABELS, detail.requirementType)} />
                      <Field label="Category" value={detail.category} />
                      <Field label="Estimated quantity" value={detail.quantity} />
                      <Field label="Delivery location" value={detail.country} />
                      <Field label="Required timeline" value={rfqLabel(RFQ_TIMELINE_LABELS, detail.timeline)} />
                    </div>
                    <div>
                      <p className="ald-field-label">Additional details</p>
                      {detail.details
                        ? <p className="ald-details">{detail.details}</p>
                        : <p className="ald-field-value"><span className="ald-muted">The buyer didn&apos;t add any details.</span></p>}
                    </div>
                  </section>

                  <section className="ald-section">
                    <p className="ald-section-title"><Building2 size={12} />Buyer</p>
                    <div className="ald-grid">
                      <Field label="Name" value={detail.buyer.name} />
                      <Field label="Company" value={detail.buyer.company} />
                      <Field label="Designation" value={detail.buyer.designation} />
                      <Field label="Location" value={detail.buyer.location} />
                      <Field label="Email" value={detail.buyer.email} />
                      <Field label="Phone" value={detail.buyer.phone} />
                    </div>
                    <div className="ald-contact-row">
                      {detail.buyer.email && <a className="ald-contact" href={`mailto:${detail.buyer.email}?subject=${encodeURIComponent(`Your requirement: ${detail.title}`)}`}><Mail size={13} />Email</a>}
                      {detail.buyer.phone && <a className="ald-contact" href={`tel:${detail.buyer.phone.replace(/[^\d+]/g, "")}`}><Phone size={13} />Call</a>}
                      {detail.buyer.phone && whatsappHref(detail.buyer.phone) && <a className="ald-contact" href={whatsappHref(detail.buyer.phone)} target="_blank" rel="noopener noreferrer"><MessageCircle size={13} />WhatsApp</a>}
                      {detail.buyer.adminHref && <a className="ald-contact" href={detail.buyer.adminHref}><Building2 size={13} />Buyer profile</a>}
                    </div>
                    {!detail.buyer.adminHref && (
                      <p className="ald-field-label" style={{ margin: 0 }}>Submitted without a buyer account, so there&apos;s no company profile.</p>
                    )}
                  </section>

                  <section className="ald-section">
                    <p className="ald-section-title"><Users size={12} />Product and vendor</p>
                    {detail.product && (
                      <Field label="Product the buyer chose" value={detail.product.title || "Product"} />
                    )}
                    {detail.product && (
                      <a className="ald-link" href={detail.product.href} target="_blank" rel="noopener noreferrer">Open product page <ExternalLink size={12} /></a>
                    )}
                    {detail.vendor ? (
                      <>
                        <Field label="Sent to vendor" value={detail.vendor.name} />
                        <div className="ald-contact-row">
                          <a className="ald-contact" href={detail.vendor.adminHref}><Building2 size={13} />Vendor in admin</a>
                          <a className="ald-contact" href={detail.vendor.href} target="_blank" rel="noopener noreferrer"><ExternalLink size={13} />Public profile</a>
                        </div>
                        {detail.vendor.hasLogin ? (
                          <div className="ald-note ald-note-ok"><CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: 1 }} /><span>This vendor has an account, so the RFQ appears in their Enquiries when they log in. They get no email about it.</span></div>
                        ) : (
                          <div className="ald-note ald-note-warn"><AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} /><span>This vendor hasn&apos;t claimed their profile, so nobody can see this RFQ in a vendor dashboard. Contact the vendor directly.</span></div>
                        )}
                      </>
                    ) : (
                      <div className="ald-note ald-note-warn"><AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} /><span>Not sent to any vendor. This is a general requirement, so no vendor can see it yet. Accepting it only changes its status here.</span></div>
                    )}
                  </section>

                  {detail.vendorResponse && (
                    <section className="ald-section">
                      <p className="ald-section-title"><CheckCircle2 size={12} />Vendor quote</p>
                      <div className="ald-grid">
                        <Field label="Price" value={detail.vendorResponse.price != null ? `${detail.vendorResponse.currency || "INR"} ${detail.vendorResponse.price}` : ""} />
                        <Field label="Delivery timeline" value={detail.vendorResponse.deliveryTimeline} />
                        <Field label="Message" value={detail.vendorResponse.message} wide />
                        <Field label="Responded" value={detail.vendorResponse.respondedAt ? formatDateTime(detail.vendorResponse.respondedAt) : ""} />
                        <Field label="Contact shared with buyer" value={detail.contactShared ? "Yes" : "No"} />
                      </div>
                    </section>
                  )}

                  <p className="ald-id">RFQ ID {detail.id} · Last updated {formatDateTime(detail.updatedAt)}</p>
                </>
              )}
            </div>

            {detail && (
              <div className="ald-panel-foot">
                <span style={{ fontSize: 12, color: "#6b7280" }}>Status: <b style={{ color: "#111" }}>{rfqLabel(RFQ_STATUS_LABELS, detail.status)}</b></span>
                <StatusActions id={detail.id} status={detail.status} />
              </div>
            )}
          </aside>
        </>
      )}
    </>
  );
}
