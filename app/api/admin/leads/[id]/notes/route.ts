import { apiError, apiOk } from "@/lib/apiResponse";
import {
  requireRole,
  supabaseServiceFetch,
  toAuthError,
  toConfigError,
} from "@/lib/supabaseServer";
import {
  isMissingTrackingTable,
  mapNote,
  TrackingUnavailableError,
  type NoteRow,
} from "@/lib/rfqTrackingServer";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Add a follow-up note to an RFQ (admin only). Notes are never shown to buyers or vendors. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireRole(request, ["ADMIN"]);
    const { id } = await context.params;
    if (!UUID.test(id)) return apiError("RFQ not found.", 404);

    const body = await request.json();
    const text = typeof body.body === "string" ? body.body.trim() : "";
    if (!text) return apiError("Write a note before adding it.", 400);
    if (text.length > 2000) return apiError("Keep notes under 2,000 characters.", 400);

    const [rfq] = await supabaseServiceFetch<Array<{ id: string }>>(
      `/rest/v1/rfqs?${new URLSearchParams({ id: `eq.${id}`, select: "id", limit: "1" })}`,
    );
    if (!rfq) return apiError("RFQ not found.", 404);

    let rows: NoteRow[];
    try {
      rows = await supabaseServiceFetch<NoteRow[]>(
        "/rest/v1/rfq_notes?select=id,body,created_at",
        {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ rfq_id: id, author_profile_id: actor.profile.id, body: text }),
        },
        false, // never retry an insert: a retry could save the note twice
      );
    } catch (error) {
      if (isMissingTrackingTable(error)) throw new TrackingUnavailableError();
      throw error;
    }

    return apiOk({
      ok: true,
      note: mapNote({ ...rows[0], author: { name: actor.profile.name || null, email: actor.profile.email || null } }),
    }, 201);
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    if (error instanceof SyntaxError) return apiError("Invalid note.", 400);
    if (error instanceof TrackingUnavailableError) return apiError(error.message, 503);
    console.error("ADMIN_RFQ_NOTE_POST_ERROR", error);
    return apiError("Unable to add the note.", 503);
  }
}
