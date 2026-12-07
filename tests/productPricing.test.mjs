import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";

const root = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire(import.meta.url);
const scripts = new Map();
const vendorId = "10000000-0000-4000-8000-000000000001";
const listingId = "10000000-0000-4000-8000-000000000002";
const description = "Reusable supplies for offices and workshops. ".repeat(24).trim();
const listing = { vendorId, title: "Reusable supplies", description, listingType: "Product" };

function fixture(products = []) {
  const calls = [];
  const modules = new Map();
  const runtime = vm.createContext({
    URL, URLSearchParams, Request, Response, Headers, AbortSignal, setTimeout,
    process: { env: {
      NEXT_PUBLIC_SUPABASE_URL: "https://supabase.test",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon",
      SUPABASE_SERVICE_ROLE_KEY: "test-service",
    } },
    console: { error() {} },
    async fetch(input, options = {}) {
      const url = new URL(input);
      const method = options.method || "GET";
      const body = options.body ? JSON.parse(options.body) : undefined;
      calls.push({ url, method, body });
      switch (url.pathname) {
        case "/auth/v1/user":
          return Response.json({ id: new Headers(options.headers).get("authorization").slice(7) });
        case "/rest/v1/profiles":
          return Response.json([{ id: "profile", role: url.searchParams.get("auth_user_id").slice(3) }]);
        case "/rest/v1/vendors":
          return Response.json([{ id: vendorId, company_name: "Test Vendor" }]);
        case "/rest/v1/buyers":
          return Response.json([{ id: "buyer" }]);
        case "/rest/v1/products": {
          if (method === "POST") {
            const saved = { id: listingId, moq_unit: null, price_unit: null, ...body };
            products.push(saved);
            return Response.json([saved], { status: 201 });
          }
          const matches = products.filter(row => [...url.searchParams].every(([key, value]) =>
            !value.startsWith("eq.") || String(row[key]) === value.slice(3),
          ));
          if (method === "PATCH") {
            for (const row of matches) Object.assign(row, body);
            return new Response(null, { status: 204 });
          }
          return Response.json(matches);
        }
        case "/rest/v1/categories":
          return Response.json([{ id: listingId, slug: "supplies", name: "Supplies" }]);
        case "/rest/v1/subcategories":
        case "/rest/v1/product_types":
        case "/rest/v1/sustainability_tags":
          return Response.json([]);
        case "/rest/v1/product_images":
        case "/rest/v1/product_sustainability_tags":
          assert.equal(method, "DELETE");
          return new Response(null, { status: 204 });
        case "/rest/v1/rpc/prepare_product_import_row":
          return Response.json({ state: "prepared", attemptId: listingId, paths: [] });
        default:
          throw new Error(`Unexpected fixture request ${method} ${url.pathname}`);
      }
    },
  });

  function load(file) {
    const path = resolve(root, file);
    if (modules.has(path)) return modules.get(path).exports;
    const loadedModule = { exports: {} };
    modules.set(path, loadedModule);
    if (!scripts.has(path)) {
      const code = ts.transpileModule(readFileSync(path, "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
      }).outputText;
      scripts.set(path, new vm.Script(`(function(require,module,exports){${code}\n})`, { filename: path }));
    }
    const localRequire = (name) => {
      if (name === "server-only") return {};
      if (name === "next/cache") return { revalidatePath() {} };
      if (name.startsWith("@/")) return load(`${name.slice(2)}.ts`);
      if (name.startsWith(".")) return load(`${resolve(dirname(path), name)}.ts`);
      return require(name);
    };
    scripts.get(path).runInContext(runtime)(localRequire, loadedModule, loadedModule.exports);
    return loadedModule.exports;
  }

  return { load, calls, products };
}

function request(role, method, data) {
  return new Request("https://app.test/api/products", {
    method,
    headers: { Authorization: `Bearer ${role}`, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

for (const role of ["ADMIN", "VENDOR"]) {
  const route = `app/api/${role.toLowerCase()}/products`;

  test(`${role} create requires a supported price type and a positive price before writing`, async () => {
    const { load, products } = fixture();
    const { POST } = load(`${route}/route.ts`);
    const valid = { ...listing, priceType: "Fixed Price", price: "0.01" };
    for (const patch of [
      { price: undefined }, { price: "" }, { price: "0" }, { price: "-1" },
      { price: "0.001" }, { price: "1000000000000" }, { priceType: undefined },
      { priceType: "Price on Request" }, { priceUnit: "unknown" },
    ]) {
      const response = await POST(request(role, "POST", { ...valid, ...patch }));
      assert.equal(response.status, 400, JSON.stringify(patch));
    }
    assert.equal(products.length, 0);

    const response = await POST(request(role, "POST", { ...valid, priceUnit: "kilogram", moqUnit: "box" }));
    assert.equal(response.status, 201);
    assert.equal(products[0].moq, null);
    assert.equal(products[0].price, 0.01);
    assert.equal(products[0].price_unit, "kilogram");
    assert.equal(products[0].moq_unit, null);
    const { product } = await response.json();
    assert.equal(product.priceUnit, "kilogram");
    assert(!("moqUnit" in product));
    assert(!("moq_unit" in product));
  });

  test(`${role} can edit legacy listings, save an independent unit, and convert pricing explicitly`, async () => {
    const saved = {
      id: listingId, vendor_id: vendorId, description, title: listing.title,
      moq: 5, moq_unit: "box", price_unit: null, price_type: "Price on Request", price: 125,
    };
    const { calls, load } = fixture([saved]);
    const { PUT } = load(`${route}/[id]/route.ts`);
    const edit = (patch) => PUT(request(role, "PUT", { ...listing, moq: 5, ...patch }), { params: Promise.resolve({ id: listingId }) });

    const response = await edit({ title: "Updated title", moq: "", priceUnit: "litre" });
    assert.equal(response.status, 200);
    const { product } = await response.json();
    assert.equal(product.priceUnit, "litre");
    assert.equal(saved.moq, null);
    assert.equal(saved.price_type, "Price on Request");
    assert.equal(saved.price, 125);
    const changed = calls.findLast(call => call.method === "PATCH").body;
    assert(!("price" in changed));
    assert(!("price_type" in changed));
    assert(!("moq_unit" in changed));

    assert.equal((await edit({ priceType: "Starts From" })).status, 400);
    assert.equal(saved.price_type, "Price on Request");
    assert.equal((await edit({ priceType: "Starts From", price: "25.50" })).status, 200);
    assert.equal(saved.price_type, "Starts From");
    assert.equal(saved.price, 25.5);
    assert.equal(saved.price_unit, "litre");
    assert.equal((await edit({ priceUnit: "" })).status, 200);
    assert.equal(saved.price_unit, null);
  });

  test(`${role} spreadsheet import rejects invalid pricing before preparing a row`, async () => {
    const { load, calls } = fixture();
    const { POST } = load(`${route}/import/route.ts`);
    const fields = { title: listing.title, listing_type: "Product", category_slug: "supplies", price_type: "Starts From", price: "25.50", moq: "5" };
    const prepare = (patch) => POST(request(role, "POST", {
      action: "prepare", batchId: vendorId, rowId: listingId, rowNumber: 1, vendorId,
      fields: { ...fields, ...patch }, images: [],
    }));
    const writes = () => calls.filter(call => call.url.pathname.endsWith("/prepare_product_import_row"));
    for (const patch of [{ price: undefined }, { price: "0" }, { price: "-1" }, { price_type: "Price on Request" }]) {
      assert.equal((await prepare(patch)).status, 400);
    }
    assert.equal(writes().length, 0);
    assert.equal((await prepare({})).status, 200);
    const { p_payload: payload } = writes()[0].body;
    assert.equal(payload.price, 25.5);
    assert.equal(payload.priceType, "Starts From");
    assert.equal(payload.moq, 5);
  });
}

test("buyer RFQ list suppresses stored quote-only prices while still returning numeric MOQ", async () => {
  const base = { vendor_id: vendorId, approved: true, in_stock: true, title: listing.title, currency: "INR" };
  const { load } = fixture([
    { ...base, id: "legacy", moq: 12, moq_unit: "box", price_type: "Price on Request", price: 125, price_unit: "litre" },
    { ...base, id: "priced", price_type: "Fixed Price", price: 50, price_unit: "kilogram" },
  ]);
  const response = await load("app/api/buyer/products/route.ts").GET(request("BUYER", "GET"));
  assert.equal(response.status, 200);
  const { products: [legacy, priced] } = await response.json();
  assert.equal(legacy.price, null);
  assert.equal(legacy.moq, 12);
  assert(!("moqUnit" in legacy));
  assert.equal(priced.price, 50);
  assert.equal(priced.priceUnit, "kilogram");
});
