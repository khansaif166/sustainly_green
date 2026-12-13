import "server-only";

import {
  SupabaseHttpError,
  supabaseServiceFetch,
  supabaseServiceFetchAll,
} from "@/lib/supabaseServer";
import type { RfqOutcome } from "@/lib/rfqPipeline";

/**
 * Admin-only RFQ tracking (rfq_tracking, rfq_notes). Every read degrades
 * gracefully when the 20261209090000_rfq_tracking migration hasn't been run
 * yet: the Leads page keeps working and shows tracking as unavailable.
 */

export type TrackingRow = {
  rfq_id: string;
  outcome: RfqOutcome;
  lost_reason: string | null;
  deal_value: number | string | null;
  follow_up_on: string | null;
  outcome_at: string | null;
  updated_at: string;
  updater?: { name: string | null } | null;
};

export type NoteRow = {
  id: string;
  body: string;
  created_at: string;
  author?: { name: string | null; email: string | null } | null;
};

export class TrackingUnavailableError extends Error {
  constructor() {
    super("RFQ tracking isn't set up yet. Run the rfq_tracking database migration in Supabase.");
  }
}

/** True when the tracking tables don't exist (migration not applied yet). */
export function isMissingTrackingTable(error: unknown) {
  return error instanceof SupabaseHttpError && ["PGRST205", "42P01", "PGRST200"].includes(error.code || "");
}

export async function loadTrackingFor(rfqIds: string[]): Promise<{ available: boolean; byId: Map<string, TrackingRow> }> {
  const byId = new Map<string, TrackingRow>();
  if (!rfqIds.length) return { available: true, byId };
  try {
    const params = new URLSearchParams({
      select: "rfq_id,outcome,lost_reason,deal_value,follow_up_on,outcome_at,updated_at,updater:profiles(name)",
      rfq_id: `in.(${rfqIds.join(",")})`,
    });
    const rows = await supabaseServiceFetch<TrackingRow[]>(`/rest/v1/rfq_tracking?${params}`, { cache: "no-store" });
    for (const row of rows) byId.set(row.rfq_id, row);
    return { available: true, byId };
  } catch (error) {
    if (isMissingTrackingTable(error)) return { available: false, byId };
    throw error;
  }
}

export async function loadAllTracking(): Promise<{ available: boolean; rows: TrackingRow[] }> {
  try {
    const rows = await supabaseServiceFetchAll<TrackingRow>(
      "/rest/v1/rfq_tracking?select=rfq_id,outcome,lost_reason,deal_value,follow_up_on,outcome_at,updated_at&order=rfq_id.asc",
    );
    return { available: true, rows };
  } catch (error) {
    if (isMissingTrackingTable(error)) return { available: false, rows: [] };
    throw error;
  }
}

export async function loadNotes(rfqId: string): Promise<{ available: boolean; notes: NoteRow[] }> {
  try {
    const params = new URLSearchParams({
      select: "id,body,created_at,author:profiles(name,email)",
      rfq_id: `eq.${rfqId}`,
      order: "created_at.desc",
      limit: "200",
    });
    const notes = await supabaseServiceFetch<NoteRow[]>(`/rest/v1/rfq_notes?${params}`, { cache: "no-store" });
    return { available: true, notes };
  } catch (error) {
    if (isMissingTrackingTable(error)) return { available: false, notes: [] };
    throw error;
  }
}

export function mapTracking(row: TrackingRow | undefined) {
  return {
    outcome: (row?.outcome || "OPEN") as RfqOutcome,
    lostReason: row?.lost_reason || "",
    dealValue: row?.deal_value == null ? null : Number(row.deal_value),
    followUpOn: row?.follow_up_on || "",
    outcomeAt: row?.outcome_at || "",
    updatedAt: row?.updated_at || "",
    updatedBy: row?.updater?.name || "",
  };
}

export function mapNote(row: NoteRow) {
  return {
    id: row.id,
    body: row.body,
    createdAt: row.created_at,
    author: row.author?.name || row.author?.email || "Admin",
  };
}

export function hasQuote(vendorResponse: unknown) {
  return Boolean(vendorResponse && typeof vendorResponse === "object" && Object.keys(vendorResponse).length);
}
