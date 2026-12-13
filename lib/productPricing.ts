export const PRODUCT_PRICE_TYPES = ["Fixed Price", "Starts From"] as const;

export const PRICE_UNITS = {
  piece: "Piece",
  unit: "Unit",
  pair: "Pair",
  set: "Set",
  dozen: "Dozen",
  pack: "Pack",
  box: "Box",
  carton: "Carton",
  case: "Case",
  bag: "Bag",
  bottle: "Bottle",
  roll: "Roll",
  sheet: "Sheet",
  bundle: "Bundle",
  bale: "Bale",
  crate: "Crate",
  drum: "Drum",
  pallet: "Pallet",
  gram: "Gram",
  kilogram: "Kilogram",
  tonne: "Tonne",
  millilitre: "Millilitre",
  litre: "Litre",
  centimetre: "Centimetre",
  metre: "Metre",
  square_metre: "Square Metre",
  cubic_metre: "Cubic Metre",
} as const;

export type PriceUnit = keyof typeof PRICE_UNITS;

export function isProductPriceType(value: unknown): value is typeof PRODUCT_PRICE_TYPES[number] {
  return PRODUCT_PRICE_TYPES.some(type => type === value);
}

export function isPriceOnRequest(priceType: string | null | undefined) {
  return priceType?.trim().toLowerCase() === "price on request";
}

export function readPriceUnit(value: unknown): PriceUnit | null {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(PRICE_UNITS, value)
    ? value as PriceUnit
    : null;
}

export function parsePositiveProductPrice(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const decimal = String(value).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(decimal)) return null;
  const price = Number(decimal);
  return price > 0 && price <= 999999999999.99 ? price : null;
}

const PRODUCT_PRICE_TYPE_ERROR = "Choose Fixed Price or Starts From.";
export const PRODUCT_PRICE_ERROR = "Enter a price greater than zero with up to two decimal places.";

export function productPriceError(priceType: unknown, price: unknown) {
  if (!isProductPriceType(priceType)) return PRODUCT_PRICE_TYPE_ERROR;
  return parsePositiveProductPrice(price) === null ? PRODUCT_PRICE_ERROR : null;
}

type StoredProductPrice = {
  price_type: string | null;
  price: number | string | null;
};

export class ProductPricingError extends Error {}

export function productPricingPayload(body: Record<string, unknown>, existing?: StoredProductPrice) {
  const rawUnit = typeof body.priceUnit === "string" ? body.priceUnit.trim() : body.priceUnit;
  const unit = readPriceUnit(rawUnit);
  if (rawUnit !== undefined && rawUnit !== null && rawUnit !== "" && unit === null) {
    throw new ProductPricingError("Choose a supported unit of measure.");
  }
  const unitPayload = rawUnit === undefined ? {} : { price_unit: unit };

  const priceType = typeof body.priceType === "string" ? body.priceType.trim() || null : body.priceType;
  const price = typeof body.price === "string" ? body.price.trim() || null : body.price;
  const savedPrice = existing?.price;
  const unchangedPrice = price === undefined || (price === null
    ? savedPrice == null
    : savedPrice != null && (typeof price === "string" || typeof price === "number") && Number(price) === Number(savedPrice));

  // Omit unchanged fields so legacy edits cannot overwrite a concurrent conversion.
  if (existing && (priceType === undefined || priceType === existing.price_type) && unchangedPrice) {
    return unitPayload;
  }

  const nextType = priceType === undefined ? existing?.price_type : priceType;
  const nextPrice = price === undefined && isProductPriceType(existing?.price_type) ? savedPrice : price;
  const error = productPriceError(nextType, nextPrice);
  if (error) throw new ProductPricingError(error);
  return {
    ...unitPayload,
    ...(priceType !== undefined ? { price_type: nextType } : {}),
    ...(price !== undefined ? { price: parsePositiveProductPrice(nextPrice) } : {}),
  };
}

export function hasPublicPrice(price: number | string | null | undefined, priceType: string | null | undefined) {
  const value = typeof price === "string" ? Number(price) : price;
  return typeof value === "number" && Number.isFinite(value) && value > 0 && !isPriceOnRequest(priceType);
}

export function priceUnitSuffix(value: unknown) {
  const unit = readPriceUnit(value);
  return unit ? ` per ${PRICE_UNITS[unit].toLowerCase()}` : "";
}

export function listingPriceText(product: {
  price?: number | string | null;
  priceType?: string | null;
  priceUnit?: PriceUnit | null;
  currency?: string | null;
}, fallback = "") {
  if (isPriceOnRequest(product.priceType)) return "";
  return hasPublicPrice(product.price, product.priceType)
    ? `${product.currency || "₹"} ${product.price}${priceUnitSuffix(product.priceUnit)}`
    : fallback;
}
