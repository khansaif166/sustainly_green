import assert from "node:assert/strict";
import test from "node:test";
import * as XLSX from "xlsx";
import { csvCell, importCsv, matchImportImages, validateImportFields, type ImportCatalog, type ImportFields, type ImportReceipt } from "../lib/productImport";
import { parseProductSpreadsheet, productImportWorkbook } from "../lib/productImportSpreadsheet";
import { executeImportRow, runImportQueue, type ImportWorkflow } from "../lib/productImportWorkflow";
import { listingPriceText, productPricingPayload } from "../lib/productPricing";
import { resolveBrowseTaxonomy } from "../lib/productTaxonomy";

const catalog: ImportCatalog = {
  categories: [{ id: "cat-1", name: "Packaging", slug: "packaging" }, { id: "cat-2", name: "Other", slug: "other" }],
  subcategories: [{ id: "sub-1", name: "Bottles", categoryId: "cat-1" }, { id: "sub-2", name: "Consulting", categoryId: "cat-2" }],
  productTypes: [{ id: "type-1", name: "Bamboo Bottle", subcategoryId: "sub-1" }],
  tags: [{ id: "tag-1", name: "Recycled" }, { id: "tag-2", name: "Reusable" }],
};
const fields: ImportFields = { title: "Bamboo Bottle", listing_type: "Product", category_slug: "packaging", price_type: "Fixed Price", price: "350" };
const validate = (patch: ImportFields) => validateImportFields({ ...fields, ...patch }, catalog);

test("valid product fields normalize enums, defaults, names and list values", () => {
  const result = validate({ listing_type: "product", subcategory_name: "bottles", available_for: "b2b;B2C", ship_regions: "countrywide;Worldwide", sustainability_tags: "recycled;Reusable" });
  assert.deepEqual(result.issues, []);
  assert.equal(result.product.categoryId, "cat-1");
  assert.equal(result.product.subCategoryId, "sub-1");
  assert.equal(result.product.productTypeId, null);
  assert.deepEqual(result.product.sustainabilityTagIds, ["tag-1", "tag-2"]);
  assert.equal(result.product.currency, "INR");
  assert.equal(result.product.inStock, true);
  assert.deepEqual(result.product.availableFor, ["B2B", "B2C"]);
});

test("product type is optional but must match the product subcategory", () => {
  assert.equal(validate({ subcategory_name: "Bottles", product_type_name: "Bamboo Bottle" }).product.productTypeId, "type-1");
  assert(validate({ product_type_name: "Bamboo Bottle" }).issues.some(issue => issue.field === "product_type_name"));
  assert(validate({ subcategory_name: "Consulting", product_type_name: "Bamboo Bottle", category_slug: "other" }).issues.some(issue => issue.field === "product_type_name"));
  assert(validate({ listing_type: "Service", subcategory_name: "Bottles", product_type_name: "Bamboo Bottle" }).issues.some(issue => issue.field === "product_type_name"));
});

test("browse hierarchy resolves valid filters and rejects mismatched URL paths", () => {
  const categories = [{ id: "cat-1", name: "Packaging", slug: "packaging" }, { id: "cat-2", name: "Other", slug: "other" }];
  const subcategories = [{ id: "sub-1", categoryId: "cat-1" }];
  const types = [{ id: "type-1", subcategoryId: "sub-1" }];
  const resolve = (listingType: "Product" | "Service" | "Vendor", category: string, subcategory: string, productType: string) =>
    resolveBrowseTaxonomy(listingType, { category, subcategory, productType }, categories, subcategories, types);
  assert.equal(resolve("Product", "packaging", "sub-1", "type-1").productType?.id, "type-1");
  assert.equal(resolve("Product", "cat-1", "sub-1", "type-1").valid, true);
  assert.equal(resolve("Product", "cat-2", "sub-1", "type-1").valid, false);
  assert.equal(resolve("Product", "", "sub-1", "").valid, false);
  assert.equal(resolve("Product", "cat-1", "", "type-1").valid, false);
  assert.equal(resolve("Service", "cat-1", "sub-1", "type-1").valid, false);
  assert.equal(resolve("Vendor", "", "sub-1", "").valid, false);
});

test("required fields and price rules reject incomplete rows", () => {
  for (const field of ["title", "listing_type", "category_slug", "price_type", "price"] as const) assert(validate({ [field]: "" }).issues.some(issue => issue.field === field));
  for (const price of ["0", "-1", "NaN", "₹300", "1,000", "1.234", "1e4", "1000000000000"]) assert(validate({ price }).issues.some(issue => issue.field === "price"));
  assert(validate({ price_type: "Price on Request", price: "50" }).issues.some(issue => issue.field === "price_type"));
  assert.equal(validate({ listing_type: "Service", price_type: "Starts From", price: "25.50" }).issues.length, 0);
});

test("existing quote-only listings keep their pricing on an unrelated edit", () => {
  const existing = { price_type: "Price on Request", price: 500 };
  assert.deepEqual(productPricingPayload({ priceUnit: "kilogram", moq: "" }, existing), { price_unit: "kilogram" });
  assert.throws(() => productPricingPayload({ priceType: "Fixed Price" }, existing), /price greater than zero/);
  assert.deepEqual(productPricingPayload({ priceType: "Fixed Price", price: "500", priceUnit: null }, existing), {
    price_type: "Fixed Price",
    price: 500,
    price_unit: null,
  });
});

test("pricing units are shown only with visible prices", () => {
  const product = { price: 500, currency: "INR", priceUnit: "kilogram" } as const;
  assert.equal(listingPriceText({ ...product, priceType: "Fixed Price" }), "INR 500 per kilogram");
  assert.equal(listingPriceText({ ...product, priceType: "Fixed Price", priceUnit: null }), "INR 500");
  assert.equal(listingPriceText({ ...product, priceType: "Price on Request" }, "Contact for pricing"), "");
});

test("category/subcategory/tag validation prevents mismatches and ambiguity", () => {
  assert(validate({ category_slug: "inactive" }).issues.some(issue => issue.field === "category_slug"));
  assert(validate({ subcategory_name: "Consulting" }).issues.some(issue => issue.field === "subcategory_name"));
  assert(validate({ sustainability_tags: "Missing" }).issues.length);
  assert(validate({ sustainability_tags: "Recycled;recycled" }).issues.length);
  const ambiguous = { ...catalog, subcategories: [...catalog.subcategories, catalog.subcategories[0]], tags: [...catalog.tags, catalog.tags[0]] };
  assert(validateImportFields({ ...fields, subcategory_name: "Bottles", sustainability_tags: "Recycled" }, ambiguous).issues.length >= 2);
});

test("unsupported enums, long text, currencies, stock and image paths are rejected", () => {
  for (const patch of [{ listing_type: "Variant" }, { in_stock: "maybe" }, { currency: "USDT" }, { available_for: "B2G" }, { ship_regions: "Moon" }, { description: "x".repeat(501) }, { image_1: "https://example.test/photo.png" }, { image_1: "same.png", image_2: "same.png" }]) assert(validate(patch).issues.length);
});

test("local photos match exactly and duplicate filenames are not guessed", () => {
  const photo = new File(["bytes"], "photo.png", { type: "image/png" });
  assert.equal(matchImportImages(["photo.png"], [photo]).files.length, 1);
  assert.equal(matchImportImages(["PHOTO.png"], [photo]).issues.length, 1);
  assert.equal(matchImportImages(["photo.png"], [photo, photo]).issues.length, 1);
  assert.equal(matchImportImages([], []).issues.length, 0);
});

function csvBuffer(value: string) { return new TextEncoder().encode(value).buffer as ArrayBuffer; }
function workbookBuffer(sheet: XLSX.WorkSheet) {
  const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, "Products");
  return XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}

test("CSV parsing preserves quotes, multiline descriptions, Unicode and leading zeros", () => {
  const data = 'title,description,listing_type,category_slug,price_type,price\r\n"001 Bottle","Sustainable, reusable\nनमस्ते",Product,packaging,Fixed Price,350';
  const [row] = parseProductSpreadsheet(csvBuffer(data), "products.csv");
  assert.equal(row.fields.title, "001 Bottle");
  assert.equal(row.fields.description, "Sustainable, reusable\nनमस्ते");
  assert.equal(row.sheetRow, 2);
});

test("CSV rejects unknown/duplicate headers, missing columns and empty sheets", () => {
  for (const data of ["", "title\nBottle", "title,title,listing_type,category_slug,price_type\nx,x,Product,packaging,Fixed Price", "title,listing_type,category_slug,price_type,approved\nx,Product,packaging,Price on Request,true"]) assert.throws(() => parseProductSpreadsheet(csvBuffer(data), "products.csv"));
  assert.throws(() => parseProductSpreadsheet(csvBuffer(""), "products.xlsm"));
  assert.throws(() => parseProductSpreadsheet(new ArrayBuffer(10 * 1024 * 1024 + 1), "products.xlsx"));
});

test("XLSX formulas are flagged even with cached values and leading blank rows", () => {
  const sheet = XLSX.utils.aoa_to_sheet([[], [], ["title", "listing_type", "category_slug", "price_type", "price"], ["Bottle", "Product", "packaging", "Fixed Price", "350"]]);
  sheet.A4 = { t: "s", v: "Cached", f: 'CONCAT("Bot","tle")' };
  const [row] = parseProductSpreadsheet(workbookBuffer(sheet), "products.xlsx");
  assert.equal(row.sheetRow, 4);
  assert(row.issues.some(issue => issue.includes("Formula")));
});

test("100 nonempty rows are allowed; 101 are rejected without silent truncation", () => {
  const row = { ...fields, price: "350" };
  assert.equal(parseProductSpreadsheet(csvBuffer(importCsv(Array.from({ length: 100 }, () => row))), "products.csv").length, 100);
  assert.throws(() => parseProductSpreadsheet(csvBuffer(importCsv(Array.from({ length: 101 }, () => row))), "products.csv"), /at most 100/);
});

test("templates round-trip and error exports neutralize spreadsheet formulas", () => {
  const workbook = productImportWorkbook(catalog);
  const rows = parseProductSpreadsheet(workbook.data, "template.xlsx");
  assert.equal(rows.length, 2);
  for (const row of rows) assert.deepEqual(validateImportFields(row.fields, catalog).issues, []);
  assert.equal(parseProductSpreadsheet(csvBuffer(importCsv([fields], ["Correct photo"])), "failed.csv").length, 1);
  assert.equal(csvCell('=HYPERLINK("bad")'), '"\'=HYPERLINK(""bad"")"');
});

const receipt: ImportReceipt = { state: "prepared", attemptId: "attempt", productId: null, images: [{ path: "photo", url: "url" }] };
function workflow(patch: Partial<ImportWorkflow> = {}) {
  const calls: string[] = [];
  return { calls, api: {
    check: async () => { calls.push("check"); return { state: "missing" }; },
    prepare: async () => { calls.push("prepare"); return receipt; },
    upload: async () => { calls.push("upload"); },
    commit: async () => { calls.push("commit"); return { state: "created", productId: "product" }; },
    abort: async () => { calls.push("abort"); return { state: "aborted" }; },
    stage: () => {}, ...patch,
  } satisfies ImportWorkflow };
}

test("import workflow creates a row in the required order", async () => {
  const { api, calls } = workflow();
  assert.deepEqual(await executeImportRow(api), { state: "created", productId: "product" });
  assert.deepEqual(calls, ["check", "prepare", "upload", "commit"]);
});

test("lost commit response keeps uploaded images and retry returns the existing product", async () => {
  const first = workflow({ commit: async () => { throw new Error("Timeout"); } });
  assert.equal((await executeImportRow(first.api)).state, "uncertain");
  assert(!first.calls.includes("abort"));
  const retry = workflow({ check: async () => ({ state: "created", productId: "same-product" }) });
  assert.deepEqual(await executeImportRow(retry.api, true), { state: "created", productId: "same-product" });
  assert.deepEqual(retry.calls, []);
});

test("upload failure aborts only its attempt and never calls commit", async () => {
  const row = workflow({ upload: async () => { throw new Error("Storage offline"); } });
  const result = await executeImportRow(row.api);
  assert.equal(result.state, "failed");
  assert(row.calls.includes("abort"));
  assert(!row.calls.includes("commit"));
});

test("an unresolved prior commit remains uncertain if a later check fails", async () => {
  const row = workflow({ check: async () => { throw new Error("Session expired"); } });
  assert.equal((await executeImportRow(row.api, true)).state, "uncertain");
  assert.equal((await executeImportRow(row.api, false)).state, "failed");
});

test("queue caps concurrency at two rows and processes every row once", async () => {
  let active = 0, maximum = 0;
  const completed: number[] = [];
  await runImportQueue([1, 2, 3, 4, 5], async value => {
    maximum = Math.max(maximum, ++active);
    await new Promise(resolve => setTimeout(resolve, 2));
    completed.push(value); active--;
  });
  assert.equal(maximum, 2);
  assert.deepEqual(completed.sort(), [1, 2, 3, 4, 5]);
});
