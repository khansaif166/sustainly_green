/**
 * RFQ pipeline: which stage an RFQ has reached, and the funnel summary.
 * Pure functions, shared by the admin API and the Leads page.
 *
 * Stages 1–4 come from data the site already records; stage 5 (did the buyer
 * get the product?) is set by an admin in rfq_tracking.
 */

export type RfqOutcome = "OPEN" | "WON" | "LOST";

export type PipelineStage =
  | "SUBMITTED"      // no vendor attached yet
  | "SENT_TO_VENDOR" // a vendor can see it
  | "QUOTED"         // the vendor sent a quote
  | "ACCEPTED"       // the buyer accepted the quote
  | "WON"            // admin confirmed the buyer got the product
  | "LOST"           // admin closed it without a deal
  | "REJECTED";      // rejected (by admin or buyer) and not marked won

export const PIPELINE_STAGE_LABELS: Record<PipelineStage, string> = {
  SUBMITTED: "Submitted",
  SENT_TO_VENDOR: "Sent to vendor",
  QUOTED: "Quoted",
  ACCEPTED: "Buyer accepted",
  WON: "Product delivered",
  LOST: "Deal lost",
  REJECTED: "Rejected",
};

export const OUTCOME_LABELS: Record<RfqOutcome, string> = {
  OPEN: "Still open",
  WON: "Product delivered",
  LOST: "Deal lost",
};

export const LOST_REASONS = [
  "Price too high",
  "No suitable vendor",
  "Vendor didn't respond",
  "Buyer stopped responding",
  "Bought elsewhere",
  "Requirement cancelled",
  "Test or spam RFQ",
  "Other",
] as const;

export type PipelineInput = {
  vendorId: string | null | undefined;
  dbStatus: string;              // raw rfqs.status
  hasQuote: boolean;             // vendor_response not empty
  outcome: RfqOutcome | null | undefined;
};

export function pipelineStage(rfq: PipelineInput): PipelineStage {
  if (rfq.outcome === "WON") return "WON";
  if (rfq.outcome === "LOST") return "LOST";
  if (rfq.dbStatus === "CANCELLED") return "REJECTED";
  if (["ACCEPTED", "CONTACT_SHARED", "CLOSED"].includes(rfq.dbStatus)) return "ACCEPTED";
  if (rfq.hasQuote || ["QUOTED", "VENDOR_RESPONDED"].includes(rfq.dbStatus)) return "QUOTED";
  if (rfq.vendorId) return "SENT_TO_VENDOR";
  return "SUBMITTED";
}

/** How far down the pipeline a stage is, for "reached at least" counts. */
const DEPTH: Record<PipelineStage, number> = {
  SUBMITTED: 0, REJECTED: 0, LOST: 0,
  SENT_TO_VENDOR: 1, QUOTED: 2, ACCEPTED: 3, WON: 4,
};

/**
 * The furthest of the recorded steps an RFQ actually passed:
 * 0 = submitted, 1 = sent to a vendor, 2 = quoted, 3 = buyer accepted.
 * Based only on the RFQ's data, never on the admin outcome: an RFQ marked
 * "product delivered" or "lost" without ever having a vendor (a general RFQ
 * handled offline) must not count as sent, quoted or accepted.
 */
export function reachedDepth(rfq: PipelineInput): number {
  return DEPTH[pipelineStage({ ...rfq, outcome: "OPEN", dbStatus: rfq.dbStatus === "CANCELLED" ? "" : rfq.dbStatus })];
}

export type PipelineRow = PipelineInput & {
  followUpOn: string | null | undefined; // YYYY-MM-DD
  dealValue: number | null | undefined;
};

export type PipelineSummary = {
  total: number;
  reached: { sentToVendor: number; quoted: number; accepted: number; delivered: number };
  open: number;
  lost: number;
  rejected: number;
  followUpsDue: number;
  deliveredValue: number;
  byStage: Record<PipelineStage, number>;
};

/**
 * Funnel counts. Steps 1–3 ("reached") are cumulative and come only from the
 * RFQ's data: a quoted RFQ also counts as sent to a vendor, and a lost or
 * rejected RFQ still counts for the steps it passed. "Delivered" counts the
 * admin outcome separately, because a general RFQ can be delivered offline
 * without ever going through a vendor on the site.
 */
export function summarisePipeline(rows: PipelineRow[], today: string): PipelineSummary {
  const byStage = Object.fromEntries(Object.keys(PIPELINE_STAGE_LABELS).map(k => [k, 0])) as Record<PipelineStage, number>;
  const summary: PipelineSummary = {
    total: rows.length,
    reached: { sentToVendor: 0, quoted: 0, accepted: 0, delivered: 0 },
    open: 0, lost: 0, rejected: 0, followUpsDue: 0, deliveredValue: 0, byStage,
  };

  for (const row of rows) {
    const stage = pipelineStage(row);
    byStage[stage] += 1;

    // A lost/rejected RFQ still counts for the steps it got through.
    const depth = reachedDepth(row);
    if (depth >= 1) summary.reached.sentToVendor += 1;
    if (depth >= 2) summary.reached.quoted += 1;
    if (depth >= 3) summary.reached.accepted += 1;
    if (stage === "WON") {
      summary.reached.delivered += 1;
      summary.deliveredValue += Number(row.dealValue) || 0;
    }

    if (stage === "LOST") summary.lost += 1;
    else if (stage === "REJECTED") summary.rejected += 1;
    else if (stage !== "WON") {
      summary.open += 1;
      if (row.followUpOn && row.followUpOn <= today) summary.followUpsDue += 1;
    }
  }
  return summary;
}

/** Percentage of `part` in `whole`, rounded; "–" when there's nothing to divide. */
export function percent(part: number, whole: number) {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–";
}

/** Today's date as YYYY-MM-DD in India time, for follow-up comparisons. */
export function todayInIndia(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}
