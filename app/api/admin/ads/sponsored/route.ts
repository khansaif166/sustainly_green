import { revalidatePath } from "next/cache";
import { apiError, apiOk } from "@/lib/apiResponse";
import {
  requireRole,
  supabaseServiceFetch,
  toAuthError,
  toConfigError,
} from "@/lib/supabaseServer";
import {
  normalizeSponsoredBanners,
  SPONSORED_BANNERS_SETTING_KEY,
} from "@/lib/sponsoredBanners";

type SiteSettingRow = {
  key: string;
  value: unknown;
};

export async function GET(request: Request) {
  try {
    await requireRole(request, ["ADMIN"]);
    const rows = await supabaseServiceFetch<SiteSettingRow[]>(
      `/rest/v1/site_settings?${new URLSearchParams({
        select: "key,value",
        key: `eq.${SPONSORED_BANNERS_SETTING_KEY}`,
        limit: "1",
      })}`,
    );

    const banners = normalizeSponsoredBanners(rows[0]?.value);
    return apiOk({ ok: true, banners });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("ADMIN_SPONSORED_BANNERS_GET_ERROR", error);
    return apiError("Unable to load sponsored banners.", 503);
  }
}

export async function PUT(request: Request) {
  try {
    await requireRole(request, ["ADMIN"]);
    const body = await request.json();
    const banners = normalizeSponsoredBanners(body?.banners ?? body);

    await supabaseServiceFetch<void>("/rest/v1/site_settings?on_conflict=key", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        key: SPONSORED_BANNERS_SETTING_KEY,
        value: banners,
        updated_at: new Date().toISOString(),
      }),
    });

    revalidatePath("/");
    return apiOk({ ok: true, banners });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("ADMIN_SPONSORED_BANNERS_PUT_ERROR", error);
    return apiError("Unable to save sponsored banners.", 503);
  }
}
