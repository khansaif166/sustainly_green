import { revalidatePath } from "next/cache";
import { apiError, apiOk } from "@/lib/apiResponse";
import { ProductPricingError } from "@/lib/productPricing";
import { ProductSpecificationValidationError } from "@/lib/productSpecifications";
import { ProductTypeValidationError, validateProductTypeSelection } from "@/lib/productTypeValidation";
import { productHref } from "@/lib/slug";
import { descriptionError } from "@/lib/productSeo";
import {
  requireRole,
  supabaseServiceFetch,
  SupabaseHttpError,
  toAuthError,
  toConfigError,
} from "@/lib/supabaseServer";
import {
  buildProductPayload,
  getVendor,
  mapProduct,
  PRODUCT_DETAIL_SELECT,
  type ProductRow,
  replaceImages,
  replaceTags,
} from "@/lib/vendorProductsServer";


// See the matching comment in app/api/admin/products/[id]/route.ts — the
// live product page is at /products/{id}/{slug}, not /products/{id}, so
// revalidating only the id-only path never invalidated the actual cached
// page and vendor edits (MOQ, price, etc.) sat stale for up to 15 minutes.
function revalidateProductSurfaces(id: string, title?: string | null) {
  revalidatePath(`/products/${id}`);
  if (title) revalidatePath(productHref(id, title));
  revalidatePath("/products/[productId]/[productSlug]", "page");
  revalidatePath("/browse");
  revalidatePath("/find-vendors/[vendorId]", "page");
  revalidatePath("/");
}

async function loadOwnedProduct(id: string, vendorId: string) {
  const params = new URLSearchParams({
    select: PRODUCT_DETAIL_SELECT,
    id: `eq.${id}`,
    vendor_id: `eq.${vendorId}`,
    limit: "1",
  });

  const rows = await supabaseServiceFetch<ProductRow[]>(
    `/rest/v1/products?${params.toString()}`,
  );

  return rows[0] || null;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireRole(request, ["VENDOR", "ADMIN"]);

    if (!actor.vendorId) {
      return apiError("Complete vendor onboarding before managing products.", 400);
    }

    const { id } = await context.params;
    const product = await loadOwnedProduct(id, actor.vendorId);

    if (!product) {
      return apiError("Product listing not found.", 404);
    }

    return apiOk({ ok: true, product: mapProduct(product) });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("VENDOR_PRODUCT_GET_API_ERROR", error);
    return apiError("Unable to load product listing.", 503);
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireRole(request, ["VENDOR", "ADMIN"]);

    if (!actor.vendorId) {
      return apiError("Complete vendor onboarding before managing products.", 400);
    }

    const { id } = await context.params;
    const existing = await loadOwnedProduct(id, actor.vendorId);

    if (!existing) {
      return apiError("Product listing not found.", 404);
    }

    const vendor = await getVendor(actor.vendorId);
    if (!vendor) return apiError("Vendor profile not found.", 404);

    const body = await request.json();
    await validateProductTypeSelection(body, existing.product_type_id);
    const payload = buildProductPayload(body, vendor, existing);

    // Untouched legacy descriptions may stay so vendors can still update stock
    // or price; any rewritten description has to meet the minimum length.
    const descriptionChanged =
      (payload.description || "").trim() !== (existing.description || "").trim();
    const descriptionProblem = descriptionChanged ? descriptionError(payload.description) : null;
    if (descriptionProblem) return apiError(descriptionProblem, 400);

    await supabaseServiceFetch<void>(
      `/rest/v1/products?${new URLSearchParams({ id: `eq.${id}`, vendor_id: `eq.${actor.vendorId}` })}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(payload),
      },
    );

    await Promise.all([
      replaceImages(id, body.images),
      replaceTags(id, body.sustainabilityTagIds),
    ]);

    const refreshed = await loadOwnedProduct(id, actor.vendorId);
    if (!refreshed) return apiError("Product listing not found after update.", 404);

    const mapped = mapProduct(refreshed);
    revalidateProductSurfaces(id, mapped.title);
    return apiOk({ ok: true, product: mapped });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    if (error instanceof ProductSpecificationValidationError) return apiError(error.message, 400, { issues: error.issues });
    if (error instanceof ProductTypeValidationError) return apiError(error.message, 400);
    if (error instanceof ProductPricingError) return apiError(error.message, 400);
    if (error instanceof SupabaseHttpError && error.code === "22023") return apiError(error.message, 400);
    if (error instanceof SupabaseHttpError && error.code === "23514") return apiError("Product type no longer matches this listing. Choose an active type and retry.", 400);
    if (error instanceof Error && error.message === "Listing title is required.") {
      return apiError(error.message, 400);
    }
    console.error("VENDOR_PRODUCT_PUT_API_ERROR", error);
    return apiError("Unable to update product listing.", 503);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await requireRole(request, ["VENDOR", "ADMIN"]);

    if (!actor.vendorId) {
      return apiError("Complete vendor onboarding before managing products.", 400);
    }

    const { id } = await context.params;
    const existing = await loadOwnedProduct(id, actor.vendorId);

    if (!existing) {
      return apiError("Product listing not found.", 404);
    }

    await supabaseServiceFetch<void>(
      `/rest/v1/products?${new URLSearchParams({ id: `eq.${id}`, vendor_id: `eq.${actor.vendorId}` })}`,
      {
        method: "DELETE",
        headers: { Prefer: "return=minimal" },
      },
    );

    revalidateProductSurfaces(id);
    return apiOk({ ok: true });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("VENDOR_PRODUCT_DELETE_API_ERROR", error);
    return apiError("Unable to delete product listing.", 503);
  }
}
