export type SponsoredBannerSlot = "both" | "slot1" | "slot2" | "all";

export type SponsoredBanner = {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkUrl: string;
  ctaText: string;
  slot: SponsoredBannerSlot;
  active: boolean;
};

export const SPONSORED_BANNERS_SETTING_KEY = "sponsoredBanners";

export const SLOT_LABELS: Record<SponsoredBannerSlot, string> = {
  both: "Both ADV Spaces (#1 & #2)",
  slot1: "ADV Space #1 (Below Featured Products)",
  slot2: "ADV Space #2 (Below Near You)",
  all: "Hero Banner + Both ADV Spaces",
};

function validSlot(val: unknown): SponsoredBannerSlot {
  if (val === "slot1" || val === "slot2" || val === "both" || val === "all") {
    return val;
  }
  return "both";
}

function cleanStr(val: unknown, fallback = ""): string {
  return typeof val === "string" ? val.trim() : fallback;
}

export function normalizeSponsoredBanners(input: unknown): SponsoredBanner[] {
  if (!Array.isArray(input)) return [];
  const out: SponsoredBanner[] = [];
  for (let i = 0; i < input.length; i++) {
    const raw = input[i];
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Partial<SponsoredBanner>;
    const imageUrl = cleanStr(item.imageUrl);
    if (!imageUrl) continue;
    out.push({
      id: cleanStr(item.id) || `sbanner-${Date.now()}-${i}`,
      title: cleanStr(item.title, "Featured Sustainable Partner"),
      subtitle: cleanStr(
        item.subtitle,
        "Discover eco-certified solutions tailored for high-impact B2B procurement.",
      ),
      imageUrl,
      linkUrl: cleanStr(item.linkUrl, "/browse") || "/browse",
      ctaText: cleanStr(item.ctaText, "Explore Offer") || "Explore Offer",
      slot: validSlot(item.slot),
      active: item.active !== false,
    });
  }
  return out;
}
