"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  Globe2,
  MessageSquareText,
  Package,
  Tag,
  type LucideIcon,
} from "lucide-react";
import Header from "@/app/components/Header";
import Footer from "@/app/components/layouts/Footer";
import BuyerRFQModal from "../../components/ContactVendorModal";
import { getStoredSession } from "@/lib/supabaseAuth";
import { hasPublicPrice, isPriceOnRequest, listingPriceText, priceUnitSuffix } from "@/lib/productPricing";
import type { PublicProduct } from "@/lib/supabasePublic";
import { categoryHref, productHref, vendorHref } from "@/lib/slug";
import ProductSpecificationsTable from "@/app/components/product-specifications/ProductSpecificationsTable";
import styles from "./ProductDetailClient.module.css";

type Product = PublicProduct;

export default function ProductDetailClient({ 
  product,
  otherProducts = [] 
}: { 
  product: Product;
  otherProducts?: Product[];
}) {
  const [open, setOpen] = useState(false);
  const [activeImage, setActiveImage] = useState<string | null>(
    product.images?.[0] || null,
  );

  useEffect(() => {
    const shouldOpenContact =
      new URLSearchParams(window.location.search).get("contact") === "1";
    if (shouldOpenContact && getStoredSession()) setOpen(true);
  }, []);

  const listingLabel = Array.isArray(product.listingType)
    ? product.listingType.join(" · ")
    : product.listingType || "Product";
  const hasPrice = hasPublicPrice(product.price, product.priceType);
  const showPricing = !isPriceOnRequest(product.priceType);
  const minimumOrder = product.moq && product.moq > 0 ? product.moq : undefined;

  const categoryBreadcrumbs: Array<{ label: string; href?: string }> = [];
  if (product.categoryName) {
    const hasCategoryLink = Boolean(product.categorySlug || product.categoryId);
    const params = new URLSearchParams(
      hasCategoryLink ? categoryHref(product.categoryId || "", product.categorySlug).split("?")[1] : "",
    );
    if (listingLabel === "Service") params.set("type", "service");
    categoryBreadcrumbs.push({
      label: product.categoryName,
      href: hasCategoryLink ? `/browse?${params}` : undefined,
    });
    if (product.subcategoryName) {
      const hasSubcategoryLink = hasCategoryLink && Boolean(product.subcategoryId);
      if (hasSubcategoryLink && product.subcategoryId) params.set("subcategory", product.subcategoryId);
      categoryBreadcrumbs.push({
        label: product.subcategoryName,
        href: hasSubcategoryLink ? `/browse?${params}` : undefined,
      });
      if (product.productTypeName && listingLabel !== "Service") {
        const hasProductTypeLink = hasSubcategoryLink && Boolean(product.productTypeId);
        if (hasProductTypeLink && product.productTypeId) params.set("product_type", product.productTypeId);
        categoryBreadcrumbs.push({
          label: product.productTypeName,
          href: hasProductTypeLink ? `/browse?${params}` : undefined,
        });
      }
    }
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#f7f9f8] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 app-page-surface">
        <div className="mx-auto max-w-7xl">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-emerald-200 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to marketplace
          </Link>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(380px,0.92fr)] lg:gap-12">
            {/* Existing Product Images Section */}
            <section className="min-w-0 space-y-4" aria-label="Product images">
              <div className="aspect-[3/2] overflow-hidden rounded-[1.75rem] border border-gray-200 bg-white shadow-sm">
                {activeImage ? (
                  <img
                    src={activeImage}
                    alt={product.title}
                    className="h-full w-full object-contain object-center p-2" 
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-gray-500">
                    No image
                  </div>
                )}
              </div>

              {(product.images?.length ?? 0) > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {(product.images ?? []).map((image, index) => (
                    <button
                      key={image}
                      type="button"
                      onClick={() => setActiveImage(image)}
                      aria-label={`View product image ${index + 1}`}
                      aria-pressed={activeImage === image}
                      className={`shrink-0 overflow-hidden rounded-xl border-2 bg-white p-0.5 transition ${
                        activeImage === image
                          ? "border-emerald-600 shadow-sm"
                          : "border-transparent hover:border-emerald-300"
                      }`}
                    >
                      <img
                        src={image}
                        alt=""
                        className="h-16 w-20 rounded-lg object-contain object-center sm:h-20 sm:w-24"
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Existing Product Details Section */}
            <section className="min-w-0 lg:sticky lg:top-24">
              <div className="rounded-[1.75rem] border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                    {listingLabel}
                  </span>
                  {product.ecoVerified && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      <img
                        src="/eco-verified-badge.png"
                        alt=""
                        className="h-5 w-5 object-contain"
                      />
                      Eco Verified
                    </span>
                  )}
                  {product.approved && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                      <BadgeCheck className="h-4 w-4" strokeWidth={2.25} />
                      Approved listing
                    </span>
                  )}
                </div>

                {categoryBreadcrumbs.length > 0 && (
                  <nav aria-label="Product categories" className="mt-4">
                    <ol className="m-0 flex list-none flex-wrap items-center gap-x-1.5 gap-y-1 p-0 text-xs leading-5 sm:text-[13px]">
                      {categoryBreadcrumbs.map((item, index) => (
                        <li key={index} className="flex min-w-0 max-w-full items-center gap-1.5">
                          {index > 0 && <ChevronRight className="h-3 w-3 shrink-0 text-gray-400" aria-hidden="true" />}
                          {item.href ? (
                            <Link
                              href={item.href}
                              className={`${styles.breadcrumbLink} inline-flex min-h-8 min-w-0 items-center rounded-sm py-1 font-medium [overflow-wrap:anywhere] pointer-coarse:min-h-11`}
                            >
                              {item.label}
                            </Link>
                          ) : <span className="min-w-0 py-1 text-gray-500 [overflow-wrap:anywhere]">{item.label}</span>}
                        </li>
                      ))}
                    </ol>
                  </nav>
                )}

                <h1 className={`${categoryBreadcrumbs.length > 0 ? "mt-2" : "mt-4"} text-3xl font-bold leading-tight tracking-tight text-gray-950 sm:text-4xl`}>
                  {product.title}
                </h1>
                <p className="mt-2 text-sm text-gray-500">
                  Supplied by{" "}
                  <Link
                    href={vendorHref(product.vendorId, product.vendorSlug)}
                    className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                  >
                    {product.vendorName}
                  </Link>
                </p>

                {product.description && (
                  <p className="mt-4 whitespace-pre-line text-[15px] leading-7 text-gray-600">
                    {product.description}
                  </p>
                )}

                <ProductSpecificationsTable specifications={product.specifications} />

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <MetaItem
                    icon={Package}
                    label="Available for"
                    value={product.availableFor?.join(", ") || "Not specified"}
                  />
                  <MetaItem
                    icon={Globe2}
                    label="Service area"
                    value={product.shipRegions?.join(", ") || "Not specified"}
                  />
                </div>

                {(showPricing || minimumOrder) && (
                  <div className="mt-6 rounded-2xl bg-gray-50 p-5 ring-1 ring-inset ring-gray-100">
                    {showPricing && (
                      <>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">
                          Pricing
                        </p>
                        {hasPrice ? (
                          <p className="mt-1 text-2xl font-bold text-gray-950">
                            {product.currency} {product.price}
                            {product.priceType === "Starts From" && "+"}
                            {priceUnitSuffix(product.priceUnit)}
                          </p>
                        ) : (
                          <>
                            <p className="mt-1 text-2xl font-bold text-gray-950">
                              Contact for pricing
                            </p>
                            <p className="mt-1 text-sm leading-5 text-gray-500">
                              Pricing is shared privately based on quantity and delivery requirements.
                            </p>
                          </>
                        )}
                      </>
                    )}
                    {minimumOrder && (
                      <p className="mt-1 text-sm text-gray-600">
                        Minimum order:{" "}
                        <span className="font-semibold text-gray-800">
                          {minimumOrder}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {(product.tagNames?.length ?? 0) > 0 && (
                  <div className="mt-6">
                    <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Sustainability highlights
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(product.tagNames ?? []).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-100 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-800"
                        >
                          <Tag className="h-3 w-3" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-7 border-t border-gray-100 pt-6">
                  <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                  >
                    <MessageSquareText className="h-5 w-5" />
                    Request pricing from vendor
                  </button>
                  <p className="mt-3 text-center text-xs leading-5 text-gray-500">
                    Share your quantity and delivery needs directly with the
                    verified supplier.
                  </p>
                </div>
              </div>
            </section>
          </div>

        {/* NEW: Other Products by Same Vendor */}
          {otherProducts.length > 0 && (
            <section className="mt-16 border-t border-gray-200 pt-10 sm:mt-20">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold tracking-tight text-gray-950">
                  More from {product.vendorName}
                </h2>
                <Link
                  href={vendorHref(product.vendorId, product.vendorSlug)}
                  className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  View all <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
              
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {otherProducts.map((p) => {
                  const itemListingLabel = Array.isArray(p.listingType) 
                    ? p.listingType.join(", ") 
                    : p.listingType || "PRODUCT";
                    
                  return (
                    <Link
                      key={p.id}
                      href={productHref(p.id, p.title)}
                      className="group flex flex-col overflow-hidden rounded-[18px] border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                      {/* Image matches BrowseClient (180px height, contain) */}
                      <div className="relative flex h-[180px] shrink-0 items-center justify-center bg-white p-2.5">
                        <img
                          src={p.images?.[0] || "/placeholder-image.png"}
                          alt={p.title}
                          className="h-full w-full object-contain object-center transition duration-300 group-hover:scale-105"
                        />
                        {p.listingType && (
                          <span className="absolute left-2.5 top-2.5 rounded bg-emerald-900 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                            {Array.isArray(p.listingType) ? p.listingType[0] : p.listingType}
                          </span>
                        )}
                      </div>
                      
                      <div className="flex flex-1 flex-col p-3.5">
                        {/* Category / Listing Type */}
                        <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-gray-500">
                          {itemListingLabel}
                        </p>
                        
                        {/* Title */}
                        <h3 className="text-[15px] font-bold leading-tight text-gray-900 line-clamp-2">
                          {p.title}
                        </h3>
                        
                        {/* Price matches BrowseClient */}
                        <div className="mt-auto pt-3">
                          <p className="text-[15px] font-extrabold text-gray-900">
                            {listingPriceText(p, p.priceType || "Price on request")}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <BuyerRFQModal
          open={open}
          onClose={() => setOpen(false)}
          vendorId={product.vendorId}
          productId={product.id}
          productTitle={product.title}
          productImage={activeImage}
          vendorName={product.vendorName}
          listingType={product.listingType}
        />
      </main>
      <Footer />
    </>
  );
}

function MetaItem({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 gap-3 rounded-xl border border-gray-100 bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-500">
          {label}
        </p>
        <p className="mt-0.5 text-sm font-semibold leading-5 text-gray-800">
          {value}
        </p>
      </div>
    </div>
  );
}
