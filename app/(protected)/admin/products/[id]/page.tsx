"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Package, IndianRupee, Leaf, Truck, Building2 } from "lucide-react";
import { getStoredSession } from "@/lib/supabaseAuth";
import { DESCRIPTION_MAX_CHARS, RECOMMENDED_DESCRIPTION_WORDS } from "@/lib/productSeo";
import DescriptionWordHint from "@/app/components/DescriptionWordHint";
import ProductImagePicker from "@/app/components/product-images/ProductImagePicker";
import { useProductImages } from "@/app/components/product-images/useProductImages";
import ProductSpecificationsEditor from "@/app/components/product-specifications/ProductSpecificationsEditor";
import ProductTypeSelect, { type ProductTypeOption } from "@/app/components/ProductTypeSelect";
import ProductPricingFields from "@/app/components/ProductPricingFields";
import { isProductPriceType, productPriceError } from "@/lib/productPricing";
import { useProductSpecifications } from "@/app/components/product-specifications/useProductSpecifications";

const LISTING_TYPES = ["Product", "Service"];
const AVAILABILITY   = ["B2B", "B2C"];
const SHIP_REGIONS   = ["Local Only", "Countrywide", "Regional", "Worldwide"];

export default function AdminEditProductPage() {
  const { id }   = useParams();
  const router   = useRouter();

  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState("");

  const [categories,    setCategories]    = useState<any[]>([]);
  const [subCategories, setSubCategories] = useState<any[]>([]);
  const [productTypes, setProductTypes] = useState<ProductTypeOption[]>([]);
  const [tags,          setTags]          = useState<any[]>([]);
  const [vendors,       setVendors]       = useState<any[]>([]);

  const [selectedVendorId, setSelectedVendorId] = useState("");
  const [listingType,       setListingType]       = useState("");
  const [title,             setTitle]             = useState("");
  const [categoryId,        setCategoryId]        = useState("");
  const [subCategoryId,     setSubCategoryId]     = useState("");
  const [productTypeId, setProductTypeId] = useState("");
  const [description,       setDescription]       = useState("");
  const productImages = useProductImages();
  const productSpecifications = useProductSpecifications();
  const { setStoredSpecifications } = productSpecifications;
  const { setStoredImages } = productImages;

  const [availableFor,       setAvailableFor]       = useState<string[]>([]);
  const [priceType,          setPriceType]          = useState("");
  const [price,              setPrice]              = useState("");
  const [currency,           setCurrency]           = useState("INR");
  const [moq,                setMoq]                = useState("");
  const [priceUnit, setPriceUnit] = useState("");
  const [originalPricing, setOriginalPricing] = useState({ priceType: "", price: "" });
  const [discount,           setDiscount]           = useState("");

  const [selectedTags,         setSelectedTags]         = useState<string[]>([]);
  const [sustainabilityClaim,  setSustainabilityClaim]  = useState("");

  const [shipRegions, setShipRegions] = useState<string[]>([]);
  const [inStock,     setInStock]     = useState(true);

  useEffect(() => {
    async function load() {
      const session = getStoredSession();
      if (!session) { router.push("/login"); return; }
      try {
        const res = await fetch(`/api/admin/products/${id}`, { headers: { Authorization: `Bearer ${session.accessToken}` } });
        const payload = await res.json();
        if (!res.ok) throw new Error(payload?.error?.message || "Unable to load product.");
        const p = payload.product;
        setListingType(Array.isArray(p.listingType) ? p.listingType[0] : p.listingType || "");
        setSelectedVendorId(p.vendorId || "");
        setTitle(p.title || "");
        setCategoryId(p.categoryId || "");
        setSubCategoryId(p.subCategoryId || "");
        setProductTypeId(p.productTypeId || "");
        setDescription(p.description || "");
        setStoredSpecifications(p.specifications);
        setStoredImages(p.images || []);
        setAvailableFor(p.availableFor || []);
        const listingPriceType = isProductPriceType(p.priceType) ? p.priceType : "";
        const listingPrice = listingPriceType ? String(p.price ?? "") : "";
        setPriceType(listingPriceType);
        setPrice(listingPrice);
        setOriginalPricing({ priceType: listingPriceType, price: listingPrice });
        setCurrency(p.currency || "INR");
        setMoq(p.moq?.toString() || "");
        setPriceUnit(p.priceUnit || "");
        setDiscount(p.discount || "");
        setSelectedTags(p.sustainabilityTagIds || p.sustainabilityTags || []);
        setSustainabilityClaim(p.sustainabilityClaim || "");
        setShipRegions(p.shipRegions || []);
        setInStock(p.inStock ?? true);
        setCategories(payload.masters?.categories || []);
        setSubCategories(payload.masters?.subCategories || []);
        setProductTypes(payload.masters?.productTypes || []);
        setTags(payload.masters?.tags || []);
        setVendors(payload.masters?.vendors || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load product.");
      } finally { setLoading(false); }
    }
    load();
  }, [id, router, setStoredImages, setStoredSpecifications]);

  function toggle(list: string[], value: string, setter: any, max?: number) {
    setter((prev: string[]) =>
      prev.includes(value)
        ? prev.filter((v: string) => v !== value)
        : max && prev.length >= max ? prev : [...prev, value],
    );
  }

  const filteredSubCats = subCategories.filter(s => s.categoryId === categoryId);
  const pricingChanged = priceType !== originalPricing.priceType || price !== originalPricing.price;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (productImages.busy) return;
    const pricingProblem = pricingChanged ? productPriceError(priceType, price) : null;
    if (pricingProblem) { setError(pricingProblem); return; }
    if (!selectedVendorId) { alert("Please select a vendor"); return; }
    setSaving(true);
    setError("");
    try {
      const specificationValues = productSpecifications.prepareForSave();
      const session = getStoredSession();
      if (!session) { router.push("/login"); return; }
      const orderedImages = await productImages.uploadImages(session.accessToken);
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${session.accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          vendorId: selectedVendorId,
          listingType, title, description,
          categoryId, subCategoryId, productTypeId,
          images: orderedImages,
          specifications: specificationValues,
          availableFor, ...(pricingChanged ? { priceType, price } : {}), currency, moq, priceUnit, discount,
          sustainabilityTagIds: selectedTags,
          sustainabilityClaim, shipRegions, inStock,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error?.message || "Update failed");
      router.push("/admin/products");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally { setSaving(false); }
  }

  if (loading) return (
    <div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 30, height: 30, border: "4px solid #dcfce7", borderTopColor: "#16a34a", borderRadius: "50%", animation: "spin .7s linear infinite" }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  return (
    <>
      <style>{`
        .ape-page{display:flex;flex-direction:column;gap:18px;padding-bottom:48px}
        .ape-hero{background:linear-gradient(135deg,#0a1a10 0%,#0f2318 60%,#0c1e13 100%);border-radius:22px;padding:22px 26px;position:relative;overflow:hidden}
        .ape-hero::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 380px 230px at 90% 50%,rgba(22,163,74,.18) 0%,transparent 65%);pointer-events:none}
        .ape-hero-inner{position:relative;z-index:1;display:flex;align-items:center;gap:14px}
        .ape-back{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;background:rgba(255,255,255,.1);color:#fff;border:none;cursor:pointer;flex-shrink:0;transition:background .15s}
        .ape-back:hover{background:rgba(255,255,255,.18)}
        .ape-hero-title{font-size:20px;font-weight:900;color:#fff;margin:0 0 2px;letter-spacing:-.025em}
        .ape-hero-sub{font-size:13px;color:rgba(255,255,255,.38);margin:0}

        .ape-card{background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:20px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.04)}
        .ape-card-head{padding:16px 20px;border-bottom:1px solid #f3f4f6;display:flex;align-items:center;gap:12px}
        .ape-card-icon{width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
        .ape-card-title{font-size:14px;font-weight:800;color:#111;margin:0}
        .ape-card-body{padding:20px;display:flex;flex-direction:column;gap:16px}

        .ape-label{font-size:12px;font-weight:700;color:#374151;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px}
        .ape-input{width:100%;padding:10px 12px;border:1.5px solid rgba(0,0,0,.1);border-radius:12px;font-size:13px;outline:none;font-family:inherit;background:#fff;box-sizing:border-box;color:#111;transition:border .15s}
        .ape-input:focus{border-color:#16a34a}
        .ape-textarea{width:100%;padding:10px 12px;border:1.5px solid rgba(0,0,0,.1);border-radius:12px;font-size:13px;outline:none;font-family:inherit;background:#fff;box-sizing:border-box;color:#111;resize:none;transition:border .15s}
        .ape-textarea:focus{border-color:#16a34a}
        .ape-select{width:100%;padding:10px 12px;border:1.5px solid rgba(0,0,0,.1);border-radius:12px;font-size:13px;outline:none;font-family:inherit;background:#fff;appearance:none;cursor:pointer;color:#111;box-sizing:border-box;transition:border .15s}
        .ape-select:focus{border-color:#16a34a}
        .ape-help{font-size:11.5px;color:#9ca3af;margin:4px 0 0}

        .ape-chips{display:flex;gap:8px;flex-wrap:wrap}
        .ape-chip{padding:7px 14px;border-radius:50px;font-size:12.5px;font-weight:600;border:1.5px solid rgba(0,0,0,.1);background:#fff;color:#374151;cursor:pointer;font-family:inherit;transition:all .15s}
        .ape-chip.on{background:#f0fdf4;color:#15803d;border-color:#16a34a}


        .ape-2col{display:grid;grid-template-columns:1fr 1fr;gap:14px}
        .ape-commercial-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
        @media(min-width:1024px){.ape-commercial-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
        .ape-checkbox{display:flex;align-items:center;gap:9px;font-size:13px;color:#374151;cursor:pointer}
        .ape-checkbox input{width:16px;height:16px;accent-color:#16a34a;cursor:pointer}

        .ape-submit-row{display:flex;justify-content:flex-end;gap:12px}
        .ape-cancel{padding:11px 22px;border-radius:50px;font-size:13px;font-weight:700;border:1.5px solid rgba(0,0,0,.1);background:#fff;color:#374151;cursor:pointer;font-family:inherit}
        .ape-cancel:hover{background:#f9fafb}
        .ape-submit{display:inline-flex;align-items:center;gap:8px;padding:11px 28px;border-radius:50px;font-size:13px;font-weight:700;background:#16a34a;color:#fff;border:none;cursor:pointer;font-family:inherit;box-shadow:0 3px 10px rgba(22,163,74,.3);transition:all .15s}
        .ape-submit:hover:not(:disabled){background:#15803d}
        .ape-submit:disabled{opacity:.6;cursor:not-allowed}
        .ape-spinner{width:14px;height:14px;border:2.5px solid rgba(255,255,255,.3);border-top-color:#fff;border-radius:50%;animation:ape-spin .7s linear infinite;flex-shrink:0}
        @keyframes ape-spin{to{transform:rotate(360deg)}}

        .ape-err{background:#fef2f2;border:1px solid rgba(220,38,38,.12);border-radius:14px;padding:12px 16px;font-size:13px;color:#dc2626}
      `}</style>

      <div className="ape-page">

        {/* Hero */}
        <div className="ape-hero">
          <div className="ape-hero-inner">
            <button className="ape-back" onClick={() => router.push("/admin/products")}><ArrowLeft size={16} /></button>
            <div>
              <h1 className="ape-hero-title">Edit Product</h1>
              <p className="ape-hero-sub">Update listing details for a vendor</p>
            </div>
          </div>
        </div>

        {error && <div className="ape-err">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Vendor Assignment */}
          <div className="ape-card">
            <div className="ape-card-head">
              <div className="ape-card-icon" style={{ background: "#ede9fe" }}><Building2 size={17} color="#7c3aed" /></div>
              <p className="ape-card-title">Vendor Assignment</p>
            </div>
            <div className="ape-card-body">
              <div>
                <p className="ape-label">Select Vendor *</p>
                <select className="ape-select" value={selectedVendorId} onChange={e => setSelectedVendorId(e.target.value)} required>
                  <option value="">Select a vendor</option>
                  {vendors.map(v => <option key={v.id} value={v.id}>{v.companyName || v.name || v.id}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Basic Info */}
          <div className="ape-card">
            <div className="ape-card-head">
              <div className="ape-card-icon" style={{ background: "#eff6ff" }}><Package size={17} color="#3b82f6" /></div>
              <p className="ape-card-title">Basic Listing Info</p>
            </div>
            <div className="ape-card-body">
              <div>
                <p className="ape-label">Listing Type *</p>
                <div className="ape-chips">
                  {LISTING_TYPES.map(t => (
                    <button key={t} type="button" onClick={() => { setListingType(t); setProductTypeId(""); }} className={`ape-chip${listingType === t ? " on" : ""}`}>{t}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="ape-label">Listing Title *</p>
                <input className="ape-input" placeholder="Eg: Recycled PET Fabric for Apparel" maxLength={120} value={title} onChange={e => setTitle(e.target.value)} required />
              </div>
              <div className="ape-2col">
                <div>
                  <p className="ape-label">Category *</p>
                  <select className="ape-select" value={categoryId} onChange={e => { setCategoryId(e.target.value); setSubCategoryId(""); setProductTypeId(""); }} required>
                    <option value="">Select category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <p className="ape-label">Subcategory *</p>
                  <select className="ape-select" value={subCategoryId} onChange={e => { setSubCategoryId(e.target.value); setProductTypeId(""); }} disabled={!categoryId} required>
                    <option value="">Select subcategory</option>
                    {filteredSubCats.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>
              <ProductTypeSelect listingType={listingType} subcategoryId={subCategoryId} productTypes={productTypes} value={productTypeId} onChange={setProductTypeId} className="ape-select" />
              <div>
                <p className="ape-label">Description * (aim for {RECOMMENDED_DESCRIPTION_WORDS}+ words)</p>
                <textarea className="ape-textarea" rows={10} maxLength={DESCRIPTION_MAX_CHARS} placeholder="What it is and what it's made of, sizes/variants, uses and who buys it, certifications, why it's sustainable, delivery areas, 2–3 FAQs…" value={description} onChange={e => setDescription(e.target.value)} />
                <DescriptionWordHint value={description} />
              </div>
              <ProductImagePicker controller={productImages} disabled={saving} />
            </div>
          </div>

          {/* Specifications */}
          <ProductSpecificationsEditor controller={productSpecifications} disabled={saving || productImages.busy} />

          {/* Commercial */}
          <div className="ape-card">
            <div className="ape-card-head">
              <div className="ape-card-icon" style={{ background: "#fefce8" }}><IndianRupee size={17} color="#ca8a04" /></div>
              <p className="ape-card-title">Commercial Info</p>
            </div>
            <div className="ape-card-body">
              <div>
                <p className="ape-label">Available For *</p>
                <div className="ape-chips">
                  {AVAILABILITY.map(a => (
                    <button key={a} type="button" onClick={() => toggle(availableFor, a, setAvailableFor)} className={`ape-chip${availableFor.includes(a) ? " on" : ""}`}>{a}</button>
                  ))}
                </div>
              </div>
              <ProductPricingFields
                priceType={priceType}
                price={price}
                priceUnit={priceUnit}
                onPriceTypeChange={setPriceType}
                onPriceChange={setPrice}
                onPriceUnitChange={setPriceUnit}
                classPrefix="ape"
                pricePlaceholder="0"
              >
                <label>
                  <span className="ape-label" style={{ display: "block" }}>Currency</span>
                  <input className="ape-input" placeholder="INR" value={currency} onChange={e => setCurrency(e.target.value)} />
                </label>
                <label>
                  <span className="ape-label" style={{ display: "block" }}>MOQ</span>
                  <input className="ape-input" inputMode="decimal" placeholder="Min order qty" value={moq} onChange={e => setMoq(e.target.value)} />
                </label>
              </ProductPricingFields>
              <div>
                <p className="ape-label">Discount / Offer</p>
                <input className="ape-input" placeholder="Eg: 10% off on bulk orders (optional)" value={discount} onChange={e => setDiscount(e.target.value)} />
              </div>
            </div>
          </div>

          {/* Sustainability */}
          <div className="ape-card">
            <div className="ape-card-head">
              <div className="ape-card-icon" style={{ background: "#f0fdf4" }}><Leaf size={17} color="#16a34a" /></div>
              <p className="ape-card-title">Sustainability</p>
            </div>
            <div className="ape-card-body">
              <div>
                <p className="ape-label">Sustainability Tags (max 3)</p>
                <div className="ape-chips">
                  {tags.map(t => (
                    <button key={t.id} type="button" onClick={() => toggle(selectedTags, t.id, setSelectedTags, 3)} className={`ape-chip${selectedTags.includes(t.id) ? " on" : ""}`}>{t.name}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="ape-label">Sustainability Claim</p>
                <input className="ape-input" maxLength={100} placeholder="Eg: Made from 70% recycled PET" value={sustainabilityClaim} onChange={e => setSustainabilityClaim(e.target.value)} />
              </div>
            </div>
          </div>

          {/* Logistics */}
          <div className="ape-card">
            <div className="ape-card-head">
              <div className="ape-card-icon" style={{ background: "#faf5ff" }}><Truck size={17} color="#9333ea" /></div>
              <p className="ape-card-title">Logistics & Availability</p>
            </div>
            <div className="ape-card-body">
              <div>
                <p className="ape-label">Ships / Available To</p>
                <div className="ape-chips">
                  {SHIP_REGIONS.map(r => (
                    <button key={r} type="button" onClick={() => toggle(shipRegions, r, setShipRegions)} className={`ape-chip${shipRegions.includes(r) ? " on" : ""}`}>{r}</button>
                  ))}
                </div>
              </div>
              <label className="ape-checkbox">
                <input type="checkbox" checked={inStock} onChange={e => setInStock(e.target.checked)} />
                In stock and ready to supply
              </label>
            </div>
          </div>

          {/* Submit */}
          <div className="ape-submit-row">
            <button type="button" className="ape-cancel" onClick={() => router.push("/admin/products")}>Cancel</button>
            <button type="submit" className="ape-submit" disabled={saving || productImages.busy}>
              {saving && <span className="ape-spinner" />}
              {saving ? "Updating…" : "Update Listing"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
