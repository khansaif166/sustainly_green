import { revalidatePath } from "next/cache";
import { apiError, apiOk } from "@/lib/apiResponse";
import { ProductPricingError } from "@/lib/productPricing";
import { ProductSpecificationValidationError } from "@/lib/productSpecifications";
import { ProductTypeValidationError, validateProductTypeSelection } from "@/lib/productTypeValidation";
import { productHref } from "@/lib/slug";
import {
  requireRole,
  supabaseServiceFetch,
  SupabaseHttpError,
  toAuthError,
  toConfigError,
} from "@/lib/supabaseServer";
import {
  buildAdminProductPayload,
  getAdminProductMasters,
  loadAdminProduct,
  loadAdminVendor,
  mapMastersForForms,
  mapProduct,
  refreshAdminProduct,
  replaceImages,
  replaceTags,
} from "@/lib/adminProductsServer";


// The live product page lives at /products/{id}/{slug} (see
// app/products/[productId]/[productSlug]/page.tsx, ISR revalidate: 900s),
// not at /products/{id} — that path only exists as the redirect route
// handler. Revalidating just `/products/{id}` therefore never touched the
// cached page itself, so edits (price, MOQ, discount, etc.) silently sat
// stale for up to 15 minutes. Revalidate the real slugged path, plus the
// dynamic route pattern as a safety net for any page still cached under a
// stale slug from before a title change.
function revalidateProductSurfaces(id: string, title?: string | null) {
  revalidatePath(`/products/${id}`);
  if (title) revalidatePath(productHref(id, title));
  revalidatePath("/products/[productId]/[productSlug]", "page");
  revalidatePath("/browse");
  revalidatePath("/find-vendors/[vendorId]", "page");
  revalidatePath("/");
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(request, ["ADMIN"]);
    const { id } = await context.params;
    const [product, masters] = await Promise.all([
      loadAdminProduct(id),
      getAdminProductMasters(),
    ]);

    if (!product) return apiError("Product not found.", 404);

    return apiOk({
      ok: true,
      product: mapProduct(product),
      masters: mapMastersForForms(masters),
    });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("ADMIN_PRODUCT_GET_API_ERROR", error);
    return apiError("Unable to load product.", 503);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(request, ["ADMIN"]);
    const { id } = await context.params;
    const body = await request.json();

    const patch: Record<string, unknown> = {};

    if (body.status) {
      patch.status = body.status;
      patch.approved = body.status === "APPROVED";
    }

    if (body.featured !== undefined) patch.featured = Boolean(body.featured);
    if (body.isAd !== undefined) patch.is_ad = Boolean(body.isAd);
    if (body.ecoVerified !== undefined) patch.eco_verified = Boolean(body.ecoVerified);
    if (body.adActive !== undefined) patch.ad_active = Boolean(body.adActive);

    if (!Object.keys(patch).length) {
      return apiError("No product update was provided.", 400);
    }

    await supabaseServiceFetch<void>(
      `/rest/v1/products?${new URLSearchParams({ id: `eq.${id}` })}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(patch),
      },
    );

    const product = await refreshAdminProduct(id);
    revalidateProductSurfaces(id, product?.title);
    return apiOk({ ok: true, product });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("ADMIN_PRODUCT_PATCH_API_ERROR", error);
    return apiError("Unable to update product.", 503);
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(request, ["ADMIN"]);
    const { id } = await context.params;
    const body = await request.json();
    const vendorId = typeof body.vendorId === "string" ? body.vendorId : "";

    if (!vendorId) return apiError("Please select a vendor.", 400);

    const existing = await loadAdminProduct(id);
    if (!existing) return apiError("Product not found.", 404);

    await validateProductTypeSelection(body, existing.product_type_id);

    const vendor = await loadAdminVendor(vendorId);
    if (!vendor) return apiError("Vendor not found.", 404);

    const payload = buildAdminProductPayload(
      {
        ...body,
        status: body.status || existing.status,
        approved: body.approved ?? existing.approved,
      },
      vendor,
      existing,
    );

    await supabaseServiceFetch<void>(
      `/rest/v1/products?${new URLSearchParams({ id: `eq.${id}` })}`,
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

    const product = await refreshAdminProduct(id);
    revalidateProductSurfaces(id, product?.title);
    return apiOk({ ok: true, product });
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
    console.error("ADMIN_PRODUCT_PUT_API_ERROR", error);
    return apiError("Unable to save product.", 503);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(request, ["ADMIN"]);
    const { id } = await context.params;

    await supabaseServiceFetch<void>(
      `/rest/v1/products?${new URLSearchParams({ id: `eq.${id}` })}`,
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
    console.error("ADMIN_PRODUCT_DELETE_API_ERROR", error);
    return apiError("Unable to delete product.", 503);
  }
}
