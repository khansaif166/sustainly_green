import { apiOk } from "@/lib/apiResponse";
import { supabaseServiceFetch } from "@/lib/supabaseServer";
import { productHref } from "@/lib/slug";
import {
  normalizeSponsoredBanners,
  SPONSORED_BANNERS_SETTING_KEY,
  type SponsoredBanner,
} from "@/lib/sponsoredBanners";

type BannerSetting = {
  key?: string;
  value?: { imageUrl?: string; linkUrl?: string; active?: boolean };
};

type RawSettingRow = {
  key: string;
  value: unknown;
};

type AdProduct = {
  id: string;
  title: string;
  product_images?: Array<{ url: string; sort_order: number | null }>;
};

export async function GET() {
  try {
    const [bannerRows, sponsoredRows, productRows] = await Promise.all([
      supabaseServiceFetch<BannerSetting[]>(
        "/rest/v1/site_settings?select=value&key=eq.homepageBanner&limit=1",
      ),
      supabaseServiceFetch<RawSettingRow[]>(
        `/rest/v1/site_settings?select=key,value&key=eq.${SPONSORED_BANNERS_SETTING_KEY}&limit=1`,
      ),
      supabaseServiceFetch<AdProduct[]>(
        "/rest/v1/products?select=id,title,product_images(url,sort_order)&is_ad=eq.true&ad_status=eq.APPROVED&ad_active=eq.true&order=created_at.desc&limit=8",
      ),
    ]);

    const slides: Array<{
      id: string;
      title: string;
      subtitle?: string;
      ctaText?: string;
      imageUrl: string;
      linkUrl: string;
      slot?: SponsoredBanner["slot"];
    }> = [];

    const banner = bannerRows[0]?.value;
    if (banner?.active !== false && banner?.imageUrl) {
      slides.push({
        id: "homepage-banner",
        title: "",
        imageUrl: banner.imageUrl,
        linkUrl: banner.linkUrl || "/browse",
      });
    }

    const activeSponsored = normalizeSponsoredBanners(sponsoredRows[0]?.value).filter(
      (b) => b.active,
    );

    // Include "all"-slot custom banners inside the Hero carousel too
    for (const sb of activeSponsored) {
      if (sb.slot === "all") {
        slides.push({
          id: sb.id,
          title: sb.title,
          subtitle: sb.subtitle,
          ctaText: sb.ctaText,
          imageUrl: sb.imageUrl,
          linkUrl: sb.linkUrl,
          slot: sb.slot,
        });
      }
    }

    const productSlides: Array<{
      id: string;
      title: string;
      imageUrl: string;
      linkUrl: string;
    }> = [];

    for (const product of productRows) {
      const imageUrl = [...(product.product_images || [])]
        .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))[0]?.url;
      if (imageUrl) {
        const entry = {
          id: product.id,
          title: product.title,
          imageUrl,
          linkUrl: productHref(product.id, product.title),
        };
        slides.push(entry);
        productSlides.push(entry);
      }
    }

    return apiOk({
      ok: true,
      slides,
      sponsoredBanners: activeSponsored,
      productAds: productSlides,
    });
  } catch (error) {
    console.error("PUBLIC_HOMEPAGE_ADS_ERROR", error);
    return apiOk({ ok: true, slides: [], sponsoredBanners: [], productAds: [] });
  }
}
