import { revalidatePath } from "next/cache";
import { apiError, apiOk } from "@/lib/apiResponse";
import {
  requireRole,
  supabaseServiceFetch,
  toAuthError,
  toConfigError,
} from "@/lib/supabaseServer";
import {
  DEFAULT_PRICING_CONFIG,
  normalizePricingConfig,
} from "@/lib/pricingConfig";
import { fetchPricingConfig, PRICING_SETTING_KEY } from "@/lib/pricingServer";

export async function GET(request: Request) {
  try {
    await requireRole(request, ["ADMIN"]);
    const { config, hasCustomConfig } = await fetchPricingConfig();
    return apiOk({ ok: true, config, hasCustomConfig });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("ADMIN_PRICING_GET_ERROR", error);
    return apiError("Unable to load pricing configuration.", 503);
  }
}

export async function PUT(request: Request) {
  try {
    await requireRole(request, ["ADMIN"]);
    const body = await request.json();
    const config = normalizePricingConfig(body?.config ?? body);

    await supabaseServiceFetch<void>("/rest/v1/site_settings?on_conflict=key", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        key: PRICING_SETTING_KEY,
        value: config,
        updated_at: new Date().toISOString(),
      }),
    });

    revalidatePath("/pricing");
    return apiOk({ ok: true, config });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("ADMIN_PRICING_PUT_ERROR", error);
    return apiError("Unable to save pricing configuration.", 503);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireRole(request, ["ADMIN"]);
    await supabaseServiceFetch<void>(
      `/rest/v1/site_settings?${new URLSearchParams({ key: `eq.${PRICING_SETTING_KEY}` })}`,
      {
        method: "DELETE",
        headers: { Prefer: "return=minimal" },
      },
    );

    revalidatePath("/pricing");
    return apiOk({ ok: true, config: structuredClone(DEFAULT_PRICING_CONFIG) });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("ADMIN_PRICING_DELETE_ERROR", error);
    return apiError("Unable to reset pricing configuration.", 503);
  }
}
