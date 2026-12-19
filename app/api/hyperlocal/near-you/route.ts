import { NextRequest } from "next/server";
import { apiOk } from "@/lib/apiResponse";
import { fetchApprovedProducts, fetchApprovedVendors } from "@/lib/supabasePublic";
import { hasPublicPrice, isPriceOnRequest, priceUnitSuffix } from "@/lib/productPricing";
import {
  haversineDistanceKm,
  resolvePlaceCoordinates,
  type GeoPoint,
} from "@/lib/geo";

function norm(value?: string | null) {
  return (value || "").toLowerCase().trim();
}

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const latNum = Number(sp.get("lat"));
    const lngNum = Number(sp.get("lng"));
    const city = (sp.get("city") || "").trim();
    const state = (sp.get("state") || "").trim();
    const limit = Math.min(20, Math.max(4, Number(sp.get("limit")) || 8));

    let origin: GeoPoint | null =
      Number.isFinite(latNum) && Number.isFinite(lngNum) && sp.get("lat") && sp.get("lng")
        ? { lat: latNum, lng: lngNum }
        : null;

    if (!origin && (city || state)) {
      origin = resolvePlaceCoordinates({ city, state }, false);
    }

    const [products, vendors] = await Promise.all([
      fetchApprovedProducts({ listingType: "Product", limit: 150 }),
      fetchApprovedVendors(1000),
    ]);

    const vendorMap = new Map(vendors.map((v) => [v.id, v]));
    const cityNorm = norm(city);
    const stateNorm = norm(state);

    const ranked = products.map((product) => {
      const vendor = vendorMap.get(product.vendorId);
      const vendorCity = vendor?.city || "";
      const vendorState = vendor?.state || "";
      const vendorCoords = vendor
        ? resolvePlaceCoordinates({
            id: vendor.id,
            city: vendor.city,
            state: vendor.state,
            location: vendor.location,
          }, false)
        : null;

      let distanceKm: number | null = null;
      if (origin && vendorCoords) {
        distanceKm = Math.round(haversineDistanceKm(origin, vendorCoords));
      }

      const sameCity = Boolean(cityNorm && norm(vendorCity).includes(cityNorm));
      const sameState = Boolean(stateNorm && norm(vendorState).includes(stateNorm));

      // Ranking priority: exact city -> same state -> shortest distance -> fallback order
      const tier = sameCity ? 0 : sameState ? 1 : distanceKm !== null ? 2 : 3;
      const sortDist = distanceKm !== null ? distanceKm : 999_999;

      const amount = product.price;
      const currency = product.currency;
      const price =
        amount !== undefined && hasPublicPrice(amount, product.priceType)
          ? (currency === "INR"
              ? `₹${amount.toLocaleString("en-IN")}`
              : `${currency} ${amount.toLocaleString()}`) +
            priceUnitSuffix(product.priceUnit)
          : isPriceOnRequest(product.priceType)
            ? ""
            : "Price on request";

      return {
        tier,
        sortDist,
        card: {
          id: product.id,
          title: product.title,
          price,
          minimumOrder: product.moq && product.moq > 0 ? String(product.moq) : undefined,
          vendor: product.vendorName,
          image: product.images[0] || undefined,
          ecoVerified: product.ecoVerified,
          categoryName: product.categoryName,
          vendorCity: vendorCity || undefined,
          vendorState: vendorState || undefined,
          distanceKm,
        },
      };
    });

    ranked.sort((a, b) => a.tier - b.tier || a.sortDist - b.sortDist);

    return apiOk({
      ok: true,
      products: ranked.slice(0, limit).map((item) => item.card),
    });
  } catch (error) {
    console.error("HYPERLOCAL_NEAR_YOU_ERROR", error);
    return apiOk({ ok: true, products: [] });
  }
}
