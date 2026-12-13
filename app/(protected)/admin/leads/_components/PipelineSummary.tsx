"use client";

import { BellRing, IndianRupee } from "lucide-react";
import {
  PIPELINE_STAGE_LABELS, percent,
  type PipelineStage, type PipelineSummary as Summary,
} from "@/lib/rfqPipeline";

export const STAGE_META: Record<PipelineStage, { bg: string; color: string }> = {
  SUBMITTED:      { bg: "#f3f4f6", color: "#4b5563" },
  SENT_TO_VENDOR: { bg: "#eff6ff", color: "#1d4ed8" },
  QUOTED:         { bg: "#faf5ff", color: "#7e22ce" },
  ACCEPTED:       { bg: "#fefce8", color: "#a16207" },
  WON:            { bg: "#f0fdf4", color: "#15803d" },
  LOST:           { bg: "#fef2f2", color: "#b91c1c" },
  REJECTED:       { bg: "#fef2f2", color: "#991b1b" },
};

export function StageBadge({ stage }: { stage: PipelineStage }) {
  const meta = STAGE_META[stage];
  return (
    <span className="ald-badge" style={{ background: meta.bg, color: meta.color }}>
      {PIPELINE_STAGE_LABELS[stage]}
    </span>
  );
}

export type StageFilter = PipelineStage | "FOLLOW_UP_DUE" | null;

const FILTER_ORDER: PipelineStage[] = ["SUBMITTED", "SENT_TO_VENDOR", "QUOTED", "ACCEPTED", "WON", "LOST", "REJECTED"];

/**
 * The funnel (how many RFQs reached each step, cumulative) and, below it,
 * clickable chips for where RFQs are right now.
 */
export default function PipelineSummary({
  summary, trackingAvailable, active, onSelect,
}: {
  summary: Summary | null;
  trackingAvailable: boolean;
  active: StageFilter;
  onSelect: (stage: StageFilter) => void;
}) {
  if (!summary) {
    return <div className="pls-card"><p className="pls-loading">Loading the RFQ pipeline…</p></div>;
  }

  const steps = [
    { label: "Submitted", value: summary.total, hint: "All RFQs" },
    { label: "Sent to a vendor", value: summary.reached.sentToVendor, hint: "A vendor can see it" },
    { label: "Quoted", value: summary.reached.quoted, hint: "Vendor sent a price" },
    { label: "Buyer accepted", value: summary.reached.accepted, hint: "Buyer accepted a quote" },
    { label: "Product delivered", value: summary.reached.delivered, hint: "Confirmed by an admin" },
  ];

  return (
    <div className="pls-card">
      <style>{`
        .pls-card{background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:20px;padding:16px 18px;box-shadow:0 2px 8px rgba(0,0,0,.04);display:flex;flex-direction:column;gap:14px}
        .pls-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}
        .pls-title{font-size:14px;font-weight:800;color:#111;margin:0}
        .pls-sub{font-size:12px;color:#6b7280;margin:0}
        .pls-loading{font-size:13px;color:#9ca3af;margin:0}
        .pls-funnel{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;align-items:stretch}
        @media(max-width:900px){.pls-funnel{grid-template-columns:repeat(2,minmax(0,1fr))}}
        .pls-step{position:relative;background:#f8faf9;border:1px solid rgba(0,0,0,.05);border-radius:14px;padding:11px 12px;display:flex;flex-direction:column;gap:2px;min-width:0}
        .pls-step.last{background:#f0fdf4;border-color:rgba(22,163,74,.2)}
        .pls-step-val{font-size:24px;font-weight:900;color:#111;line-height:1.05;letter-spacing:-.02em;font-variant-numeric:tabular-nums;margin:0}
        .pls-step.last .pls-step-val{color:#15803d}
        .pls-step-label{font-size:12px;font-weight:700;color:#374151;margin:0}
        .pls-step-hint{font-size:11px;color:#9ca3af;margin:0}
        .pls-step-pct{position:absolute;top:10px;right:11px;font-size:11px;font-weight:800;color:#6b7280;font-variant-numeric:tabular-nums}
        .pls-side{display:flex;gap:8px;flex-wrap:wrap}
        .pls-pill{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:50px;font-size:12px;font-weight:700;border:1.5px solid rgba(0,0,0,.08);background:#fff;color:#374151;cursor:pointer;font-family:inherit}
        .pls-pill:hover{border-color:#16a34a}
        .pls-pill.on{background:#111;color:#fff;border-color:#111}
        .pls-pill .n{font-variant-numeric:tabular-nums;opacity:.75}
        .pls-pill.due{border-color:rgba(217,119,6,.35);color:#92400e;background:#fffbeb}
        .pls-pill.due.on{background:#92400e;color:#fff;border-color:#92400e}
        .pls-pill:focus-visible{outline:2px solid #16a34a;outline-offset:2px}
        .pls-value{display:inline-flex;align-items:center;gap:4px;font-size:12px;color:#15803d;font-weight:800}
        .pls-warn{font-size:12.5px;color:#92400e;background:#fffbeb;border:1px solid rgba(217,119,6,.2);border-radius:12px;padding:9px 12px;margin:0;line-height:1.5}
      `}</style>

      <div className="pls-head">
        <div>
          <p className="pls-title">RFQ pipeline</p>
          <p className="pls-sub">
            How many RFQs reached each step. Percentages are of all RFQs submitted. &quot;Product delivered&quot; also
            counts RFQs your team fulfilled offline, so it can be higher than &quot;Buyer accepted&quot;.
          </p>
        </div>
        {summary.deliveredValue > 0 && (
          <span className="pls-value"><IndianRupee size={12} />{summary.deliveredValue.toLocaleString("en-IN")} delivered</span>
        )}
      </div>

      {!trackingAvailable && (
        <p className="pls-warn">
          Outcome tracking isn&apos;t switched on yet, so &quot;Product delivered&quot; and follow-ups can&apos;t be recorded.
          Run the <b>rfq_tracking</b> database migration in Supabase to turn it on.
        </p>
      )}

      <div className="pls-funnel">
        {steps.map((step, index) => (
          <div key={step.label} className={`pls-step${index === steps.length - 1 ? " last" : ""}`}>
            {index > 0 && <span className="pls-step-pct">{percent(step.value, summary.total)}</span>}
            <p className="pls-step-val">{step.value}</p>
            <p className="pls-step-label">{step.label}</p>
            <p className="pls-step-hint">{step.hint}</p>
          </div>
        ))}
      </div>

      <div className="pls-side" role="group" aria-label="Filter RFQs by current stage">
        <button className={`pls-pill${active === null ? " on" : ""}`} onClick={() => onSelect(null)}>
          All <span className="n">{summary.total}</span>
        </button>
        {FILTER_ORDER.filter(stage => summary.byStage[stage] > 0).map(stage => (
          <button key={stage} className={`pls-pill${active === stage ? " on" : ""}`} onClick={() => onSelect(stage)}>
            {PIPELINE_STAGE_LABELS[stage]} <span className="n">{summary.byStage[stage]}</span>
          </button>
        ))}
        {summary.followUpsDue > 0 && (
          <button className={`pls-pill due${active === "FOLLOW_UP_DUE" ? " on" : ""}`} onClick={() => onSelect("FOLLOW_UP_DUE")}>
            <BellRing size={12} />Follow-ups due <span className="n">{summary.followUpsDue}</span>
          </button>
        )}
      </div>
    </div>
  );
}
