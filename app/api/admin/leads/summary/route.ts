import { apiError, apiOk } from "@/lib/apiResponse";
import {
  requireRole,
  supabaseServiceFetchAll,
  toAuthError,
  toConfigError,
} from "@/lib/supabaseServer";
import { summarisePipeline, todayInIndia } from "@/lib/rfqPipeline";
import { hasQuote, loadAllTracking } from "@/lib/rfqTrackingServer";

type Row = {
  id: string;
  vendor_id: string | null;
  status: string;
  vendor_response: Record<string, unknown> | null;
};

/** Funnel counts over every RFQ, not just the page loaded in the table. */
export async function GET(request: Request) {
  try {
    await requireRole(request, ["ADMIN"]);

    const [rfqs, tracking] = await Promise.all([
      supabaseServiceFetchAll<Row>("/rest/v1/rfqs?select=id,vendor_id,status,vendor_response&order=id.asc"),
      loadAllTracking(),
    ]);
    const byId = new Map(tracking.rows.map(row => [row.rfq_id, row]));

    const summary = summarisePipeline(
      rfqs.map(rfq => {
        const t = byId.get(rfq.id);
        return {
          vendorId: rfq.vendor_id,
          dbStatus: rfq.status,
          hasQuote: hasQuote(rfq.vendor_response),
          outcome: t?.outcome,
          followUpOn: t?.follow_up_on,
          dealValue: t?.deal_value == null ? null : Number(t.deal_value),
        };
      }),
      todayInIndia(),
    );

    return apiOk({ ok: true, trackingAvailable: tracking.available, summary });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("ADMIN_LEADS_SUMMARY_ERROR", error);
    return apiError("Unable to load the RFQ pipeline summary.", 503);
  }
}
