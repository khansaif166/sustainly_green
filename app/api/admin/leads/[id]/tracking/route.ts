import { apiError, apiOk } from "@/lib/apiResponse";
import {
  requireRole,
  supabaseServiceFetch,
  toAuthError,
  toConfigError,
} from "@/lib/supabaseServer";
import { LOST_REASONS, pipelineStage, type RfqOutcome } from "@/lib/rfqPipeline";
import {
  hasQuote,
  isMissingTrackingTable,
  loadTrackingFor,
  mapTracking,
  TrackingUnavailableError,
  type TrackingRow,
} from "@/lib/rfqTrackingServer";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const OUTCOMES: RfqOutcome[] = ["OPEN", "WON", "LOST"];

class InputError extends Error {}

function parseBody(body: Record<string, unknown>) {
  const outcome = String(body.outcome || "OPEN") as RfqOutcome;
  if (!OUTCOMES.includes(outcome)) throw new InputError("Choose an outcome: still open, product delivered or deal lost.");

  const lostReason = typeof body.lostReason === "string" ? body.lostReason.trim() : "";
  if (outcome === "LOST" && !lostReason) throw new InputError("Choose why the deal was lost.");
  if (lostReason.length > 500) throw new InputError("Keep the reason under 500 characters.");
  if (outcome === "LOST" && !LOST_REASONS.some(reason => lostReason === reason || lostReason.startsWith(`${reason}: `))) {
    throw new InputError("Choose a reason from the list.");
  }

  let dealValue: number | null = null;
  if (body.dealValue !== undefined && body.dealValue !== null && body.dealValue !== "") {
    dealValue = Number(body.dealValue);
    if (!Number.isFinite(dealValue) || dealValue < 0 || dealValue > 1e12) throw new InputError("Enter the deal value as a positive number in rupees.");
    dealValue = Math.round(dealValue * 100) / 100;
  }

  const followUpOn = typeof body.followUpOn === "string" ? body.followUpOn.trim() : "";
  if (followUpOn && (!DATE.test(followUpOn) || Number.isNaN(Date.parse(followUpOn)))) throw new InputError("Enter a valid follow-up date.");

  return {
    outcome,
    lostReason: outcome === "LOST" ? lostReason : null,
    // A deal value only means something for a delivered deal.
    dealValue: outcome === "WON" ? dealValue : null,
    // Closed RFQs need no follow-up.
    followUpOn: outcome === "OPEN" && followUpOn ? followUpOn : null,
  };
}

/** Save an RFQ's outcome, deal value and next follow-up date (admin only). */
export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireRole(request, ["ADMIN"]);
    const { id } = await context.params;
    if (!UUID.test(id)) return apiError("RFQ not found.", 404);

    const input = parseBody(await request.json());

    const [rfq] = await supabaseServiceFetch<Array<{ id: string; vendor_id: string | null; status: string; vendor_response: Record<string, unknown> | null }>>(
      `/rest/v1/rfqs?${new URLSearchParams({ id: `eq.${id}`, select: "id,vendor_id,status,vendor_response", limit: "1" })}`,
    );
    if (!rfq) return apiError("RFQ not found.", 404);

    const existing = (await loadTrackingFor([id])).byId.get(id);
    // outcome_at records when the RFQ was closed; keep the original time if the
    // outcome didn't change, clear it when it's reopened.
    const outcomeAt = input.outcome === "OPEN"
      ? null
      : existing?.outcome === input.outcome && existing.outcome_at ? existing.outcome_at : new Date().toISOString();

    let saved: TrackingRow[];
    try {
      saved = await supabaseServiceFetch<TrackingRow[]>(
        "/rest/v1/rfq_tracking?on_conflict=rfq_id&select=rfq_id,outcome,lost_reason,deal_value,follow_up_on,outcome_at,updated_at",
        {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates,return=representation" },
          body: JSON.stringify({
            rfq_id: id,
            outcome: input.outcome,
            lost_reason: input.lostReason,
            deal_value: input.dealValue,
            follow_up_on: input.followUpOn,
            outcome_at: outcomeAt,
            updated_by: actor.profile.id,
          }),
        },
        false,
      );
    } catch (error) {
      if (isMissingTrackingTable(error)) throw new TrackingUnavailableError();
      throw error;
    }

    return apiOk({
      ok: true,
      tracking: { ...mapTracking(saved[0]), updatedBy: actor.profile.name || "" },
      stage: pipelineStage({ vendorId: rfq.vendor_id, dbStatus: rfq.status, hasQuote: hasQuote(rfq.vendor_response), outcome: input.outcome }),
    });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    if (error instanceof InputError || error instanceof SyntaxError) return apiError(error.message, 400);
    if (error instanceof TrackingUnavailableError) return apiError(error.message, 503);
    console.error("ADMIN_RFQ_TRACKING_PUT_ERROR", error);
    return apiError("Unable to save the RFQ tracking.", 503);
  }
}
