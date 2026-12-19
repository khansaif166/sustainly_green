import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/apiResponse";
import {
  requireRole,
  supabaseServiceFetch,
  toAuthError,
  toConfigError,
} from "@/lib/supabaseServer";

type EfficiencySettings = {
  companyName?: string;
  alertThresholdPct?: number;
  production?: Record<string, Record<string, number>>;
};

type StoredEfficiencyRecord = {
  id: string;
  facility: string;
  month: string;
  docName: string;
  [key: string]: unknown;
};

type StoredEfficiencyData = {
  settings: EfficiencySettings;
  electricity: StoredEfficiencyRecord[];
  water: StoredEfficiencyRecord[];
  waste: StoredEfficiencyRecord[];
};

type SiteSettingRow = {
  key: string;
  value: StoredEfficiencyData | null;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function settingKeyFor(userId: string) {
  return `vendorEfficiency:${userId}`;
}

function emptyStore(): StoredEfficiencyData {
  return {
    settings: {},
    electricity: [],
    water: [],
    waste: [],
  };
}

async function loadVendorEfficiency(userId: string): Promise<StoredEfficiencyData | null> {
  const rows = await supabaseServiceFetch<SiteSettingRow[]>(
    `/rest/v1/site_settings?${new URLSearchParams({
      select: "key,value",
      key: `eq.${settingKeyFor(userId)}`,
      limit: "1",
    })}`,
  );
  const val = rows[0]?.value;
  if (!val || typeof val !== "object") return null;
  return {
    settings: val.settings && typeof val.settings === "object" ? val.settings : {},
    electricity: Array.isArray(val.electricity) ? val.electricity : [],
    water: Array.isArray(val.water) ? val.water : [],
    waste: Array.isArray(val.waste) ? val.waste : [],
  };
}

async function saveVendorEfficiency(userId: string, data: StoredEfficiencyData): Promise<void> {
  await supabaseServiceFetch<void>("/rest/v1/site_settings?on_conflict=key", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      key: settingKeyFor(userId),
      value: data,
      updated_at: new Date().toISOString(),
    }),
  });
}

export async function GET(request: NextRequest) {
  try {
    const actor = await requireRole(request, ["VENDOR", "ADMIN"]);
    const ownerKey = actor.vendorId || actor.profile.id;
    const stored = await loadVendorEfficiency(ownerKey);

    const hasSavedData = Boolean(
      stored &&
        (stored.electricity.length > 0 ||
          stored.water.length > 0 ||
          stored.waste.length > 0 ||
          Object.keys(stored.settings || {}).length > 0),
    );

    return apiOk({
      ok: true,
      hasSavedData,
      settings: stored?.settings || {},
      electricity: stored?.electricity || [],
      water: stored?.water || [],
      waste: stored?.waste || [],
    });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("VENDOR_EFFICIENCY_GET_ERROR", error);
    return apiError("Unable to load efficiency records.", 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await requireRole(request, ["VENDOR", "ADMIN"]);
    const ownerKey = actor.vendorId || actor.profile.id;
    const body = await request.json();
    const action = typeof body?.action === "string" ? body.action : "";

    const current = (await loadVendorEfficiency(ownerKey)) || emptyStore();

    if (action === "save_settings") {
      current.settings = {
        companyName:
          typeof body.companyName === "string" && body.companyName.trim()
            ? body.companyName.trim()
            : current.settings.companyName,
        alertThresholdPct: Number.isFinite(Number(body.alertThresholdPct))
          ? Number(body.alertThresholdPct)
          : current.settings.alertThresholdPct ?? 8,
        production:
          body.production && typeof body.production === "object"
            ? body.production
            : current.settings.production || {},
      };
      await saveVendorEfficiency(ownerKey, current);
      return apiOk({ ok: true, settings: current.settings });
    }

    if (action === "upsert_record") {
      const rawType: unknown = body?.resourceType;
      if (
        rawType !== "electricity" &&
        rawType !== "water" &&
        rawType !== "waste"
      ) {
        return apiError("Invalid resourceType. Expected electricity, water, or waste.", 400);
      }
      const resourceType: "electricity" | "water" | "waste" = rawType;

      const facility = typeof body.facility === "string" ? body.facility.trim() : "";
      const month = typeof body.month === "string" ? body.month.trim() : "";
      const docName = typeof body.docName === "string" ? body.docName.trim() : "";
      const metrics =
        body.metrics && typeof body.metrics === "object"
          ? (body.metrics as Record<string, unknown>)
          : {};

      if (!facility || !month) {
        return apiError("Facility and reporting month are required.", 400);
      }

      const incomingId = typeof body.id === "string" ? body.id.trim() : "";
      const list = current[resourceType];
      const existingIndex = incomingId
        ? list.findIndex((item) => item.id === incomingId)
        : -1;

      const recordId =
        existingIndex >= 0
          ? incomingId
          : UUID_REGEX.test(incomingId)
            ? incomingId
            : randomUUID();

      const record: StoredEfficiencyRecord = {
        ...metrics,
        id: recordId,
        facility,
        month,
        docName,
      };

      if (existingIndex >= 0) {
        list[existingIndex] = record;
      } else {
        list.push(record);
      }

      await saveVendorEfficiency(ownerKey, current);
      return apiOk({ ok: true, id: recordId, record });
    }

    return apiError("Unsupported efficiency action.", 400);
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("VENDOR_EFFICIENCY_POST_ERROR", error);
    return apiError("Unable to save efficiency record.", 503);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const actor = await requireRole(request, ["VENDOR", "ADMIN"]);
    const ownerKey = actor.vendorId || actor.profile.id;
    const id = request.nextUrl.searchParams.get("id")?.trim() || "";
    if (!id) return apiError("Record ID is required.", 400);

    const current = await loadVendorEfficiency(ownerKey);
    if (!current) return apiOk({ ok: true });

    current.electricity = current.electricity.filter((r) => r.id !== id);
    current.water = current.water.filter((r) => r.id !== id);
    current.waste = current.waste.filter((r) => r.id !== id);

    await saveVendorEfficiency(ownerKey, current);
    return apiOk({ ok: true });
  } catch (error) {
    const authError = toAuthError(error);
    if (authError) return apiError(authError.message, authError.status);
    const configError = toConfigError(error);
    if (configError) return apiError(configError.message, configError.status);
    console.error("VENDOR_EFFICIENCY_DELETE_ERROR", error);
    return apiError("Unable to delete efficiency record.", 503);
  }
}
