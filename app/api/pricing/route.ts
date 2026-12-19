import { apiOk } from "@/lib/apiResponse";
import { fetchPricingConfig } from "@/lib/pricingServer";

export async function GET() {
  const { config } = await fetchPricingConfig();
  return apiOk({ ok: true, config });
}
