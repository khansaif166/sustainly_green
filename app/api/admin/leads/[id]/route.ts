import { apiError, apiOk } from "@/lib/apiResponse";
import {
  requireRole,
  supabaseServiceFetch,
  toAuthError,
  toConfigError,
} from "@/lib/supabaseServer";
import { adminRfqStatus } from "@/lib/rfqLabels";
import { productHref, vendorHref } from "@/lib/slug";
import { pipelineStage } from "@/lib/rfqPipeline";
import { hasQuote, loadNotes, loadTrackingFor, mapNote, mapTracking } from "@/lib/rfqTrackingServer";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// What the admin buttons send, and what the database stores. The rfq_status
// enum has no OPEN or REJECTED: writing those failed, so Reject and Reset
// silently did nothing. Rejected RFQs are stored as CANCELLED.
const STATUS_TO_DB: Record<string, string> = {
  OPEN: "RFQ_REQUESTED",
  RFQ_REQUESTED: "RFQ_REQUESTED",
  ACCEPTED: "ACCEPTED",
  REJECTED: "CANCELLED",
};

type RfqDetailRow = {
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
  contact_shared: boolean;
  vendor_response: Record<string, unknown> | null;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
  buyer: { company_info: Record<string, unknown> | null } | null;
  vendor: { company_name: string | null; slug: string | null; profile_id: string | null; claim_status: string | null } | null;
  product: { title: string | null } | null;
};

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : "");

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(request, ["ADMIN"]);
    const { id } = await context.params;
    if (!UUID.test(id)) return apiError("RFQ not found.", 404);

    const params = new URLSearchParams({
      select: [
        "id,requirement_title,requirement_type,category,estimated_quantity,delivery_country,required_timeline,additional_details",
        "buyer_id,buyer_name,buyer_email,buyer_phone,vendor_id,product_id,status,contact_shared,vendor_response,responded_at,created_at,updated_at",
        "buyer:buyers(company_info)",
        "vendor:vendors(company_name,slug,profile_id,claim_status)",
        "product:products(title)",
      ].join(","),
      id: `eq.${id}`,
      limit: "1",
    });
    const [row] = await supabaseServiceFetch<RfqDetailRow[]>(`/rest/v1/rfqs?${params.toString()}`);
    if (!row) return apiError("RFQ not found.", 404);

    const company = row.buyer?.company_info || {};
    const [trackingResult, notesResult] = await Promise.all([loadTrackingFor([row.id]), loadNotes(row.id)]);
    const trackingRow = trackingResult.byId.get(row.id);
    const response = row.vendor_response || {};

    return apiOk({
      ok: true,
      rfq: {
        id: row.id,
        type: row.vendor_id ? "DIRECT" : "GLOBAL",
        status: adminRfqStatus(row.status),
        title: row.requirement_title,
        requirementType: row.requirement_type || "",
        category: row.category || "",
        quantity: row.estimated_quantity || "",
        country: row.delivery_country || "",
        timeline: row.required_timeline || "",
        details: row.additional_details || "",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        buyer: {
          id: row.buyer_id || "",
          name: row.buyer_name,
          email: row.buyer_email,
          phone: row.buyer_phone || "",
          company: text(company.companyName) || text(company.brandName),
          designation: text(company.designation),
          location: [text(company.city), text(company.state), text(company.country)].filter(Boolean).join(", "),
          website: text(company.website),
          // Only RFQs from a logged-in buyer have a buyer profile to open.
          adminHref: row.buyer_id ? `/admin/buyers/${row.buyer_id}` : "",
        },
        product: row.product_id
          ? { id: row.product_id, title: row.product?.title || "", href: productHref(row.product_id, row.product?.title) }
          : null,
        vendor: row.vendor_id
          ? {
              id: row.vendor_id,
              name: row.vendor?.company_name || "",
              href: vendorHref(row.vendor_id, row.vendor?.slug),
              adminHref: `/admin/vendors/${row.vendor_id}`,
              // A vendor without a login account can't see the RFQ in their dashboard.
              hasLogin: Boolean(row.vendor?.profile_id),
            }
          : null,
        vendorResponse: Object.keys(response).length
          ? {
              price: response.price ?? null,
              currency: text(response.currency),
              deliveryTimeline: text(response.deliveryTimeline),
              message: text(response.message),
              respondedAt: row.responded_at,
            }
          : null,
        contactShared: row.contact_shared,
        stage: pipelineStage({
          vendorId: row.vendor_id,
          dbStatus: row.status,
          hasQuote: hasQuote(row.vendor_response),
          outcome: trackingRow?.outcome,
        }),
        hasQuote: hasQuote(row.vendor_response),
        trackingAvailable: trackingResult.available && notesResult.available,
        tracking: mapTracking(trackingRow),
        notes: notesResult.notes.map(mapNote),
      },
    });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("ADMIN_LEAD_GET_ERROR", error);
    return apiError("Unable to load this RFQ.", 503);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(request, ["ADMIN"]);

    const { id } = await context.params;
    if (!UUID.test(id)) return apiError("RFQ not found.", 404);
    const body = await request.json();
    let dbStatus = STATUS_TO_DB[String(body.status)];

    if (!dbStatus) {
      return apiError(`Invalid status. Allowed: ${Object.keys(STATUS_TO_DB).join(", ")}`, 400);
    }

    // Resetting must not erase a vendor's quote: an RFQ the vendor already
    // quoted goes back to QUOTED (what the vendor and buyer screens expect),
    // not to RFQ_REQUESTED, which would ask the vendor to quote again.
    if (dbStatus === "RFQ_REQUESTED") {
      const [current] = await supabaseServiceFetch<Array<{ vendor_response: Record<string, unknown> | null }>>(
        `/rest/v1/rfqs?${new URLSearchParams({ id: `eq.${id}`, select: "vendor_response", limit: "1" })}`,
      );
      if (!current) return apiError("RFQ not found.", 404);
      if (current.vendor_response && Object.keys(current.vendor_response).length) dbStatus = "QUOTED";
    }

    const rows = await supabaseServiceFetch<Array<{ id: string; status: string }>>(
      `/rest/v1/rfqs?${new URLSearchParams({ id: `eq.${id}`, select: "id,status" })}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ status: dbStatus }),
      },
    );
    if (!rows.length) return apiError("RFQ not found.", 404);

    return apiOk({ ok: true, id, status: adminRfqStatus(rows[0].status) });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("ADMIN_LEAD_PATCH_ERROR", error);
    return apiError("Unable to update RFQ status.", 503);
  }
}
