import { apiError, apiOk } from "@/lib/apiResponse";
import {
  requireRole,
  supabaseServiceFetch,
  toAuthError,
  toConfigError,
} from "@/lib/supabaseServer";
import { adminRfqStatus } from "@/lib/rfqLabels";
import { pipelineStage } from "@/lib/rfqPipeline";
import { hasQuote, loadTrackingFor, type TrackingRow } from "@/lib/rfqTrackingServer";


type RfqRow = {
  id: string;
  requirement_title: string;
  requirement_type: string | null;
  category: string | null;
  estimated_quantity: string | null;
  delivery_country: string | null;
  required_timeline: string | null;
  additional_details: string | null;
  buyer_id: string | null;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string | null;
  vendor_id: string | null;
  product_id: string | null;
  status: string;
  vendor_response: Record<string, unknown> | null;
  created_at: string;
};

function mapLead(row: RfqRow, tracking: TrackingRow | undefined) {
  return {
    id: row.id,
    // DIRECT = sent to a specific vendor (from a product or vendor page).
    // GLOBAL = a general requirement with no vendor attached yet.
    type: row.vendor_id ? "DIRECT" : "GLOBAL",
    name: row.buyer_name,
    email: row.buyer_email,
    phone: row.buyer_phone || "",
    title: row.requirement_title,
    requirementType: row.requirement_type || "",
    category: row.category || "",
    quantity: row.estimated_quantity || "",
    country: row.delivery_country || "",
    timeline: row.required_timeline || "",
    details: row.additional_details || "",
    buyerId: row.buyer_id || "",
    vendorId: row.vendor_id || "",
    productId: row.product_id || "",
    status: adminRfqStatus(row.status),
    stage: pipelineStage({
      vendorId: row.vendor_id,
      dbStatus: row.status,
      hasQuote: hasQuote(row.vendor_response),
      outcome: tracking?.outcome,
    }),
    hasQuote: hasQuote(row.vendor_response),
    outcome: tracking?.outcome || "OPEN",
    followUpOn: tracking?.follow_up_on || "",
    createdAt: new Date(row.created_at).toLocaleDateString(),
    rawDate: row.created_at,
  };
}

export async function GET(request: Request) {
  try {
    await requireRole(request, ["ADMIN"]);

    const url = new URL(request.url);
    const limit = Math.min(Number(url.searchParams.get("limit") || 15), 100);
    const offset = Math.max(Number(url.searchParams.get("offset") || 0), 0);

    const params = new URLSearchParams({
      select:
        "id,requirement_title,requirement_type,category,estimated_quantity,delivery_country,required_timeline,additional_details,buyer_id,buyer_name,buyer_email,buyer_phone,vendor_id,product_id,status,vendor_response,created_at",
      order: "created_at.desc",
      limit: String(limit),
      offset: String(offset),
    });

    const rows = await supabaseServiceFetch<RfqRow[]>(
      `/rest/v1/rfqs?${params.toString()}`,
    );

    const tracking = await loadTrackingFor(rows.map(row => row.id));

    return apiOk({
      ok: true,
      trackingAvailable: tracking.available,
      leads: rows.map(row => mapLead(row, tracking.byId.get(row.id))),
      hasMore: rows.length === limit,
      nextOffset: offset + rows.length,
    });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("ADMIN_LEADS_API_ERROR", error);
    return apiError("Unable to load admin leads.", 503);
  }
}
