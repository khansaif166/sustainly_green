import "server-only";
import { supabaseServiceFetch } from "@/lib/supabaseServer";
import {
  DEFAULT_PRICING_CONFIG,
  normalizePricingConfig,
  type PricingConfig,
} from "@/lib/pricingConfig";

type SiteSettingRow = {
  key: string;
  value: unknown;
};

export const PRICING_SETTING_KEY = "pricingConfig";

export async function fetchPricingConfig(): Promise<{
  config: PricingConfig;
  hasCustomConfig: boolean;
}> {
  try {
    const rows = await supabaseServiceFetch<SiteSettingRow[]>(
      `/rest/v1/site_settings?${new URLSearchParams({
        select: "key,value",
        key: `eq.${PRICING_SETTING_KEY}`,
        limit: "1",
      })}`,
    );
    if (!rows[0]?.value) {
      return { config: structuredClone(DEFAULT_PRICING_CONFIG), hasCustomConfig: false };
    }
    return {
      config: normalizePricingConfig(rows[0].value),
      hasCustomConfig: true,
    };
  } catch (error) {
    console.error("FETCH_PRICING_CONFIG_ERROR", error);
    return { config: structuredClone(DEFAULT_PRICING_CONFIG), hasCustomConfig: false };
  }
}
