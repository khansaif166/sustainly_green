"use client";

import { useState } from "react";
import { Check, ClipboardCheck, MessageSquarePlus, StickyNote } from "lucide-react";
import { getStoredSession } from "@/lib/supabaseAuth";
import {
  LOST_REASONS, OUTCOME_LABELS, todayInIndia,
  type PipelineStage, type RfqOutcome,
} from "@/lib/rfqPipeline";

export type Tracking = {
  outcome: RfqOutcome;
  lostReason: string;
  dealValue: number | null;
  followUpOn: string;
  outcomeAt: string;
  updatedAt: string;
  updatedBy: string;
};

export type Note = { id: string; body: string; createdAt: string; author: string };

const STEPS: Array<{ key: string; label: string }> = [
  { key: "SUBMITTED", label: "Submitted" },
  { key: "SENT_TO_VENDOR", label: "Sent to vendor" },
  { key: "QUOTED", label: "Quoted" },
  { key: "ACCEPTED", label: "Buyer accepted" },
  { key: "WON", label: "Product delivered" },
];
const STEP_INDEX: Record<PipelineStage, number> = {
  SUBMITTED: 0, SENT_TO_VENDOR: 1, QUOTED: 2, ACCEPTED: 3, WON: 4, LOST: -1, REJECTED: -1,
};

function formatDate(value: string, withTime = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", withTime
    ? { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }
    : { day: "numeric", month: "short", year: "numeric" });
}

/** Splits a stored lost reason ("Other: details") back into its two parts. */
function splitReason(value: string) {
  const match = LOST_REASONS.find(reason => value === reason || value.startsWith(`${reason}: `));
  if (!match) return { reason: "", extra: "" };
  return { reason: match, extra: value.slice(match.length).replace(/^: /, "") };
}

export default function RfqTracking({
  rfqId, stage, reachedDepth, tracking, notes, available, onSaved, onNoteAdded,
}: {
  rfqId: string;
  stage: PipelineStage;
  reachedDepth: number; // furthest recorded step actually passed (0–3), from the RFQ's data
  tracking: Tracking;
  notes: Note[];
  available: boolean;
  onSaved: (tracking: Tracking, stage: PipelineStage) => void;
  onNoteAdded: (note: Note) => void;
}) {
  const initialReason = splitReason(tracking.lostReason);
  const [outcome, setOutcome] = useState<RfqOutcome>(tracking.outcome);
  const [reason, setReason] = useState(initialReason.reason);
  const [reasonExtra, setReasonExtra] = useState(initialReason.extra);
  const [dealValue, setDealValue] = useState(tracking.dealValue == null ? "" : String(tracking.dealValue));
  const [followUpOn, setFollowUpOn] = useState(tracking.followUpOn);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [noteText, setNoteText] = useState("");
  const [addingNote, setAddingNote] = useState(false);
  const [noteError, setNoteError] = useState("");

  const today = todayInIndia();
  const dirty =
    outcome !== tracking.outcome ||
    (outcome === "LOST" && [reason, reasonExtra.trim()].filter(Boolean).join(": ") !== tracking.lostReason) ||
    (outcome === "WON" && dealValue !== (tracking.dealValue == null ? "" : String(tracking.dealValue))) ||
    (outcome === "OPEN" && followUpOn !== tracking.followUpOn);

  async function save() {
    const session = getStoredSession();
    if (!session) { setMessage({ kind: "error", text: "Please login again." }); return; }
    if (outcome === "LOST" && !reason) { setMessage({ kind: "error", text: "Choose why the deal was lost." }); return; }
    setSaving(true); setMessage(null);
    try {
      const res = await fetch(`/api/admin/leads/${rfqId}/tracking`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${session.accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          outcome,
          lostReason: outcome === "LOST" ? [reason, reasonExtra.trim()].filter(Boolean).join(": ") : "",
          dealValue: outcome === "WON" && dealValue.trim() ? Number(dealValue) : null,
          followUpOn: outcome === "OPEN" ? followUpOn : "",
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error?.message || "Unable to save.");
      onSaved(payload.tracking, payload.stage);
      setMessage({ kind: "ok", text: "Saved." });
    } catch (e) {
      setMessage({ kind: "error", text: e instanceof Error ? e.message : "Unable to save." });
    } finally { setSaving(false); }
  }

  async function addNote() {
    const text = noteText.trim();
    if (!text) return;
    const session = getStoredSession();
    if (!session) { setNoteError("Please login again."); return; }
    setAddingNote(true); setNoteError("");
    try {
      const res = await fetch(`/api/admin/leads/${rfqId}/notes`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ body: text }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error?.message || "Unable to add the note.");
      onNoteAdded(payload.note);
      setNoteText("");
    } catch (e) {
      setNoteError(e instanceof Error ? e.message : "Unable to add the note.");
    } finally { setAddingNote(false); }
  }

  const current = STEP_INDEX[stage];
  const ended = stage === "LOST" || stage === "REJECTED";

  return (
    <section className="rft">
      <style>{`
        .rft{display:flex;flex-direction:column;gap:14px;background:#f8faf9;border:1px solid rgba(0,0,0,.06);border-radius:16px;padding:14px}
        .rft-title{font-size:11px;font-weight:800;color:#9ca3af;text-transform:uppercase;letter-spacing:.06em;margin:0;display:flex;align-items:center;gap:6px}
        .rft-steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
        .rft-step{display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;font-size:10.5px;font-weight:700;color:#9ca3af;line-height:1.25}
        .rft-dot{width:22px;height:22px;border-radius:50%;border:2px solid #d1d5db;background:#fff;display:flex;align-items:center;justify-content:center;color:#fff}
        .rft-step.done{color:#15803d}
        .rft-step.done .rft-dot{background:#16a34a;border-color:#16a34a}
        .rft-step.now{color:#111}
        .rft-step.now .rft-dot{border-color:#16a34a;box-shadow:0 0 0 3px rgba(22,163,74,.18)}
        .rft-ended{font-size:12.5px;font-weight:700;border-radius:10px;padding:8px 11px;margin:0}
        .rft-label{font-size:12px;font-weight:700;color:#374151;margin:0 0 6px}
        .rft-options{display:flex;gap:6px;flex-wrap:wrap}
        .rft-opt{padding:7px 12px;border-radius:50px;font-size:12px;font-weight:700;border:1.5px solid rgba(0,0,0,.1);background:#fff;color:#374151;cursor:pointer;font-family:inherit}
        .rft-opt:hover{border-color:#16a34a}
        .rft-opt.on.open{background:#111;border-color:#111;color:#fff}
        .rft-opt.on.won{background:#16a34a;border-color:#16a34a;color:#fff}
        .rft-opt.on.lost{background:#dc2626;border-color:#dc2626;color:#fff}
        .rft-opt:focus-visible,.rft-btn:focus-visible{outline:2px solid #16a34a;outline-offset:2px}
        .rft-row{display:flex;gap:10px;flex-wrap:wrap}
        .rft-field{display:flex;flex-direction:column;gap:4px;flex:1;min-width:180px}
        .rft-input{width:100%;box-sizing:border-box;padding:8px 11px;border:1.5px solid rgba(0,0,0,.12);border-radius:10px;font-size:13px;font-family:inherit;background:#fff;color:#111}
        .rft-input:focus{outline:none;border-color:#16a34a}
        .rft-help{font-size:11.5px;color:#6b7280;margin:0}
        .rft-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
        .rft-btn{display:inline-flex;align-items:center;gap:5px;padding:8px 16px;border-radius:50px;font-size:12.5px;font-weight:700;border:none;cursor:pointer;font-family:inherit;background:#16a34a;color:#fff}
        .rft-btn:disabled{opacity:.5;cursor:not-allowed}
        .rft-btn.ghost{background:#fff;color:#374151;border:1.5px solid rgba(0,0,0,.12)}
        .rft-msg{font-size:12.5px;font-weight:600;margin:0}
        .rft-meta{font-size:11.5px;color:#9ca3af;margin:0}
        .rft-notes{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
        .rft-note{background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:12px;padding:9px 11px}
        .rft-note p{margin:0;font-size:13px;color:#1f2937;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
        .rft-note small{display:block;margin-top:4px;font-size:11px;color:#9ca3af}
        .rft-warn{font-size:12.5px;color:#92400e;background:#fffbeb;border:1px solid rgba(217,119,6,.2);border-radius:10px;padding:9px 11px;margin:0;line-height:1.5}
      `}</style>

      <p className="rft-title"><ClipboardCheck size={12} />Pipeline</p>

      <ol className="rft-steps" aria-label="RFQ progress">
        {STEPS.map((step, index) => {
          // Steps 1–4 tick only if they really happened; "Product delivered"
          // ticks when an admin confirmed it. Skipped steps stay grey.
          const done = index === 4 ? stage === "WON" : index <= reachedDepth && (ended || stage === "WON" || index < current);
          const now = !ended && index === current && stage !== "WON";
          return (
            <li key={step.key} className={`rft-step${done ? " done" : ""}${now ? " now" : ""}`} aria-current={now ? "step" : undefined}>
              <span className="rft-dot">{done && <Check size={12} strokeWidth={3} />}</span>
              {step.label}
            </li>
          );
        })}
      </ol>
      {stage === "LOST" && <p className="rft-ended" style={{ background: "#fef2f2", color: "#b91c1c" }}>Closed as deal lost{tracking.lostReason ? `: ${tracking.lostReason}` : ""}.</p>}
      {stage === "REJECTED" && <p className="rft-ended" style={{ background: "#fef2f2", color: "#991b1b" }}>Rejected. Use Reset below to reopen it.</p>}

      {!available ? (
        <p className="rft-warn">Outcome tracking and notes aren&apos;t switched on yet. Run the <b>rfq_tracking</b> database migration in Supabase.</p>
      ) : (
        <>
          <div>
            <p className="rft-label">Did the buyer get the product?</p>
            <div className="rft-options" role="radiogroup" aria-label="Outcome">
              {(["OPEN", "WON", "LOST"] as RfqOutcome[]).map(value => (
                <button
                  key={value}
                  role="radio"
                  aria-checked={outcome === value}
                  className={`rft-opt ${value.toLowerCase()}${outcome === value ? " on" : ""}`}
                  onClick={() => { setOutcome(value); setMessage(null); }}
                >
                  {OUTCOME_LABELS[value]}
                </button>
              ))}
            </div>
          </div>

          {outcome === "OPEN" && (
            <div className="rft-field">
              <label className="rft-label" htmlFor={`follow-${rfqId}`} style={{ margin: 0 }}>Next follow-up</label>
              <input id={`follow-${rfqId}`} type="date" className="rft-input" value={followUpOn} onChange={e => setFollowUpOn(e.target.value)} style={{ maxWidth: 200 }} />
              {followUpOn && followUpOn <= today && <p className="rft-help" style={{ color: "#92400e" }}>Follow-up is due.</p>}
            </div>
          )}

          {outcome === "WON" && (
            <div className="rft-field">
              <label className="rft-label" htmlFor={`value-${rfqId}`} style={{ margin: 0 }}>Deal value in ₹ (optional)</label>
              <input id={`value-${rfqId}`} type="number" min="0" step="1" inputMode="decimal" className="rft-input" placeholder="e.g. 168000" value={dealValue} onChange={e => setDealValue(e.target.value)} style={{ maxWidth: 220 }} />
            </div>
          )}

          {outcome === "LOST" && (
            <div className="rft-row">
              <div className="rft-field">
                <label className="rft-label" htmlFor={`reason-${rfqId}`} style={{ margin: 0 }}>Why was it lost?</label>
                <select id={`reason-${rfqId}`} className="rft-input" value={reason} onChange={e => setReason(e.target.value)}>
                  <option value="">Choose a reason</option>
                  {LOST_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="rft-field">
                <label className="rft-label" htmlFor={`reason-extra-${rfqId}`} style={{ margin: 0 }}>Details (optional)</label>
                <input id={`reason-extra-${rfqId}`} className="rft-input" maxLength={300} value={reasonExtra} onChange={e => setReasonExtra(e.target.value)} placeholder="e.g. bought from a local trader" />
              </div>
            </div>
          )}

          <div className="rft-actions">
            <button className="rft-btn" onClick={save} disabled={saving || !dirty}>{saving ? "Saving…" : "Save"}</button>
            {message && <p className="rft-msg" role="status" style={{ color: message.kind === "ok" ? "#15803d" : "#b91c1c" }}>{message.text}</p>}
            {tracking.updatedAt && !message && (
              <p className="rft-meta">Last updated {formatDate(tracking.updatedAt, true)}{tracking.updatedBy ? ` by ${tracking.updatedBy}` : ""}</p>
            )}
          </div>

          <div>
            <p className="rft-title" style={{ marginBottom: 8 }}><StickyNote size={12} />Follow-up notes ({notes.length})</p>
            <label htmlFor={`note-${rfqId}`} className="rft-help" style={{ display: "block", marginBottom: 5 }}>Only admins see these notes.</label>
            <textarea
              id={`note-${rfqId}`}
              className="rft-input"
              rows={2}
              maxLength={2000}
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              placeholder="e.g. Called buyer, waiting for samples from vendor"
              style={{ resize: "vertical" }}
            />
            <div className="rft-actions" style={{ marginTop: 6 }}>
              <button className="rft-btn ghost" onClick={addNote} disabled={addingNote || !noteText.trim()}>
                <MessageSquarePlus size={13} />{addingNote ? "Adding…" : "Add note"}
              </button>
              {noteError && <p className="rft-msg" role="alert" style={{ color: "#b91c1c" }}>{noteError}</p>}
            </div>
            {notes.length > 0 && (
              <ul className="rft-notes" style={{ marginTop: 10 }}>
                {notes.map(note => (
                  <li key={note.id} className="rft-note">
                    <p>{note.body}</p>
                    <small>{note.author} · {formatDate(note.createdAt, true)}</small>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}
