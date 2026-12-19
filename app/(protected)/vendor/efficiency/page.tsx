"use client";

import { useEffect, useMemo, useState, type FormEvent, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  ComposedChart,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  LayoutDashboard,
  Zap,
  Droplets,
  Recycle,
  TrendingUp,
  FileSpreadsheet,
  Settings,
  Plus,
  Download,
  RotateCcw,
  Bell,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
  CheckCircle2,
  IndianRupee,
  ShieldCheck,
  Sparkles,
  Search,
  UploadCloud,
  FileCheck2,
  ArrowLeft,
  Info,
} from "lucide-react";
import { getValidSession, fetchCurrentProfile } from "@/lib/supabaseAuth";

/* ──────────────────────────────────────────────────────────────────────────
 * TYPES & CONSTANTS
 * ────────────────────────────────────────────────────────────────────────── */
type ResourceType = "electricity" | "water" | "waste";
type TabId =
  | "dashboard"
  | "electricity"
  | "water"
  | "waste"
  | "savings"
  | "reports"
  | "settings";

type ElectricityRecord = {
  id: string;
  facility: string;
  month: string;
  meterNo: string;
  gridKwh: number;
  solarSelfKwh: number;
  solarExportKwh: number;
  billAmount: number;
  peakDemandKva: number;
  powerFactor: number;
  docName: string;
};

type WaterRecord = {
  id: string;
  facility: string;
  month: string;
  municipalKl: number;
  tankerKl: number;
  recycledKl: number;
  tankerRate: number;
  billAmount: number;
  docName: string;
};

type WasteRecord = {
  id: string;
  facility: string;
  month: string;
  category: string;
  totalKg: number;
  recycledKg: number;
  disposalCost: number;
  recoveryRevenue: number;
  vendor: string;
  docName: string;
};

type UploadedDoc = {
  id: string;
  name: string;
  type: string;
  size: string;
  facility: string;
  month: string;
  utility: string;
  uploadedAt: string;
};

type AppData = {
  companyName: string;
  alertThresholdPct: number;
  production: Record<string, Record<string, number>>;
  electricity: ElectricityRecord[];
  water: WaterRecord[];
  waste: WasteRecord[];
  uploadedDocs: UploadedDoc[];
};

const FACILITIES = ["Pune Chakan Plant", "Bengaluru Peenya Unit"] as const;
const MONTHS = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"] as const;
const MONTH_LABELS: Record<string, string> = {
  "2026-06": "Jun 2026",
  "2026-07": "Jul 2026",
  "2026-08": "Aug 2026",
  "2026-09": "Sep 2026",
  "2026-10": "Oct 2026",
  "2026-11": "Nov 2026",
};
const WASTE_CATEGORIES = [
  "Metal Scrap",
  "Paper & Cardboard",
  "Plastic",
  "Organic Waste",
  "Hazardous Waste",
  "General Waste",
  "E-waste",
  "Glass",
  "Other Waste",
];

const PIE_COLORS = ["#0f2318", "#16a34a", "#0d9488", "#ea580c", "#64748b", "#84cc16"];

function getDefaultDemoState(companyName = "Apex Precision Components Pvt. Ltd."): AppData {
  return {
    companyName,
    alertThresholdPct: 8,
    production: {
      "Pune Chakan Plant": {
        "2026-06": 12000,
        "2026-07": 12400,
        "2026-08": 12300,
        "2026-09": 12200,
        "2026-10": 12500,
        "2026-11": 12600,
      },
      "Bengaluru Peenya Unit": {
        "2026-06": 8200,
        "2026-07": 8400,
        "2026-08": 8350,
        "2026-09": 8300,
        "2026-10": 8500,
        "2026-11": 8450,
      },
    },
    electricity: [
      { id: "el-p1", facility: "Pune Chakan Plant", month: "2026-06", meterNo: "MSEDCL-HT-4091", gridKwh: 48000, solarSelfKwh: 9500, solarExportKwh: 1200, billAmount: 441600, peakDemandKva: 245, powerFactor: 0.96, docName: "MSEDCL_Jun26_Pune.pdf" },
      { id: "el-p2", facility: "Pune Chakan Plant", month: "2026-07", meterNo: "MSEDCL-HT-4091", gridKwh: 50200, solarSelfKwh: 8200, solarExportKwh: 800, billAmount: 466860, peakDemandKva: 258, powerFactor: 0.95, docName: "MSEDCL_Jul26_Pune.pdf" },
      { id: "el-p3", facility: "Pune Chakan Plant", month: "2026-08", meterNo: "MSEDCL-HT-4091", gridKwh: 49000, solarSelfKwh: 8800, solarExportKwh: 950, billAmount: 455700, peakDemandKva: 250, powerFactor: 0.96, docName: "MSEDCL_Aug26_Pune.pdf" },
      { id: "el-p4", facility: "Pune Chakan Plant", month: "2026-09", meterNo: "MSEDCL-HT-4091", gridKwh: 46500, solarSelfKwh: 10400, solarExportKwh: 1400, billAmount: 427800, peakDemandKva: 238, powerFactor: 0.97, docName: "MSEDCL_Sep26_Pune.pdf" },
      { id: "el-p5", facility: "Pune Chakan Plant", month: "2026-10", meterNo: "MSEDCL-HT-4091", gridKwh: 52800, solarSelfKwh: 11000, solarExportKwh: 1500, billAmount: 501600, peakDemandKva: 276, powerFactor: 0.92, docName: "MSEDCL_Oct26_Pune.pdf" },
      { id: "el-p6", facility: "Pune Chakan Plant", month: "2026-11", meterNo: "MSEDCL-HT-4091", gridKwh: 47200, solarSelfKwh: 11600, solarExportKwh: 1750, billAmount: 438960, peakDemandKva: 240, powerFactor: 0.97, docName: "MSEDCL_Nov26_Pune.pdf" },
      { id: "el-b1", facility: "Bengaluru Peenya Unit", month: "2026-06", meterNo: "BESCOM-HT-8820", gridKwh: 31000, solarSelfKwh: 5200, solarExportKwh: 600, billAmount: 279000, peakDemandKva: 160, powerFactor: 0.97, docName: "BESCOM_Jun26_Blr.pdf" },
      { id: "el-b2", facility: "Bengaluru Peenya Unit", month: "2026-07", meterNo: "BESCOM-HT-8820", gridKwh: 32400, solarSelfKwh: 4800, solarExportKwh: 500, billAmount: 291600, peakDemandKva: 165, powerFactor: 0.96, docName: "BESCOM_Jul26_Blr.pdf" },
      { id: "el-b3", facility: "Bengaluru Peenya Unit", month: "2026-08", meterNo: "BESCOM-HT-8820", gridKwh: 31800, solarSelfKwh: 5100, solarExportKwh: 550, billAmount: 286200, peakDemandKva: 162, powerFactor: 0.97, docName: "BESCOM_Aug26_Blr.pdf" },
      { id: "el-b4", facility: "Bengaluru Peenya Unit", month: "2026-09", meterNo: "BESCOM-HT-8820", gridKwh: 30500, solarSelfKwh: 5800, solarExportKwh: 700, billAmount: 274500, peakDemandKva: 155, powerFactor: 0.98, docName: "BESCOM_Sep26_Blr.pdf" },
      { id: "el-b5", facility: "Bengaluru Peenya Unit", month: "2026-10", meterNo: "BESCOM-HT-8820", gridKwh: 33200, solarSelfKwh: 6000, solarExportKwh: 750, billAmount: 302120, peakDemandKva: 170, powerFactor: 0.95, docName: "BESCOM_Oct26_Blr.pdf" },
      { id: "el-b6", facility: "Bengaluru Peenya Unit", month: "2026-11", meterNo: "BESCOM-HT-8820", gridKwh: 34900, solarSelfKwh: 5700, solarExportKwh: 650, billAmount: 324570, peakDemandKva: 178, powerFactor: 0.94, docName: "BESCOM_Nov26_Blr.pdf" },
    ],
    water: [
      { id: "wa-p1", facility: "Pune Chakan Plant", month: "2026-06", municipalKl: 620, tankerKl: 80, recycledKl: 180, tankerRate: 340, billAmount: 68400, docName: "MIDC_Water_Jun26.pdf" },
      { id: "wa-p2", facility: "Pune Chakan Plant", month: "2026-07", municipalKl: 650, tankerKl: 60, recycledKl: 190, tankerRate: 340, billAmount: 65800, docName: "MIDC_Water_Jul26.pdf" },
      { id: "wa-p3", facility: "Pune Chakan Plant", month: "2026-08", municipalKl: 640, tankerKl: 50, recycledKl: 200, tankerRate: 340, billAmount: 62900, docName: "MIDC_Water_Aug26.pdf" },
      { id: "wa-p4", facility: "Pune Chakan Plant", month: "2026-09", municipalKl: 610, tankerKl: 70, recycledKl: 210, tankerRate: 345, billAmount: 66300, docName: "MIDC_Water_Sep26.pdf" },
      { id: "wa-p5", facility: "Pune Chakan Plant", month: "2026-10", municipalKl: 630, tankerKl: 140, recycledKl: 195, tankerRate: 360, billAmount: 86100, docName: "MIDC_Water_Oct26.pdf" },
      { id: "wa-p6", facility: "Pune Chakan Plant", month: "2026-11", municipalKl: 615, tankerKl: 110, recycledKl: 220, tankerRate: 355, billAmount: 77550, docName: "MIDC_Water_Nov26.pdf" },
      { id: "wa-b1", facility: "Bengaluru Peenya Unit", month: "2026-06", municipalKl: 410, tankerKl: 90, recycledKl: 110, tankerRate: 380, billAmount: 54300, docName: "BWSSB_Water_Jun26.pdf" },
      { id: "wa-b2", facility: "Bengaluru Peenya Unit", month: "2026-07", municipalKl: 425, tankerKl: 85, recycledKl: 115, tankerRate: 380, billAmount: 53950, docName: "BWSSB_Water_Jul26.pdf" },
      { id: "wa-b3", facility: "Bengaluru Peenya Unit", month: "2026-08", municipalKl: 420, tankerKl: 80, recycledKl: 120, tankerRate: 380, billAmount: 52400, docName: "BWSSB_Water_Aug26.pdf" },
      { id: "wa-b4", facility: "Bengaluru Peenya Unit", month: "2026-09", municipalKl: 405, tankerKl: 95, recycledKl: 125, tankerRate: 385, billAmount: 55450, docName: "BWSSB_Water_Sep26.pdf" },
      { id: "wa-b5", facility: "Bengaluru Peenya Unit", month: "2026-10", municipalKl: 430, tankerKl: 135, recycledKl: 120, tankerRate: 395, billAmount: 67650, docName: "BWSSB_Water_Oct26.pdf" },
      { id: "wa-b6", facility: "Bengaluru Peenya Unit", month: "2026-11", municipalKl: 445, tankerKl: 165, recycledKl: 115, tankerRate: 400, billAmount: 76850, docName: "BWSSB_Water_Nov26.pdf" },
    ],
    waste: [
      { id: "ws-01", facility: "Pune Chakan Plant", month: "2026-06", category: "Metal Scrap", totalKg: 1450, recycledKg: 1450, disposalCost: 0, recoveryRevenue: 39150, vendor: "Mahalaxmi Metal Recyclers", docName: "Scrap_Note_Jun26.pdf" },
      { id: "ws-02", facility: "Pune Chakan Plant", month: "2026-06", category: "Hazardous Waste", totalKg: 320, recycledKg: 0, disposalCost: 14400, recoveryRevenue: 0, vendor: "Maharashtra Enviro Power Ltd", docName: "Haz_Manifest_Jun26.pdf" },
      { id: "ws-03", facility: "Bengaluru Peenya Unit", month: "2026-06", category: "Paper & Cardboard", totalKg: 920, recycledKg: 860, disposalCost: 1200, recoveryRevenue: 11180, vendor: "Saahas Zero Waste", docName: "Paper_Receipt_Jun26.pdf" },
      { id: "ws-04", facility: "Bengaluru Peenya Unit", month: "2026-06", category: "General Waste", totalKg: 680, recycledKg: 140, disposalCost: 6800, recoveryRevenue: 0, vendor: "BBMP Authorized Collector", docName: "Gen_Log_Jun26.pdf" },
      { id: "ws-05", facility: "Pune Chakan Plant", month: "2026-07", category: "Metal Scrap", totalKg: 1520, recycledKg: 1520, disposalCost: 0, recoveryRevenue: 41040, vendor: "Mahalaxmi Metal Recyclers", docName: "Scrap_Note_Jul26.pdf" },
      { id: "ws-06", facility: "Pune Chakan Plant", month: "2026-07", category: "Hazardous Waste", totalKg: 340, recycledKg: 0, disposalCost: 15300, recoveryRevenue: 0, vendor: "Maharashtra Enviro Power Ltd", docName: "Haz_Manifest_Jul26.pdf" },
      { id: "ws-07", facility: "Bengaluru Peenya Unit", month: "2026-07", category: "Plastic", totalKg: 540, recycledKg: 380, disposalCost: 2400, recoveryRevenue: 6840, vendor: "PlastIndia Polymers", docName: "Plastic_Jul26.pdf" },
      { id: "ws-08", facility: "Bengaluru Peenya Unit", month: "2026-07", category: "Organic Waste", totalKg: 610, recycledKg: 490, disposalCost: 3100, recoveryRevenue: 0, vendor: "GreenEarth Composting", docName: "Organic_Jul26.pdf" },
      { id: "ws-09", facility: "Pune Chakan Plant", month: "2026-08", category: "Metal Scrap", totalKg: 1480, recycledKg: 1480, disposalCost: 0, recoveryRevenue: 39960, vendor: "Mahalaxmi Metal Recyclers", docName: "Scrap_Note_Aug26.pdf" },
      { id: "ws-10", facility: "Pune Chakan Plant", month: "2026-08", category: "Paper & Cardboard", totalKg: 1100, recycledKg: 1020, disposalCost: 1000, recoveryRevenue: 13260, vendor: "Deccan Paper Mills", docName: "Paper_Aug26.pdf" },
      { id: "ws-11", facility: "Bengaluru Peenya Unit", month: "2026-08", category: "Hazardous Waste", totalKg: 290, recycledKg: 0, disposalCost: 13050, recoveryRevenue: 0, vendor: "Karnataka Waste Mgmt Project", docName: "Haz_Aug26.pdf" },
      { id: "ws-12", facility: "Bengaluru Peenya Unit", month: "2026-08", category: "General Waste", totalKg: 640, recycledKg: 160, disposalCost: 6400, recoveryRevenue: 0, vendor: "BBMP Authorized Collector", docName: "Gen_Aug26.pdf" },
      { id: "ws-13", facility: "Pune Chakan Plant", month: "2026-09", category: "Metal Scrap", totalKg: 1580, recycledKg: 1580, disposalCost: 0, recoveryRevenue: 44240, vendor: "Mahalaxmi Metal Recyclers", docName: "Scrap_Note_Sep26.pdf" },
      { id: "ws-14", facility: "Pune Chakan Plant", month: "2026-09", category: "Hazardous Waste", totalKg: 300, recycledKg: 0, disposalCost: 13500, recoveryRevenue: 0, vendor: "Maharashtra Enviro Power Ltd", docName: "Haz_Sep26.pdf" },
      { id: "ws-15", facility: "Bengaluru Peenya Unit", month: "2026-09", category: "Paper & Cardboard", totalKg: 960, recycledKg: 900, disposalCost: 950, recoveryRevenue: 11700, vendor: "Saahas Zero Waste", docName: "Paper_Sep26.pdf" },
      { id: "ws-16", facility: "Bengaluru Peenya Unit", month: "2026-09", category: "Plastic", totalKg: 510, recycledKg: 390, disposalCost: 2100, recoveryRevenue: 7020, vendor: "PlastIndia Polymers", docName: "Plastic_Sep26.pdf" },
      { id: "ws-17", facility: "Pune Chakan Plant", month: "2026-10", category: "Metal Scrap", totalKg: 1620, recycledKg: 1620, disposalCost: 0, recoveryRevenue: 45360, vendor: "Mahalaxmi Metal Recyclers", docName: "Scrap_Note_Oct26.pdf" },
      { id: "ws-18", facility: "Pune Chakan Plant", month: "2026-10", category: "Hazardous Waste", totalKg: 390, recycledKg: 0, disposalCost: 17550, recoveryRevenue: 0, vendor: "Maharashtra Enviro Power Ltd", docName: "Haz_Oct26.pdf" },
      { id: "ws-19", facility: "Pune Chakan Plant", month: "2026-10", category: "General Waste", totalKg: 760, recycledKg: 150, disposalCost: 7600, recoveryRevenue: 0, vendor: "PMRDA Solid Waste", docName: "Gen_Oct26.pdf" },
      { id: "ws-20", facility: "Bengaluru Peenya Unit", month: "2026-10", category: "Paper & Cardboard", totalKg: 1020, recycledKg: 940, disposalCost: 1100, recoveryRevenue: 12220, vendor: "Saahas Zero Waste", docName: "Paper_Oct26.pdf" },
      { id: "ws-21", facility: "Bengaluru Peenya Unit", month: "2026-10", category: "Organic Waste", totalKg: 640, recycledKg: 510, disposalCost: 3200, recoveryRevenue: 0, vendor: "GreenEarth Composting", docName: "Organic_Oct26.pdf" },
      { id: "ws-22", facility: "Pune Chakan Plant", month: "2026-11", category: "Metal Scrap", totalKg: 1710, recycledKg: 1710, disposalCost: 0, recoveryRevenue: 47880, vendor: "Mahalaxmi Metal Recyclers", docName: "Scrap_Note_Nov26.pdf" },
      { id: "ws-23", facility: "Pune Chakan Plant", month: "2026-11", category: "Hazardous Waste", totalKg: 310, recycledKg: 0, disposalCost: 13950, recoveryRevenue: 0, vendor: "Maharashtra Enviro Power Ltd", docName: "Haz_Nov26.pdf" },
      { id: "ws-24", facility: "Pune Chakan Plant", month: "2026-11", category: "Plastic", totalKg: 620, recycledKg: 480, disposalCost: 2200, recoveryRevenue: 8640, vendor: "Chakan Polymer Recovery", docName: "Plastic_Nov26.pdf" },
      { id: "ws-25", facility: "Bengaluru Peenya Unit", month: "2026-11", category: "Paper & Cardboard", totalKg: 1050, recycledKg: 990, disposalCost: 900, recoveryRevenue: 12870, vendor: "Saahas Zero Waste", docName: "Paper_Nov26.pdf" },
      { id: "ws-26", facility: "Bengaluru Peenya Unit", month: "2026-11", category: "General Waste", totalKg: 710, recycledKg: 180, disposalCost: 7100, recoveryRevenue: 0, vendor: "BBMP Authorized Collector", docName: "Gen_Nov26.pdf" },
      { id: "ws-27", facility: "Bengaluru Peenya Unit", month: "2026-11", category: "Organic Waste", totalKg: 590, recycledKg: 500, disposalCost: 2800, recoveryRevenue: 0, vendor: "GreenEarth Composting", docName: "Organic_Nov26.pdf" },
    ],
    uploadedDocs: [
      { id: "doc-1", name: "MSEDCL_Nov26_Pune.pdf", type: "application/pdf", size: "412 KB", facility: "Pune Chakan Plant", month: "2026-11", utility: "Electricity", uploadedAt: "2026-12-03" },
      { id: "doc-2", name: "BWSSB_Water_Nov26.pdf", type: "application/pdf", size: "285 KB", facility: "Bengaluru Peenya Unit", month: "2026-11", utility: "Water", uploadedAt: "2026-12-04" },
      { id: "doc-3", name: "Scrap_Note_Nov26.pdf", type: "application/pdf", size: "198 KB", facility: "Pune Chakan Plant", month: "2026-11", utility: "Waste", uploadedAt: "2026-12-05" },
    ],
  };
}

/* ──────────────────────────────────────────────────────────────────────────
 * FORMATTING & CALCULATION HELPERS
 * ────────────────────────────────────────────────────────────────────────── */
function formatINR(amount: number | null | undefined, decimals = 0): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "N/A";
  const neg = amount < 0;
  const formatted = Math.abs(amount).toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${neg ? "-" : ""}₹${formatted}`;
}

function formatNum(num: number | null | undefined, decimals = 0): string {
  if (num === null || num === undefined || Number.isNaN(num)) return "N/A";
  return Number(num).toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function getPreviousMonth(monthStr: string): string | null {
  const idx = (MONTHS as readonly string[]).indexOf(monthStr);
  return idx > 0 ? MONTHS[idx - 1] : null;
}

function calcMoM(current: number | null, previous: number | null) {
  if (previous === null || previous === 0 || current === null) {
    return { pct: null as number | null, label: "N/A" };
  }
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  return { pct, label: `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%` };
}

function getProductionUnits(data: AppData, facility: string, month: string): number {
  if (facility === "ALL") {
    return FACILITIES.reduce((sum, f) => sum + (data.production[f]?.[month] || 0), 0);
  }
  return data.production[facility]?.[month] || 0;
}

function getElectricityMetrics(data: AppData, facility: string, month: string) {
  const recs = data.electricity.filter(
    (r) => (facility === "ALL" || r.facility === facility) && r.month === month
  );
  if (!recs.length) {
    return {
      hasData: false,
      records: recs,
      gridKwh: 0,
      solarSelfKwh: 0,
      solarExportKwh: 0,
      totalEnergy: 0,
      billAmount: 0,
      unitCost: null as number | null,
      avgPf: null as number | null,
      maxDemand: 0,
      intensity: null as number | null,
    };
  }
  const gridKwh = recs.reduce((s, r) => s + Number(r.gridKwh || 0), 0);
  const solarSelfKwh = recs.reduce((s, r) => s + Number(r.solarSelfKwh || 0), 0);
  const solarExportKwh = recs.reduce((s, r) => s + Number(r.solarExportKwh || 0), 0);
  const billAmount = recs.reduce((s, r) => s + Number(r.billAmount || 0), 0);
  const maxDemand = Math.max(...recs.map((r) => Number(r.peakDemandKva || 0)));
  const avgPf = recs.reduce((s, r) => s + Number(r.powerFactor || 0), 0) / recs.length;
  const unitCost = gridKwh > 0 ? billAmount / gridKwh : null;
  const units = getProductionUnits(data, facility, month);
  const totalEnergy = gridKwh + solarSelfKwh;
  const intensity = units > 0 ? totalEnergy / units : null;
  return { hasData: true, records: recs, gridKwh, solarSelfKwh, solarExportKwh, totalEnergy, billAmount, unitCost, avgPf, maxDemand, intensity };
}

function getWaterMetrics(data: AppData, facility: string, month: string) {
  const recs = data.water.filter(
    (r) => (facility === "ALL" || r.facility === facility) && r.month === month
  );
  if (!recs.length) {
    return {
      hasData: false,
      records: recs,
      municipalKl: 0,
      tankerKl: 0,
      recycledKl: 0,
      totalKl: 0,
      billAmount: 0,
      unitCost: null as number | null,
      tankerSharePct: null as number | null,
      intensity: null as number | null,
    };
  }
  const municipalKl = recs.reduce((s, r) => s + Number(r.municipalKl || 0), 0);
  const tankerKl = recs.reduce((s, r) => s + Number(r.tankerKl || 0), 0);
  const recycledKl = recs.reduce((s, r) => s + Number(r.recycledKl || 0), 0);
  const totalKl = municipalKl + tankerKl + recycledKl;
  const billAmount = recs.reduce((s, r) => s + Number(r.billAmount || 0), 0);
  const unitCost = totalKl > 0 ? billAmount / totalKl : null;
  const tankerSharePct = totalKl > 0 ? (tankerKl / totalKl) * 100 : null;
  const units = getProductionUnits(data, facility, month);
  const intensity = units > 0 ? (totalKl / units) * 100 : null;
  return { hasData: true, records: recs, municipalKl, tankerKl, recycledKl, totalKl, billAmount, unitCost, tankerSharePct, intensity };
}

function getWasteMetrics(data: AppData, facility: string, month: string) {
  const recs = data.waste.filter(
    (r) => (facility === "ALL" || r.facility === facility) && r.month === month
  );
  if (!recs.length) {
    return {
      hasData: false,
      records: recs,
      totalKg: 0,
      recycledKg: 0,
      nonRecycledKg: 0,
      recoveryRatePct: null as number | null,
      disposalCost: 0,
      recoveryRevenue: 0,
      netCost: 0,
      intensity: null as number | null,
    };
  }
  const totalKg = recs.reduce((s, r) => s + Number(r.totalKg || 0), 0);
  const recycledKg = recs.reduce((s, r) => s + Number(r.recycledKg || 0), 0);
  const nonRecycledKg = Math.max(0, totalKg - recycledKg);
  const recoveryRatePct = totalKg > 0 ? (recycledKg / totalKg) * 100 : null;
  const disposalCost = recs.reduce((s, r) => s + Number(r.disposalCost || 0), 0);
  const recoveryRevenue = recs.reduce((s, r) => s + Number(r.recoveryRevenue || 0), 0);
  const netCost = disposalCost - recoveryRevenue;
  const units = getProductionUnits(data, facility, month);
  const intensity = units > 0 ? totalKg / units : null;
  return { hasData: true, records: recs, totalKg, recycledKg, nonRecycledKg, recoveryRatePct, disposalCost, recoveryRevenue, netCost, intensity };
}

function getCombinedMetrics(data: AppData, facility: string, month: string) {
  const el = getElectricityMetrics(data, facility, month);
  const wa = getWaterMetrics(data, facility, month);
  const ws = getWasteMetrics(data, facility, month);
  const hasAnyData = el.hasData || wa.hasData || ws.hasData;
  const netResourceCost = el.billAmount + wa.billAmount + ws.disposalCost - ws.recoveryRevenue;
  return { hasAnyData, el, wa, ws, netResourceCost };
}

function generateSavingsOpportunities(data: AppData, facility: string, month: string) {
  const curr = getCombinedMetrics(data, facility, month);
  const opps = [];

  if (curr.wa.hasData && curr.wa.tankerKl > 80) {
    const reducibleKl = Math.round(curr.wa.tankerKl * 0.45);
    opps.push({
      id: "opp-water-tanker",
      category: "Water",
      title: "Reduce Private Tanker Dependency via STP Polishing & Rainwater Recharge",
      inefficiency: `High tanker intake (${formatNum(curr.wa.tankerKl)} KL, ${curr.wa.tankerSharePct?.toFixed(1)}% share) at ~₹375/KL vs ₹38/KL municipal tariff.`,
      currentCost: curr.wa.billAmount,
      estMonthlySavings: reducibleKl * 375,
      difficulty: "Medium",
      payback: "7–9 months (₹1,45,000 retrofit)",
      action: "Route cooling tower makeup & washroom flushing to treated STP water; fix float-valve overflow in Overhead Tank #2.",
      sustainabilityBenefit: `Conserves ~${formatNum(reducibleKl * 12)} KL/yr of local groundwater and eliminates ~22 diesel tanker trips/month.`,
      confidence: "High (88%)",
      assumptions: `Assumes 45% replacement of tanker volume (${reducibleKl} KL/mo) with treated STP output at ₹375/KL avoided cost.`,
    });
  }

  if (curr.el.hasData) {
    const pfRisk = curr.el.avgPf !== null && curr.el.avgPf < 0.96;
    const estMonthly = pfRisk ? Math.round(curr.el.billAmount * 0.055) : Math.round(curr.el.billAmount * 0.038);
    opps.push({
      id: "opp-elec-pf",
      category: "Electricity",
      title: pfRisk
        ? "APFC Capacitor Bank Tuning & Compressed Air Leak Arrest"
        : "CNC Idle-Load Timer Automation & Solar Self-Consumption Shift",
      inefficiency: pfRisk
        ? `Average Power Factor dipped to ${curr.el.avgPf?.toFixed(2)} with peak demand at ${curr.el.maxDemand} kVA, forfeiting utility PF rebate.`
        : `Non-shift baseline load draws ~14% power during shift changeover while ${formatNum(curr.el.solarExportKwh)} kWh exports at lower feed-in tariff.`,
      currentCost: curr.el.billAmount,
      estMonthlySavings: estMonthly,
      difficulty: "Low",
      payback: "2–3 months (₹45,000 relay & leak audit)",
      action: "Calibrate APFC stages to maintain ≥0.98 PF and stagger hydraulic press startup during 10:00–15:00 solar peak.",
      sustainabilityBenefit: `Reduces grid fossil-fuel draw by ~${formatNum(Math.round(curr.el.gridKwh * 0.045))} kWh/month and maximizes captive solar use.`,
      confidence: "High (91%)",
      assumptions: "Based on HT tariff PF rebate structure (+1.5% for PF ≥0.98) and 3.5% idle-load curtailment.",
    });
  }

  if (curr.ws.hasData) {
    const estMonthly = Math.round(curr.ws.disposalCost * 0.22 + curr.ws.nonRecycledKg * 4.5);
    opps.push({
      id: "opp-waste-seg",
      category: "Waste",
      title: "Source-Level Packaging Segregation & Coolant Oil Skimming",
      inefficiency: `${formatNum(curr.ws.nonRecycledKg)} kg sent to landfill/incineration while unsegregated cartons & film lose scrap resale value.`,
      currentCost: Math.max(0, curr.ws.disposalCost),
      estMonthlySavings: estMonthly,
      difficulty: "Low",
      payback: "Immediate (<1 month, ₹12,000 bin stations)",
      action: "Install floor-level baling bins for LDPE wrap & cardboard; run tramp-oil skimmer to cut hazardous sludge by 20%.",
      sustainabilityBenefit: `Diverts ~${formatNum(Math.round(curr.ws.nonRecycledKg * 0.45 * 12))} kg/year from landfill and cuts chemical incineration.`,
      confidence: "Medium-High (82%)",
      assumptions: "Assumes 20% lower hazardous disposal fees plus ₹14/kg average recovery rate on diverted dry packaging.",
    });
  }

  return opps;
}

function generateAlerts(data: AppData, facility: string, month: string) {
  const prevMonth = getPreviousMonth(month);
  const curr = getCombinedMetrics(data, facility, month);
  const prev = prevMonth ? getCombinedMetrics(data, facility, prevMonth) : null;
  const alerts: { type: string; severity: "high" | "medium" | "ok"; title: string; detail: string }[] = [];

  if (prev && prev.hasAnyData && curr.hasAnyData) {
    const elMom = calcMoM(curr.el.billAmount, prev.el.billAmount);
    if (elMom.pct !== null && elMom.pct >= data.alertThresholdPct) {
      alerts.push({
        type: "Electricity",
        severity: "high",
        title: `Electricity Bill Spiked ${elMom.label}`,
        detail: `${facility === "ALL" ? "Combined facilities" : facility} rose from ${formatINR(prev.el.billAmount)} to ${formatINR(curr.el.billAmount)}.`,
      });
    }
    const waMom = calcMoM(curr.wa.billAmount, prev.wa.billAmount);
    if (waMom.pct !== null && waMom.pct >= data.alertThresholdPct) {
      alerts.push({
        type: "Water",
        severity: "high",
        title: `Water Expense Increased ${waMom.label}`,
        detail: `Tanker intake reached ${formatNum(curr.wa.tankerKl)} KL (${curr.wa.tankerSharePct?.toFixed(1)}% share).`,
      });
    }
  }
  if (curr.el.hasData && curr.el.avgPf !== null && curr.el.avgPf < 0.95) {
    alerts.push({
      type: "Electricity",
      severity: "medium",
      title: `Low Power Factor Alert (${curr.el.avgPf.toFixed(2)})`,
      detail: "PF below 0.95 threshold risks utility surcharge and lost tariff incentives.",
    });
  }
  if (curr.wa.hasData && curr.wa.tankerSharePct !== null && curr.wa.tankerSharePct > 18) {
    alerts.push({
      type: "Water",
      severity: "medium",
      title: `Elevated Tanker Dependency (${curr.wa.tankerSharePct.toFixed(1)}%)`,
      detail: `Private water tankers account for ${formatNum(curr.wa.tankerKl)} KL this month.`,
    });
  }
  if (!alerts.length) {
    alerts.push({
      type: "System",
      severity: "ok",
      title: "All Utilities Within Thresholds",
      detail: `No utility exceeded your ${data.alertThresholdPct}% MoM variance threshold in ${MONTH_LABELS[month]}.`,
    });
  }
  return alerts;
}

/* ──────────────────────────────────────────────────────────────────────────
 * SMALL UI HELPERS
 * ────────────────────────────────────────────────────────────────────────── */
function MomPill({ mom, invertGood = true }: { mom: { pct: number | null; label: string }; invertGood?: boolean }) {
  if (mom.pct === null) {
    return <span className="eq-pill" style={{ background: "#f3f4f6", color: "#6b7280" }}>N/A</span>;
  }
  const neutral = Math.abs(mom.pct) < 0.05;
  const good = invertGood ? mom.pct < 0 : mom.pct > 0;
  const style = neutral
    ? { background: "#f3f4f6", color: "#6b7280" }
    : good
      ? { background: "#f0fdf4", color: "#15803d" }
      : { background: "#fff7ed", color: "#ea580c" };
  const arrow = mom.pct > 0.05 ? "↑" : mom.pct < -0.05 ? "↓" : "→";
  return (
    <span className="eq-pill" style={style}>
      {arrow} {mom.label}
    </span>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * MAIN PAGE COMPONENT
 * ────────────────────────────────────────────────────────────────────────── */
export default function VendorEfficiencyIQPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [appData, setAppData] = useState<AppData>(() => getDefaultDemoState());
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [selectedFacility, setSelectedFacility] = useState<string>("ALL");
  const [selectedMonth, setSelectedMonth] = useState<string>("2026-11");
  const [showNotifs, setShowNotifs] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Reports filters
  const [reportType, setReportType] = useState<string>("ALL");
  const [reportRange, setReportRange] = useState<string>("6M");
  const [reportSearch, setReportSearch] = useState<string>("");
  const [docUtility, setDocUtility] = useState<string>("Electricity");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<ResourceType>("electricity");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);

  // Form fields
  const [fFacility, setFFacility] = useState<string>(FACILITIES[0]);
  const [fMonth, setFMonth] = useState<string>("2026-11");
  const [fMeterNo, setFMeterNo] = useState("MSEDCL-HT-4091");
  const [fBillAmount, setFBillAmount] = useState(440000);
  const [fGridKwh, setFGridKwh] = useState(47500);
  const [fSolarSelf, setFSolarSelf] = useState(10500);
  const [fSolarExport, setFSolarExport] = useState(1200);
  const [fPeakKva, setFPeakKva] = useState(240);
  const [fPowerFactor, setFPowerFactor] = useState(0.97);

  const [fMunicipalKl, setFMunicipalKl] = useState(610);
  const [fTankerKl, setFTankerKl] = useState(90);
  const [fRecycledKl, setFRecycledKl] = useState(200);
  const [fWaterBill, setFWaterBill] = useState(72000);

  const [fWasteCategory, setFWasteCategory] = useState("Metal Scrap");
  const [fVendor, setFVendor] = useState("Mahalaxmi Metal Recyclers");
  const [fTotalKg, setFTotalKg] = useState(1200);
  const [fRecycledKg, setFRecycledKg] = useState(1050);
  const [fDisposalCost, setFDisposalCost] = useState(0);
  const [fRecoveryRevenue, setFRecoveryRevenue] = useState(28500);
  const [fDocFile, setFDocFile] = useState<File | null>(null);

  // Settings form
  const [setCompanyName, setSetCompanyName] = useState("");
  const [setThreshold, setSetThreshold] = useState(8);
  const [setProduction, setSetProduction] = useState<Record<string, Record<string, number>>>({});

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3400);
  };

  // Auth & Supabase DB Load
  useEffect(() => {
    let mounted = true;
    async function init() {
      const session = await getValidSession();
      if (!session) {
        if (mounted) router.push("/login");
        return;
      }

      let profileName = "Apex Precision Components Pvt. Ltd.";
      try {
        const profile = await fetchCurrentProfile();
        if (profile) {
          profileName =
            (profile as { company_name?: string; name?: string }).company_name ||
            (profile as { name?: string }).name ||
            profileName;
        }
      } catch {
        // fallback to default company name
      }

      let loaded = getDefaultDemoState(profileName);
      let usingDemo = true;

      try {
        const res = await fetch("/api/vendor/efficiency", {
          headers: { Authorization: `Bearer ${session.accessToken}` },
        });
        if (res.status === 401 || res.status === 403) {
          if (mounted) router.push("/login");
          return;
        }
        const db = await res.json();
        if (res.ok && db.hasSavedData) {
          loaded = {
            companyName: db.settings?.companyName || profileName,
            alertThresholdPct: db.settings?.alertThresholdPct ?? 8,
            production:
              db.settings?.production && Object.keys(db.settings.production).length > 0
                ? db.settings.production
                : loaded.production,
            electricity: db.electricity || [],
            water: db.water || [],
            waste: db.waste || [],
            uploadedDocs: [],
          };
          usingDemo = false;
        }
      } catch {
        // fallback to demo data if request fails
      }

      if (mounted) {
        setAppData(loaded);
        setIsDemoMode(usingDemo);
        setSetCompanyName(loaded.companyName);
        setSetThreshold(loaded.alertThresholdPct);
        setSetProduction(JSON.parse(JSON.stringify(loaded.production)));
        setLoading(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, [router]);

  /* ── Derived Metrics ── */
  const prevMonth = getPreviousMonth(selectedMonth);
  const curr = useMemo(
    () => getCombinedMetrics(appData, selectedFacility, selectedMonth),
    [appData, selectedFacility, selectedMonth]
  );
  const prev = useMemo(
    () => (prevMonth ? getCombinedMetrics(appData, selectedFacility, prevMonth) : null),
    [appData, selectedFacility, prevMonth]
  );
  const opps = useMemo(
    () => generateSavingsOpportunities(appData, selectedFacility, selectedMonth),
    [appData, selectedFacility, selectedMonth]
  );
  const alerts = useMemo(
    () => generateAlerts(appData, selectedFacility, selectedMonth),
    [appData, selectedFacility, selectedMonth]
  );
  const totalEstMonthlySavings = opps.reduce((s, o) => s + o.estMonthlySavings, 0);
  const activeAlertCount = alerts.filter((a) => a.severity !== "ok").length;

  const monthlySeries = useMemo(
    () =>
      MONTHS.map((m) => {
        const el = getElectricityMetrics(appData, selectedFacility, m);
        const wa = getWaterMetrics(appData, selectedFacility, m);
        const ws = getWasteMetrics(appData, selectedFacility, m);
        return {
          month: MONTH_LABELS[m].replace(" 2026", ""),
          fullMonth: MONTH_LABELS[m],
          elBill: el.billAmount,
          waBill: wa.billAmount,
          wsNet: Math.max(0, ws.netCost),
          gridKwh: el.gridKwh,
          solarKwh: el.solarSelfKwh,
          elRate: el.unitCost ? Number(el.unitCost.toFixed(2)) : 0,
          elIntensity: el.intensity ? Number(el.intensity.toFixed(2)) : 0,
          waTotal: wa.totalKl,
          waRate: wa.unitCost ? Number(wa.unitCost.toFixed(2)) : 0,
          waIntensity: wa.intensity ? Number(wa.intensity.toFixed(2)) : 0,
          wsRecycled: ws.recycledKg,
          wsNonRecycled: ws.nonRecycledKg,
          wsTotal: ws.totalKg,
          wsDispCost: ws.disposalCost,
          wsRevenue: ws.recoveryRevenue,
        };
      }),
    [appData, selectedFacility]
  );

  const unifiedRecords = useMemo(() => {
    const list: {
      id: string;
      type: ResourceType;
      typeLabel: string;
      facility: string;
      month: string;
      summary: string;
      netCost: number;
      docName: string;
    }[] = [];

    appData.electricity.forEach((r) =>
      list.push({
        id: r.id,
        type: "electricity",
        typeLabel: "Electricity",
        facility: r.facility,
        month: r.month,
        summary: `Meter ${r.meterNo} • ${formatNum(r.gridKwh)} kWh Grid + ${formatNum(r.solarSelfKwh)} kWh Solar`,
        netCost: Number(r.billAmount),
        docName: r.docName || "—",
      })
    );
    appData.water.forEach((r) => {
      const tot = Number(r.municipalKl) + Number(r.tankerKl) + Number(r.recycledKl);
      list.push({
        id: r.id,
        type: "water",
        typeLabel: "Water",
        facility: r.facility,
        month: r.month,
        summary: `${formatNum(tot)} KL Total (${formatNum(r.tankerKl)} KL Tanker, ${formatNum(r.recycledKl)} KL Recycled)`,
        netCost: Number(r.billAmount),
        docName: r.docName || "—",
      });
    });
    appData.waste.forEach((r) =>
      list.push({
        id: r.id,
        type: "waste",
        typeLabel: "Waste",
        facility: r.facility,
        month: r.month,
        summary: `${r.category}: ${formatNum(r.totalKg)} kg (${formatNum(r.recycledKg)} kg recycled) • ${r.vendor}`,
        netCost: Number(r.disposalCost) - Number(r.recoveryRevenue),
        docName: r.docName || "—",
      })
    );

    const currIdx = (MONTHS as readonly string[]).indexOf(selectedMonth);
    const allowedMonths: readonly string[] =
      reportRange === "1M"
        ? [selectedMonth]
        : reportRange === "3M"
          ? MONTHS.slice(Math.max(0, currIdx - 2), currIdx + 1)
          : MONTHS;

    const q = reportSearch.trim().toLowerCase();
    return list
      .filter((r) => reportType === "ALL" || r.type === reportType)
      .filter((r) => selectedFacility === "ALL" || r.facility === selectedFacility)
      .filter((r) => allowedMonths.includes(r.month))
      .filter(
        (r) =>
          !q ||
          r.facility.toLowerCase().includes(q) ||
          r.summary.toLowerCase().includes(q) ||
          r.typeLabel.toLowerCase().includes(q) ||
          r.month.includes(q)
      )
      .sort((a, b) => b.month.localeCompare(a.month));
  }, [appData, selectedFacility, selectedMonth, reportType, reportRange, reportSearch]);

  /* ── CRUD Handlers (Connected to Supabase via /api/vendor/efficiency) ── */
  const openModal = (type: ResourceType, id: string | null = null) => {
    setModalType(type);
    setEditingId(id);
    setFDocFile(null);

    if (type === "electricity") {
      const ex = id ? appData.electricity.find((r) => r.id === id) : null;
      setFFacility(ex?.facility || (selectedFacility === "ALL" ? FACILITIES[0] : selectedFacility));
      setFMonth(ex?.month || selectedMonth);
      setFMeterNo(ex?.meterNo || "MSEDCL-HT-4091");
      setFBillAmount(ex?.billAmount ?? 440000);
      setFGridKwh(ex?.gridKwh ?? 47500);
      setFSolarSelf(ex?.solarSelfKwh ?? 10500);
      setFSolarExport(ex?.solarExportKwh ?? 1200);
      setFPeakKva(ex?.peakDemandKva ?? 240);
      setFPowerFactor(ex?.powerFactor ?? 0.97);
    } else if (type === "water") {
      const ex = id ? appData.water.find((r) => r.id === id) : null;
      setFFacility(ex?.facility || (selectedFacility === "ALL" ? FACILITIES[0] : selectedFacility));
      setFMonth(ex?.month || selectedMonth);
      setFMunicipalKl(ex?.municipalKl ?? 610);
      setFTankerKl(ex?.tankerKl ?? 90);
      setFRecycledKl(ex?.recycledKl ?? 200);
      setFWaterBill(ex?.billAmount ?? 72000);
    } else {
      const ex = id ? appData.waste.find((r) => r.id === id) : null;
      setFFacility(ex?.facility || (selectedFacility === "ALL" ? FACILITIES[0] : selectedFacility));
      setFMonth(ex?.month || selectedMonth);
      setFWasteCategory(ex?.category || "Metal Scrap");
      setFVendor(ex?.vendor || "Mahalaxmi Metal Recyclers");
      setFTotalKg(ex?.totalKg ?? 1200);
      setFRecycledKg(ex?.recycledKg ?? 1050);
      setFDisposalCost(ex?.disposalCost ?? 0);
      setFRecoveryRevenue(ex?.recoveryRevenue ?? 28500);
    }
    setModalOpen(true);
  };

  const handleSaveRecord = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const session = await getValidSession();
      if (!session) {
        router.push("/login");
        return;
      }

      const existingDoc =
        editingId && modalType === "electricity"
          ? appData.electricity.find((r) => r.id === editingId)?.docName || ""
          : editingId && modalType === "water"
            ? appData.water.find((r) => r.id === editingId)?.docName || ""
            : editingId && modalType === "waste"
              ? appData.waste.find((r) => r.id === editingId)?.docName || ""
              : "";

      const docName = fDocFile ? fDocFile.name : existingDoc;

      let metrics: Record<string, unknown> = {};
      if (modalType === "electricity") {
        metrics = {
          meterNo: fMeterNo.trim(),
          gridKwh: Number(fGridKwh),
          solarSelfKwh: Number(fSolarSelf || 0),
          solarExportKwh: Number(fSolarExport || 0),
          billAmount: Number(fBillAmount),
          peakDemandKva: Number(fPeakKva || 0),
          powerFactor: Number(fPowerFactor || 0.96),
        };
      } else if (modalType === "water") {
        metrics = {
          municipalKl: Number(fMunicipalKl),
          tankerKl: Number(fTankerKl),
          recycledKl: Number(fRecycledKl),
          tankerRate: 365,
          billAmount: Number(fWaterBill),
        };
      } else {
        const tot = Number(fTotalKg);
        const rec = Math.min(tot, Number(fRecycledKg));
        metrics = {
          category: fWasteCategory,
          totalKg: tot,
          recycledKg: rec,
          disposalCost: Number(fDisposalCost),
          recoveryRevenue: Number(fRecoveryRevenue),
          vendor: fVendor.trim(),
        };
      }

      const res = await fetch("/api/vendor/efficiency", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({
          action: "upsert_record",
          id: editingId,
          resourceType: modalType,
          facility: fFacility,
          month: fMonth,
          docName,
          metrics,
        }),
      });

      const saved = await res.json();
      if (!res.ok) throw new Error(saved.error || "Failed to save record.");

      const recordId = saved.id || editingId || `${modalType}-${Date.now()}`;

      // If transitioning from demo mode to live DB, start clean with the newly saved record
      const base: AppData = isDemoMode
        ? {
            ...appData,
            electricity: [],
            water: [],
            waste: [],
            uploadedDocs: [],
          }
        : {
            ...appData,
            electricity: [...appData.electricity],
            water: [...appData.water],
            waste: [...appData.waste],
            uploadedDocs: [...appData.uploadedDocs],
          };

      if (fDocFile) {
        base.uploadedDocs.unshift({
          id: `doc-${Date.now()}`,
          name: fDocFile.name,
          type: fDocFile.type || "application/octet-stream",
          size: `${Math.max(1, Math.round(fDocFile.size / 1024))} KB`,
          facility: fFacility,
          month: fMonth,
          utility: modalType.charAt(0).toUpperCase() + modalType.slice(1),
          uploadedAt: new Date().toISOString().slice(0, 10),
        });
      }

      if (modalType === "electricity") {
        const rec = { id: recordId, facility: fFacility, month: fMonth, docName, ...metrics } as ElectricityRecord;
        base.electricity =
          editingId && !isDemoMode
            ? base.electricity.map((r) => (r.id === editingId ? rec : r))
            : [...base.electricity, rec];
      } else if (modalType === "water") {
        const rec = { id: recordId, facility: fFacility, month: fMonth, docName, ...metrics } as WaterRecord;
        base.water =
          editingId && !isDemoMode
            ? base.water.map((r) => (r.id === editingId ? rec : r))
            : [...base.water, rec];
      } else {
        const rec = { id: recordId, facility: fFacility, month: fMonth, docName, ...metrics } as WasteRecord;
        base.waste =
          editingId && !isDemoMode
            ? base.waste.map((r) => (r.id === editingId ? rec : r))
            : [...base.waste, rec];
      }

      setAppData(base);
      setIsDemoMode(false);
      setModalOpen(false);
      notify(editingId ? "Record updated in database." : "Record saved to database.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Error saving record.");
    } finally {
      setSaving(false);
    }
  };

  const requestDelete = (type: ResourceType, id: string) => {
    setConfirmState({
      title: "Delete Resource Record?",
      message: "This record will be permanently removed and all KPIs & charts will recalculate immediately.",
      onConfirm: async () => {
        try {
          const session = await getValidSession();
          const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
          if (session && isUuid) {
            const res = await fetch(`/api/vendor/efficiency?id=${encodeURIComponent(id)}`, {
              method: "DELETE",
              headers: { Authorization: `Bearer ${session.accessToken}` },
            });
            if (!res.ok) throw new Error("Failed to delete record from database.");
          }

          setAppData((prevData) => ({
            ...prevData,
            electricity: type === "electricity" ? prevData.electricity.filter((r) => r.id !== id) : prevData.electricity,
            water: type === "water" ? prevData.water.filter((r) => r.id !== id) : prevData.water,
            waste: type === "waste" ? prevData.waste.filter((r) => r.id !== id) : prevData.waste,
          }));
          setConfirmState(null);
          notify("Record deleted.");
        } catch (err) {
          notify(err instanceof Error ? err.message : "Error deleting record.");
        }
      },
    });
  };

  const requestResetDemoView = () => {
    setConfirmState({
      title: "Preview Demo Dataset?",
      message: "Loads the sample 6-month Indian manufacturing dataset in your view without deleting any saved database records.",
      onConfirm: () => {
        const fresh = getDefaultDemoState(appData.companyName);
        setAppData(fresh);
        setIsDemoMode(true);
        setSetCompanyName(fresh.companyName);
        setSetThreshold(fresh.alertThresholdPct);
        setSetProduction(JSON.parse(JSON.stringify(fresh.production)));
        setConfirmState(null);
        notify("Demo dataset loaded for preview.");
      },
    });
  };

  const handleExportCSV = () => {
    const headers = ["Month", "Resource", "Facility", "Summary", "Net_Cost_INR", "Document"];
    const rows = [
      headers.join(","),
      ...unifiedRecords.map((r) =>
        [
          r.month,
          r.typeLabel,
          `"${r.facility.replace(/"/g, '""')}"`,
          `"${r.summary.replace(/"/g, '""')}"`,
          r.netCost,
          `"${r.docName.replace(/"/g, '""')}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sustainly-efficiency-iq-${selectedFacility === "ALL" ? "all" : selectedFacility.toLowerCase().replace(/\s+/g, "-")}-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${unifiedRecords.length} records to CSV.`);
  };

  const handleStandaloneUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAppData((prevData) => ({
      ...prevData,
      uploadedDocs: [
        {
          id: `doc-${Date.now()}`,
          name: file.name,
          type: file.type || "application/octet-stream",
          size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
          facility: selectedFacility === "ALL" ? FACILITIES[0] : selectedFacility,
          month: selectedMonth,
          utility: docUtility,
          uploadedAt: new Date().toISOString().slice(0, 10),
        },
        ...prevData.uploadedDocs,
      ],
    }));
    e.target.value = "";
    notify(`Attached "${file.name}" to session document vault.`);
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const session = await getValidSession();
      if (!session) {
        router.push("/login");
        return;
      }

      const res = await fetch("/api/vendor/efficiency", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({
          action: "save_settings",
          companyName: setCompanyName.trim() || appData.companyName,
          alertThresholdPct: Number(setThreshold) || 8,
          production: setProduction,
        }),
      });

      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Failed to save settings.");

      setAppData((prevData) => ({
        ...prevData,
        companyName: setCompanyName.trim() || prevData.companyName,
        alertThresholdPct: Number(setThreshold) || 8,
        production: JSON.parse(JSON.stringify(setProduction)),
      }));
      notify("Settings & production baselines saved to database.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Error saving settings.");
    } finally {
      setSaving(false);
    }
  };

  const livePreviewText = useMemo(() => {
    if (modalType === "electricity") {
      return fGridKwh > 0 ? `${formatINR(fBillAmount / fGridKwh, 2)} / kWh` : "N/A";
    }
    if (modalType === "water") {
      const tot = Number(fMunicipalKl) + Number(fTankerKl) + Number(fRecycledKl);
      return tot > 0 ? `${formatINR(fWaterBill / tot, 2)} / KL (${formatNum(tot)} KL Total)` : "N/A";
    }
    const rate = fTotalKg > 0 ? `${((fRecycledKg / fTotalKg) * 100).toFixed(1)}%` : "0%";
    return `Net Cost: ${formatINR(fDisposalCost - fRecoveryRevenue)} • Recovery: ${rate}`;
  }, [modalType, fGridKwh, fBillAmount, fMunicipalKl, fTankerKl, fRecycledKl, fWaterBill, fTotalKg, fRecycledKg, fDisposalCost, fRecoveryRevenue]);

  if (loading) {
    return (
      <div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            width: 32,
            height: 32,
            border: "4px solid #dcfce7",
            borderTopColor: "#16a34a",
            borderRadius: "50%",
            animation: "spin .7s linear infinite",
          }}
        />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  /* ── Comparison Helpers ── */
  const elCostMom = prev?.el.hasData && curr.el.hasData ? calcMoM(curr.el.billAmount, prev.el.billAmount) : { pct: null, label: "N/A" };
  const waCostMom = prev?.wa.hasData && curr.wa.hasData ? calcMoM(curr.wa.billAmount, prev.wa.billAmount) : { pct: null, label: "N/A" };
  const wsCostMom = prev?.ws.hasData && curr.ws.hasData ? calcMoM(curr.ws.disposalCost, prev.ws.disposalCost) : { pct: null, label: "N/A" };
  const netSpendMom = prev?.hasAnyData && curr.hasAnyData ? calcMoM(curr.netResourceCost, prev.netResourceCost) : { pct: null, label: "N/A" };
  const verifiedDelta = prev?.hasAnyData && curr.hasAnyData ? prev.netResourceCost - curr.netResourceCost : null;

  const elKwhMom = prev?.el.hasData && curr.el.hasData ? calcMoM(curr.el.gridKwh, prev.el.gridKwh) : { pct: null, label: "N/A" };
  const waKlMom = prev?.wa.hasData && curr.wa.hasData ? calcMoM(curr.wa.totalKl, prev.wa.totalKl) : { pct: null, label: "N/A" };
  const wsKgMom = prev?.ws.hasData && curr.ws.hasData ? calcMoM(curr.ws.totalKg, prev.ws.totalKg) : { pct: null, label: "N/A" };
  const wsRecMom =
    prev?.ws.recoveryRatePct !== null && prev?.ws.recoveryRatePct !== undefined && curr.ws.recoveryRatePct !== null
      ? calcMoM(curr.ws.recoveryRatePct, prev.ws.recoveryRatePct)
      : { pct: null, label: "N/A" };

  const wasteCategoryPie = Object.entries(
    curr.ws.records.reduce<Record<string, number>>((acc, r) => {
      acc[r.category] = (acc[r.category] || 0) + Number(r.totalKg);
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const TABS: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "dashboard", label: "Overview", icon: LayoutDashboard },
    { id: "electricity", label: "Electricity", icon: Zap },
    { id: "water", label: "Water", icon: Droplets },
    { id: "waste", label: "Waste", icon: Recycle },
    { id: "savings", label: "Savings", icon: TrendingUp },
    { id: "reports", label: "Reports & Data", icon: FileSpreadsheet },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <>
      <style>{`
        .eq-page{display:flex;flex-direction:column;gap:20px;padding-bottom:40px}

        /* Hero — Matches Sustainly Green Vendor Dashboard */
        .eq-hero{background:linear-gradient(135deg,#0a1a10 0%,#0f2318 60%,#0c1e13 100%);border-radius:22px;padding:28px;position:relative;overflow:hidden}
        .eq-hero::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 460px 300px at 88% 50%,rgba(22,163,74,.20) 0%,transparent 65%);pointer-events:none}
        .eq-hero-inner{position:relative;z-index:1;display:flex;align-items:flex-start;justify-content:space-between;gap:18px;flex-wrap:wrap}
        .eq-back{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:rgba(255,255,255,.45);text-decoration:none;margin-bottom:10px;transition:color .15s}
        .eq-back:hover{color:#fff}
        .eq-hero-badges{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px}
        .eq-eyebrow{font-size:11px;font-weight:700;color:#4ade80;text-transform:uppercase;letter-spacing:.08em}
        .eq-demo-badge{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:700;padding:3px 10px;border-radius:50px;background:rgba(251,146,60,.16);color:#fdba74;border:1px solid rgba(251,146,60,.3)}
        .eq-live-badge{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:700;padding:3px 10px;border-radius:50px;background:rgba(74,222,128,.16);color:#4ade80;border:1px solid rgba(74,222,128,.3)}
        .eq-hero-title{font-size:24px;font-weight:900;color:#fff;margin:0 0 4px;letter-spacing:-.025em}
        .eq-hero-sub{font-size:13px;color:rgba(255,255,255,.46);margin:0 0 18px}
        .eq-hero-ctas{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
        .eq-btn-primary{display:inline-flex;align-items:center;gap:7px;background:#16a34a;color:#fff;padding:9px 18px;border-radius:50px;font-size:12.5px;font-weight:700;border:none;cursor:pointer;transition:background .15s;box-shadow:0 4px 14px rgba(22,163,74,.35)}
        .eq-btn-primary:hover{background:#15803d}
        .eq-btn-primary:disabled{opacity:.6;cursor:not-allowed}
        .eq-btn-ghost{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.08);color:rgba(255,255,255,.82);padding:9px 16px;border-radius:50px;font-size:12.5px;font-weight:700;border:1.5px solid rgba(255,255,255,.12);cursor:pointer;transition:all .15s}
        .eq-btn-ghost:hover{background:rgba(255,255,255,.15);color:#fff}
        .eq-hero-right{display:flex;flex-direction:column;align-items:flex-end;gap:12px}
        .eq-hero-stat{text-align:right}
        .eq-hero-stat-val{font-size:30px;font-weight:900;color:#4ade80;letter-spacing:-.03em;margin:0;line-height:1}
        .eq-hero-stat-label{font-size:11px;color:rgba(255,255,255,.38);margin:4px 0 0;font-weight:600;text-transform:uppercase;letter-spacing:.05em}

        /* Controls & Tabs Bar */
        .eq-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:18px;padding:10px 14px;box-shadow:0 2px 8px rgba(0,0,0,.04)}
        .eq-tabs{display:flex;gap:6px;flex-wrap:wrap}
        .eq-tab{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:50px;font-size:12.5px;font-weight:700;color:#6b7280;background:transparent;border:none;cursor:pointer;transition:all .15s}
        .eq-tab:hover{background:#f3f4f6;color:#111}
        .eq-tab.active{background:#16a34a;color:#fff;box-shadow:0 3px 10px rgba(22,163,74,.28)}
        .eq-filters{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
        .eq-select{height:36px;border-radius:50px;border:1px solid rgba(0,0,0,.1);background:#f9fafb;padding:0 14px;font-size:12.5px;font-weight:600;color:#111;outline:none;cursor:pointer}
        .eq-select:focus{border-color:#16a34a}
        .eq-bell-wrap{position:relative}
        .eq-bell-btn{width:36px;height:36px;border-radius:50%;border:1px solid rgba(0,0,0,.1);background:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;color:#111;position:relative}
        .eq-bell-badge{position:absolute;top:-3px;right:-3px;min-width:17px;height:17px;border-radius:50px;background:#ea580c;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 4px}
        .eq-notif-pop{position:absolute;right:0;top:44px;width:320px;background:#fff;border:1px solid rgba(0,0,0,.08);border-radius:18px;box-shadow:0 16px 40px rgba(0,0,0,.14);z-index:40;overflow:hidden}
        .eq-notif-hdr{background:#0a1a10;color:#fff;padding:12px 16px;font-size:11.5px;font-weight:700;display:flex;justify-content:space-between;text-transform:uppercase;letter-spacing:.05em}

        /* Grids & Cards */
        .eq-kpi-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
        .eq-kpi-grid-4{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
        .eq-kpi-grid-5{display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:12px}
        .eq-card{background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:18px;padding:18px;box-shadow:0 2px 8px rgba(0,0,0,.04);display:flex;flex-direction:column;gap:8px}
        .eq-card-dark{background:linear-gradient(135deg,#0a1a10 0%,#0f2318 100%);color:#fff;border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:8px}
        .eq-card-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
        .eq-icon-box{width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
        .eq-kpi-val{font-size:23px;font-weight:900;color:#111;letter-spacing:-.03em;margin:0;line-height:1.1}
        .eq-kpi-label{font-size:11.5px;font-weight:600;color:#6b7280;margin:0}
        .eq-kpi-foot{padding-top:8px;border-top:1px solid #f3f4f6;display:flex;justify-content:space-between;font-size:11.5px;color:#6b7280}
        .eq-pill{display:inline-flex;align-items:center;font-size:11px;font-weight:700;padding:3px 9px;border-radius:50px;white-space:nowrap}

        .eq-charts-2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
        @media(max-width:768px){.eq-charts-2{grid-template-columns:1fr}}
        .eq-chart-card{background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:18px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,.04)}
        .eq-sec-title{font-size:11.5px;font-weight:800;color:#9ca3af;letter-spacing:.06em;text-transform:uppercase;margin:0 0 4px}
        .eq-chart-sub{font-size:12px;color:#6b7280;margin:0 0 14px}

        /* Insights Panel */
        .eq-tips{background:linear-gradient(135deg,#f0fdf4 0%,#dcfce7 100%);border:1.5px solid #bbf7d0;border-radius:18px;padding:20px}
        .eq-opp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-top:12px}
        .eq-opp-card{background:#fff;border:1px solid #bbf7d0;border-radius:16px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:10px}

        /* Tables */
        .eq-table-card{background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:18px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.04)}
        .eq-table-hdr{padding:16px 20px;border-bottom:1px solid #f3f4f6;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
        .eq-table-wrap{overflow-x:auto}
        .eq-table{width:100%;border-collapse:collapse;text-align:left;font-size:12.5px}
        .eq-table th{background:#f9fafb;padding:11px 16px;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:#6b7280;border-bottom:1px solid #f3f4f6}
        .eq-table td{padding:12px 16px;border-bottom:1px solid #f9fafb;color:#111}
        .eq-table tr:hover td{background:#f9fafb}
        .eq-num{text-align:right;font-variant-numeric:tabular-nums}
        .eq-icon-btn{width:30px;height:30px;border-radius:8px;border:none;background:transparent;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;color:#6b7280}
        .eq-icon-btn:hover{background:#f3f4f6;color:#111}
        .eq-icon-btn.danger:hover{background:#fff7ed;color:#ea580c}

        .eq-warn{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;background:#fffbeb;border:1.5px solid #fde68a;border-radius:16px;padding:14px 18px}

        /* Modal */
        .eq-backdrop{position:fixed;inset:0;background:rgba(10,26,16,.55);backdrop-filter:blur(4px);z-index:60;display:flex;align-items:center;justify-content:center;padding:16px}
        .eq-modal{background:#fff;border-radius:22px;width:100%;max-width:560px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.22);max-height:90vh;overflow-y:auto}
        .eq-modal-hdr{background:linear-gradient(135deg,#0a1a10,#0f2318);color:#fff;padding:18px 22px;display:flex;align-items:center;justify-content:space-between}
        .eq-form{padding:20px 22px;display:flex;flex-direction:column;gap:14px}
        .eq-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
        @media(max-width:540px){.eq-form-grid{grid-template-columns:1fr}}
        .eq-label{display:block;font-size:11.5px;font-weight:700;color:#374151;margin-bottom:5px}
        .eq-input{width:100%;height:38px;border-radius:11px;border:1px solid #d1d5db;padding:0 12px;font-size:13px;color:#111;outline:none;box-sizing:border-box}
        .eq-input:focus{border-color:#16a34a;box-shadow:0 0 0 3px rgba(22,163,74,.12)}
        .eq-preview{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;font-size:12.5px}
        .eq-toast{position:fixed;bottom:22px;right:22px;z-index:80;background:#0a1a10;color:#fff;padding:12px 18px;border-radius:50px;font-size:12.5px;font-weight:700;display:flex;align-items:center;gap:8px;box-shadow:0 12px 30px rgba(0,0,0,.22);border:1px solid rgba(74,222,128,.3)}
      `}</style>

      <div className="eq-page">
        {/* ── HERO ── */}
        <div className="eq-hero">
          <div className="eq-hero-inner">
            <div>
              <Link href="/vendor/dashboard" className="eq-back">
                <ArrowLeft size={13} /> Back to Vendor Dashboard
              </Link>
              <div className="eq-hero-badges">
                <span className="eq-eyebrow">Sustainly Green • Efficiency IQ</span>
                {isDemoMode ? (
                  <span className="eq-demo-badge">● DEMO PREVIEW – LOG A BILL TO SAVE TO DB</span>
                ) : (
                  <span className="eq-live-badge">● SYNCED WITH SUPABASE</span>
                )}
              </div>
              <h1 className="eq-hero-title">{appData.companyName}</h1>
              <p className="eq-hero-sub">
                Smarter Resource Management. Lower Operating Costs. Track electricity, water &amp; circular waste ROI.
              </p>
              <div className="eq-hero-ctas">
                <button className="eq-btn-primary" onClick={() => openModal("electricity")}>
                  <Plus size={14} /> Log Utility Bill
                </button>
                <button className="eq-btn-ghost" onClick={handleExportCSV}>
                  <Download size={14} /> Export CSV
                </button>
                <button className="eq-btn-ghost" onClick={requestResetDemoView}>
                  <RotateCcw size={14} /> Preview Demo
                </button>
              </div>
            </div>

            <div className="eq-hero-right">
              <div className="eq-hero-stat">
                <p className="eq-hero-stat-val">{formatINR(totalEstMonthlySavings)}/mo</p>
                <p className="eq-hero-stat-label">Est. Potential Savings</p>
              </div>
              <div style={{ fontSize: 12, color: "rgba(255,255,255,.55)", textAlign: "right" }}>
                Net Spend ({MONTH_LABELS[selectedMonth]}):{" "}
                <strong style={{ color: "#fff" }}>{formatINR(curr.netResourceCost)}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* ── TABS & GLOBAL FILTERS ── */}
        <div className="eq-toolbar">
          <div className="eq-tabs">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`eq-tab ${activeTab === id ? "active" : ""}`}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="eq-filters">
            <select
              className="eq-select"
              value={selectedFacility}
              onChange={(e) => setSelectedFacility(e.target.value)}
            >
              <option value="ALL">All Facilities ({FACILITIES.length})</option>
              {FACILITIES.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>

            <select
              className="eq-select"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            >
              {[...MONTHS].reverse().map((m) => (
                <option key={m} value={m}>{MONTH_LABELS[m]}</option>
              ))}
            </select>

            <div className="eq-bell-wrap">
              <button
                className="eq-bell-btn"
                onClick={() => setShowNotifs((v) => !v)}
                aria-label="Threshold alerts"
              >
                <Bell size={15} />
                {activeAlertCount > 0 && <span className="eq-bell-badge">{activeAlertCount}</span>}
              </button>

              {showNotifs && (
                <div className="eq-notif-pop">
                  <div className="eq-notif-hdr">
                    <span>Resource Alerts</span>
                    <span style={{ color: "#4ade80" }}>{activeAlertCount} Active</span>
                  </div>
                  <div style={{ maxHeight: 280, overflowY: "auto" }}>
                    {alerts.map((a, i) => (
                      <div key={i} style={{ padding: "12px 14px", borderTop: i ? "1px solid #f3f4f6" : "none" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, fontWeight: 800, textTransform: "uppercase" }}>
                          <span style={{ color: a.severity === "ok" ? "#15803d" : "#ea580c" }}>{a.type}</span>
                          <span style={{ color: "#9ca3af" }}>{MONTH_LABELS[selectedMonth]}</span>
                        </div>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: "#111", marginTop: 3 }}>{a.title}</div>
                        <div style={{ fontSize: 11.5, color: "#6b7280", marginTop: 2 }}>{a.detail}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
         * TAB 1: OVERVIEW DASHBOARD
         * ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "dashboard" && (
          <>
            {!curr.hasAnyData && (
              <div className="eq-warn">
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <Info size={18} color="#d97706" />
                  <span style={{ fontSize: 13, color: "#92400e", fontWeight: 600 }}>
                    No records found for {selectedFacility === "ALL" ? "any facility" : selectedFacility} in {MONTH_LABELS[selectedMonth]}.
                  </span>
                </div>
                <button className="eq-btn-primary" onClick={() => openModal("electricity")}>
                  + Add Record
                </button>
              </div>
            )}

            <div className="eq-kpi-grid">
              <div className="eq-card">
                <div className="eq-card-top">
                  <div className="eq-icon-box" style={{ background: "#fefce8" }}><Zap size={17} color="#ca8a04" /></div>
                  <MomPill mom={elCostMom} />
                </div>
                <p className="eq-kpi-val">{curr.el.hasData ? formatINR(curr.el.billAmount) : "Missing"}</p>
                <p className="eq-kpi-label">Monthly Electricity Expense</p>
                <div className="eq-kpi-foot">
                  <span>Prev: {prev?.el.hasData ? formatINR(prev.el.billAmount) : "N/A"}</span>
                  <strong>{curr.el.unitCost ? `${formatINR(curr.el.unitCost, 2)}/kWh` : "—"}</strong>
                </div>
              </div>

              <div className="eq-card">
                <div className="eq-card-top">
                  <div className="eq-icon-box" style={{ background: "#eff6ff" }}><Droplets size={17} color="#2563eb" /></div>
                  <MomPill mom={waCostMom} />
                </div>
                <p className="eq-kpi-val">{curr.wa.hasData ? formatINR(curr.wa.billAmount) : "Missing"}</p>
                <p className="eq-kpi-label">Monthly Water Expense</p>
                <div className="eq-kpi-foot">
                  <span>Prev: {prev?.wa.hasData ? formatINR(prev.wa.billAmount) : "N/A"}</span>
                  <strong>{curr.wa.unitCost ? `${formatINR(curr.wa.unitCost, 2)}/KL` : "—"}</strong>
                </div>
              </div>

              <div className="eq-card">
                <div className="eq-card-top">
                  <div className="eq-icon-box" style={{ background: "#fff7ed" }}><Recycle size={17} color="#ea580c" /></div>
                  <MomPill mom={wsCostMom} />
                </div>
                <p className="eq-kpi-val">{curr.ws.hasData ? formatINR(curr.ws.disposalCost) : "Missing"}</p>
                <p className="eq-kpi-label">Waste Disposal Expense</p>
                <div className="eq-kpi-foot">
                  <span style={{ color: "#15803d", fontWeight: 700 }}>Scrap: +{formatINR(curr.ws.recoveryRevenue)}</span>
                  <strong>Net: {formatINR(curr.ws.netCost)}</strong>
                </div>
              </div>

              <div className="eq-card">
                <div className="eq-card-top">
                  <div className="eq-icon-box" style={{ background: "#f3f4f6" }}><IndianRupee size={17} color="#111" /></div>
                  <MomPill mom={netSpendMom} />
                </div>
                <p className="eq-kpi-val">{curr.hasAnyData ? formatINR(curr.netResourceCost) : "Missing"}</p>
                <p className="eq-kpi-label">Total Net Resource Spend</p>
                <div className="eq-kpi-foot">
                  <span>Prev: {prev?.hasAnyData ? formatINR(prev.netResourceCost) : "N/A"}</span>
                  <strong>All 3 Utilities</strong>
                </div>
              </div>

              <div className="eq-card">
                <div className="eq-card-top">
                  <div className="eq-icon-box" style={{ background: "#f0fdf4" }}><ShieldCheck size={17} color="#16a34a" /></div>
                  <span className="eq-pill" style={{ background: verifiedDelta !== null && verifiedDelta >= 0 ? "#f0fdf4" : "#fff7ed", color: verifiedDelta !== null && verifiedDelta >= 0 ? "#15803d" : "#ea580c" }}>
                    {verifiedDelta === null ? "Baseline" : verifiedDelta >= 0 ? "Saved" : "Increased"}
                  </span>
                </div>
                <p className="eq-kpi-val" style={{ color: verifiedDelta !== null && verifiedDelta >= 0 ? "#15803d" : "#ea580c" }}>
                  {verifiedDelta !== null ? `${verifiedDelta >= 0 ? "+" : ""}${formatINR(verifiedDelta)}` : "N/A"}
                </p>
                <p className="eq-kpi-label">Verified MoM Cost Variance</p>
                <div className="eq-kpi-foot">
                  <span>vs {prevMonth ? MONTH_LABELS[prevMonth] : "prior period"}</span>
                </div>
              </div>

              <div className="eq-card-dark">
                <div className="eq-card-top">
                  <div className="eq-icon-box" style={{ background: "rgba(255,255,255,.1)" }}><Sparkles size={17} color="#4ade80" /></div>
                  <span className="eq-pill" style={{ background: "rgba(74,222,128,.16)", color: "#4ade80" }}>{opps.length} Actions</span>
                </div>
                <p className="eq-kpi-val" style={{ color: "#fff" }}>{formatINR(totalEstMonthlySavings)}/mo</p>
                <p className="eq-kpi-label" style={{ color: "rgba(255,255,255,.6)" }}>Est. Potential Monthly Savings</p>
                <div className="eq-kpi-foot" style={{ borderColor: "rgba(255,255,255,.1)", color: "rgba(255,255,255,.7)" }}>
                  <span>{formatINR(totalEstMonthlySavings * 12)}/yr</span>
                  <button
                    onClick={() => setActiveTab("savings")}
                    style={{ background: "none", border: "none", color: "#4ade80", fontWeight: 700, cursor: "pointer", padding: 0 }}
                  >
                    View Plan →
                  </button>
                </div>
              </div>
            </div>

            <div className="eq-kpi-grid-4">
              <div className="eq-card">
                <div className="eq-card-top">
                  <span className="eq-kpi-label">Grid Electricity</span>
                  <MomPill mom={elKwhMom} />
                </div>
                <p className="eq-kpi-val">{curr.el.hasData ? `${formatNum(curr.el.gridKwh)} kWh` : "Missing"}</p>
                <div className="eq-kpi-foot">
                  <span>Solar: {formatNum(curr.el.solarSelfKwh)} kWh</span>
                  <strong style={{ color: "#16a34a" }}>{curr.el.intensity ? `${curr.el.intensity.toFixed(2)} kWh/u` : "N/A"}</strong>
                </div>
              </div>

              <div className="eq-card">
                <div className="eq-card-top">
                  <span className="eq-kpi-label">Total Water Intake</span>
                  <MomPill mom={waKlMom} />
                </div>
                <p className="eq-kpi-val">{curr.wa.hasData ? `${formatNum(curr.wa.totalKl)} KL` : "Missing"}</p>
                <div className="eq-kpi-foot">
                  <span>Recycled: {formatNum(curr.wa.recycledKl)} KL</span>
                  <strong style={{ color: "#16a34a" }}>{curr.wa.intensity ? `${curr.wa.intensity.toFixed(2)} KL/100u` : "N/A"}</strong>
                </div>
              </div>

              <div className="eq-card">
                <div className="eq-card-top">
                  <span className="eq-kpi-label">Total Waste Generated</span>
                  <MomPill mom={wsKgMom} />
                </div>
                <p className="eq-kpi-val">{curr.ws.hasData ? `${formatNum(curr.ws.totalKg)} kg` : "Missing"}</p>
                <div className="eq-kpi-foot">
                  <span>Landfill: {formatNum(curr.ws.nonRecycledKg)} kg</span>
                  <strong style={{ color: "#16a34a" }}>{curr.ws.intensity ? `${curr.ws.intensity.toFixed(3)} kg/u` : "N/A"}</strong>
                </div>
              </div>

              <div className="eq-card">
                <div className="eq-card-top">
                  <span className="eq-kpi-label">Waste Recovery Rate</span>
                  <MomPill mom={wsRecMom} invertGood={false} />
                </div>
                <p className="eq-kpi-val" style={{ color: "#15803d" }}>
                  {curr.ws.recoveryRatePct !== null ? `${curr.ws.recoveryRatePct.toFixed(1)}%` : "Missing"}
                </p>
                <div className="eq-kpi-foot">
                  <span>Recovered: {formatNum(curr.ws.recycledKg)} kg</span>
                  <strong style={{ color: "#15803d" }}>+{formatINR(curr.ws.recoveryRevenue)}</strong>
                </div>
              </div>
            </div>

            <div className="eq-charts-2">
              <div className="eq-chart-card">
                <p className="eq-sec-title">6-Month Resource Expenditure (₹)</p>
                <p className="eq-chart-sub">Stacked Electricity, Water &amp; Net Waste operating costs</p>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                    <Tooltip formatter={(v) => formatINR(Number(v))} contentStyle={{ borderRadius: 12, border: "1px solid #f3f4f6", fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="elBill" stackId="a" name="Electricity" fill="#0f2318" />
                    <Bar dataKey="waBill" stackId="a" name="Water" fill="#16a34a" />
                    <Bar dataKey="wsNet" stackId="a" name="Net Waste" fill="#ea580c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="eq-chart-card">
                <p className="eq-sec-title">Resource Intensity Trend (Normalized to Output)</p>
                <p className="eq-chart-sub">Energy (kWh/unit) &amp; Water (KL/100 units) across 6 months</p>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #f3f4f6", fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line yAxisId="left" type="monotone" dataKey="elIntensity" name="kWh / unit" stroke="#0f2318" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line yAxisId="right" type="monotone" dataKey="waIntensity" name="KL / 100u" stroke="#16a34a" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="eq-tips">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <p className="eq-sec-title" style={{ color: "#15803d", margin: 0 }}>
                  Top Identified Cost &amp; Resource Efficiency Opportunities
                </p>
                <button
                  onClick={() => setActiveTab("savings")}
                  style={{ background: "none", border: "none", color: "#15803d", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                >
                  Full Payback Analysis →
                </button>
              </div>
              <div className="eq-opp-grid">
                {opps.map((o) => (
                  <div key={o.id} className="eq-opp-card">
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                        <span className="eq-pill" style={{ background: "#f3f4f6", color: "#111" }}>{o.category}</span>
                        <span className="eq-pill" style={{ background: "#f0fdf4", color: "#15803d" }}>
                          Est. {formatINR(o.estMonthlySavings)}/mo
                        </span>
                      </div>
                      <h4 style={{ fontSize: 13.5, fontWeight: 800, color: "#111", margin: "0 0 6px" }}>{o.title}</h4>
                      <p style={{ fontSize: 12, color: "#4b5563", margin: 0, lineHeight: 1.5 }}>{o.inefficiency}</p>
                    </div>
                    <div style={{ fontSize: 11, color: "#6b7280", display: "flex", justifyContent: "space-between", paddingTop: 8, borderTop: "1px solid #f3f4f6" }}>
                      <span>Difficulty: <strong style={{ color: "#111" }}>{o.difficulty}</strong></span>
                      <span>{o.confidence}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ══════════════════════════════════════════════════════════════════
         * TAB 2: ELECTRICITY OPTIMISER
         * ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "electricity" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#111" }}>Electricity Cost &amp; Load Optimiser</h2>
                <p style={{ fontSize: 12.5, color: "#6b7280", margin: "2px 0 0" }}>HT/LT meter tracking, effective ₹/kWh unit cost &amp; solar offset</p>
              </div>
              <button className="eq-btn-primary" onClick={() => openModal("electricity")}>
                <Plus size={14} /> Add Electricity Record
              </button>
            </div>

            <div className="eq-kpi-grid-5">
              <div className="eq-card">
                <div className="eq-card-top"><span className="eq-kpi-label">Grid Import</span><MomPill mom={elKwhMom} /></div>
                <p className="eq-kpi-val">{formatNum(curr.el.gridKwh)} kWh</p>
                <div className="eq-kpi-foot"><span>Peak: {curr.el.maxDemand} kVA</span></div>
              </div>
              <div className="eq-card">
                <div className="eq-card-top">
                  <span className="eq-kpi-label">Solar Self-Used</span>
                  <span className="eq-pill" style={{ background: "#f0fdf4", color: "#15803d" }}>
                    {curr.el.totalEnergy > 0 ? `${((curr.el.solarSelfKwh / curr.el.totalEnergy) * 100).toFixed(1)}%` : "0%"}
                  </span>
                </div>
                <p className="eq-kpi-val" style={{ color: "#15803d" }}>{formatNum(curr.el.solarSelfKwh)} kWh</p>
                <div className="eq-kpi-foot"><span>Exported: {formatNum(curr.el.solarExportKwh)} kWh</span></div>
              </div>
              <div className="eq-card">
                <div className="eq-card-top"><span className="eq-kpi-label">Total Bill</span><MomPill mom={elCostMom} /></div>
                <p className="eq-kpi-val">{formatINR(curr.el.billAmount)}</p>
                <div className="eq-kpi-foot"><span>Avg PF: {curr.el.avgPf?.toFixed(2) ?? "N/A"}</span></div>
              </div>
              <div className="eq-card">
                <span className="eq-kpi-label">Effective Rate</span>
                <p className="eq-kpi-val" style={{ color: "#16a34a" }}>{curr.el.unitCost ? `${formatINR(curr.el.unitCost, 2)}/kWh` : "N/A"}</p>
                <div className="eq-kpi-foot"><span>Landed tariff</span></div>
              </div>
              <div className="eq-card">
                <span className="eq-kpi-label">Energy Intensity</span>
                <p className="eq-kpi-val">{curr.el.intensity ? `${curr.el.intensity.toFixed(2)} kWh/u` : "N/A"}</p>
                <div className="eq-kpi-foot"><span>Grid + Solar / Output</span></div>
              </div>
            </div>

            <div className="eq-charts-2">
              <div className="eq-chart-card">
                <p className="eq-sec-title">Grid vs Captive Solar (kWh)</p>
                <ResponsiveContainer width="100%" height={230}>
                  <LineChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="gridKwh" name="Grid kWh" stroke="#0f2318" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="solarKwh" name="Solar Self kWh" stroke="#16a34a" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="eq-chart-card">
                <p className="eq-sec-title">Consumption (kWh) vs Effective Rate (₹/kWh)</p>
                <ResponsiveContainer width="100%" height={230}>
                  <ComposedChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="right" orientation="right" domain={[7, "auto"]} tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar yAxisId="left" dataKey="gridKwh" name="Grid kWh" fill="#16a34a" radius={[6, 6, 0, 0]} maxBarSize={36} />
                    <Line yAxisId="right" type="monotone" dataKey="elRate" name="₹/kWh" stroke="#ea580c" strokeWidth={2.5} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="eq-table-card">
              <div className="eq-table-hdr">
                <p className="eq-sec-title" style={{ margin: 0 }}>Electricity Meter Records ({MONTH_LABELS[selectedMonth]})</p>
                <button className="eq-btn-primary" style={{ padding: "7px 14px", fontSize: 12 }} onClick={() => openModal("electricity")}>
                  + Add Meter
                </button>
              </div>
              <div className="eq-table-wrap">
                <table className="eq-table">
                  <thead>
                    <tr>
                      <th>Facility</th>
                      <th>Meter No.</th>
                      <th className="eq-num">Grid (kWh)</th>
                      <th className="eq-num">Solar (kWh)</th>
                      <th className="eq-num">Bill (₹)</th>
                      <th className="eq-num">₹/kWh</th>
                      <th className="eq-num">Peak / PF</th>
                      <th className="eq-num">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {curr.el.records.length ? (
                      curr.el.records.map((r) => (
                        <tr key={r.id}>
                          <td style={{ fontWeight: 700 }}>{r.facility}</td>
                          <td style={{ fontFamily: "monospace", color: "#4b5563" }}>{r.meterNo}</td>
                          <td className="eq-num">{formatNum(r.gridKwh)}</td>
                          <td className="eq-num" style={{ color: "#15803d", fontWeight: 600 }}>{formatNum(r.solarSelfKwh)}</td>
                          <td className="eq-num" style={{ fontWeight: 700 }}>{formatINR(r.billAmount)}</td>
                          <td className="eq-num" style={{ color: "#16a34a", fontWeight: 700 }}>{r.gridKwh > 0 ? formatINR(r.billAmount / r.gridKwh, 2) : "N/A"}</td>
                          <td className="eq-num" style={{ color: "#6b7280" }}>{r.peakDemandKva} kVA / {r.powerFactor}</td>
                          <td className="eq-num">
                            <button className="eq-icon-btn" onClick={() => openModal("electricity", r.id)} title="Edit"><Pencil size={14} /></button>
                            <button className="eq-icon-btn danger" onClick={() => requestDelete("electricity", r.id)} title="Delete"><Trash2 size={14} /></button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={8} style={{ textAlign: "center", padding: 28, color: "#9ca3af" }}>No electricity records for this filter.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ══════════════════════════════════════════════════════════════════
         * TAB 3: WATER OPTIMISER
         * ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "water" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#111" }}>Water Consumption &amp; Cost Optimiser</h2>
                <p style={{ fontSize: 12.5, color: "#6b7280", margin: "2px 0 0" }}>Municipal, private tanker &amp; recycled STP water mix and ₹/KL unit cost</p>
              </div>
              <button className="eq-btn-primary" onClick={() => openModal("water")}>
                <Plus size={14} /> Add Water Record
              </button>
            </div>

            <div className="eq-kpi-grid-5">
              <div className="eq-card">
                <div className="eq-card-top"><span className="eq-kpi-label">Total Intake</span><MomPill mom={waKlMom} /></div>
                <p className="eq-kpi-val">{formatNum(curr.wa.totalKl)} KL</p>
                <div className="eq-kpi-foot"><span>Municipal: {formatNum(curr.wa.municipalKl)} KL</span></div>
              </div>
              <div className="eq-card">
                <div className="eq-card-top"><span className="eq-kpi-label">Water Expense</span><MomPill mom={waCostMom} /></div>
                <p className="eq-kpi-val">{formatINR(curr.wa.billAmount)}</p>
                <div className="eq-kpi-foot"><span>Includes tankers</span></div>
              </div>
              <div className="eq-card">
                <span className="eq-kpi-label">Effective Cost / KL</span>
                <p className="eq-kpi-val" style={{ color: "#16a34a" }}>{curr.wa.unitCost ? `${formatINR(curr.wa.unitCost, 2)}/KL` : "N/A"}</p>
                <div className="eq-kpi-foot"><span>Blended rate</span></div>
              </div>
              <div className="eq-card">
                <div className="eq-card-top">
                  <span className="eq-kpi-label">Tanker Share</span>
                  <span className="eq-pill" style={{ background: (curr.wa.tankerSharePct || 0) > 18 ? "#fff7ed" : "#f3f4f6", color: (curr.wa.tankerSharePct || 0) > 18 ? "#ea580c" : "#6b7280" }}>
                    {curr.wa.tankerSharePct ? `${curr.wa.tankerSharePct.toFixed(1)}%` : "N/A"}
                  </span>
                </div>
                <p className="eq-kpi-val" style={{ color: "#ea580c" }}>{formatNum(curr.wa.tankerKl)} KL</p>
                <div className="eq-kpi-foot"><span>STP Recycled: {formatNum(curr.wa.recycledKl)} KL</span></div>
              </div>
              <div className="eq-card">
                <span className="eq-kpi-label">Water Intensity</span>
                <p className="eq-kpi-val">{curr.wa.intensity ? `${curr.wa.intensity.toFixed(2)} KL` : "N/A"}</p>
                <div className="eq-kpi-foot"><span>Per 100 units produced</span></div>
              </div>
            </div>

            <div className="eq-charts-2">
              <div className="eq-chart-card">
                <p className="eq-sec-title">Water Volume (KL) vs Blended Cost (₹/KL)</p>
                <ResponsiveContainer width="100%" height={230}>
                  <ComposedChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar yAxisId="left" dataKey="waTotal" name="Total KL" fill="#0d9488" radius={[6, 6, 0, 0]} maxBarSize={36} />
                    <Line yAxisId="right" type="monotone" dataKey="waRate" name="₹/KL" stroke="#ea580c" strokeWidth={2.5} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="eq-chart-card">
                <p className="eq-sec-title">Water Source Mix ({MONTH_LABELS[selectedMonth]})</p>
                <ResponsiveContainer width="100%" height={230}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: "Municipal (KL)", value: curr.wa.municipalKl },
                        { name: "Private Tanker (KL)", value: curr.wa.tankerKl },
                        { name: "Recycled STP (KL)", value: curr.wa.recycledKl },
                      ]}
                      dataKey="value"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      <Cell fill="#0f2318" />
                      <Cell fill="#ea580c" />
                      <Cell fill="#16a34a" />
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="eq-table-card">
              <div className="eq-table-hdr">
                <p className="eq-sec-title" style={{ margin: 0 }}>Water Consumption Records ({MONTH_LABELS[selectedMonth]})</p>
                <button className="eq-btn-primary" style={{ padding: "7px 14px", fontSize: 12 }} onClick={() => openModal("water")}>
                  + Add Water Entry
                </button>
              </div>
              <div className="eq-table-wrap">
                <table className="eq-table">
                  <thead>
                    <tr>
                      <th>Facility</th>
                      <th className="eq-num">Municipal (KL)</th>
                      <th className="eq-num">Tanker (KL)</th>
                      <th className="eq-num">Recycled (KL)</th>
                      <th className="eq-num">Total (KL)</th>
                      <th className="eq-num">Bill (₹)</th>
                      <th className="eq-num">₹/KL</th>
                      <th className="eq-num">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {curr.wa.records.length ? (
                      curr.wa.records.map((r) => {
                        const tot = r.municipalKl + r.tankerKl + r.recycledKl;
                        return (
                          <tr key={r.id}>
                            <td style={{ fontWeight: 700 }}>{r.facility}</td>
                            <td className="eq-num">{formatNum(r.municipalKl)}</td>
                            <td className="eq-num" style={{ color: "#ea580c", fontWeight: 600 }}>{formatNum(r.tankerKl)}</td>
                            <td className="eq-num" style={{ color: "#15803d", fontWeight: 600 }}>{formatNum(r.recycledKl)}</td>
                            <td className="eq-num" style={{ fontWeight: 700 }}>{formatNum(tot)}</td>
                            <td className="eq-num" style={{ fontWeight: 700 }}>{formatINR(r.billAmount)}</td>
                            <td className="eq-num" style={{ color: "#16a34a", fontWeight: 700 }}>{tot > 0 ? formatINR(r.billAmount / tot, 2) : "N/A"}</td>
                            <td className="eq-num">
                              <button className="eq-icon-btn" onClick={() => openModal("water", r.id)} title="Edit"><Pencil size={14} /></button>
                              <button className="eq-icon-btn danger" onClick={() => requestDelete("water", r.id)} title="Delete"><Trash2 size={14} /></button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr><td colSpan={8} style={{ textAlign: "center", padding: 28, color: "#9ca3af" }}>No water records for this filter.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ══════════════════════════════════════════════════════════════════
         * TAB 4: WASTE MANAGEMENT
         * ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "waste" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#111" }}>Waste Management &amp; Circular Recovery</h2>
                <p style={{ fontSize: 12.5, color: "#6b7280", margin: "2px 0 0" }}>Track waste streams, disposal fees, scrap recovery revenue &amp; net waste cost</p>
              </div>
              <button className="eq-btn-primary" onClick={() => openModal("waste")}>
                <Plus size={14} /> Add Waste Record
              </button>
            </div>

            <div className="eq-kpi-grid-5">
              <div className="eq-card">
                <div className="eq-card-top"><span className="eq-kpi-label">Total Generated</span><MomPill mom={wsKgMom} /></div>
                <p className="eq-kpi-val">{formatNum(curr.ws.totalKg)} kg</p>
                <div className="eq-kpi-foot"><span>{(curr.ws.totalKg / 1000).toFixed(2)} MT</span></div>
              </div>
              <div className="eq-card">
                <div className="eq-card-top"><span className="eq-kpi-label">Recovery Rate</span><MomPill mom={wsRecMom} invertGood={false} /></div>
                <p className="eq-kpi-val" style={{ color: "#15803d" }}>{curr.ws.recoveryRatePct ? `${curr.ws.recoveryRatePct.toFixed(1)}%` : "N/A"}</p>
                <div className="eq-kpi-foot"><span>Recycled: {formatNum(curr.ws.recycledKg)} kg</span></div>
              </div>
              <div className="eq-card">
                <span className="eq-kpi-label">Disposal Expense</span>
                <p className="eq-kpi-val" style={{ color: "#ea580c" }}>{formatINR(curr.ws.disposalCost)}</p>
                <div className="eq-kpi-foot"><span>Collection &amp; TSDF</span></div>
              </div>
              <div className="eq-card">
                <span className="eq-kpi-label">Scrap Revenue</span>
                <p className="eq-kpi-val" style={{ color: "#15803d" }}>+{formatINR(curr.ws.recoveryRevenue)}</p>
                <div className="eq-kpi-foot"><span>Resale recovery</span></div>
              </div>
              <div className="eq-card">
                <span className="eq-kpi-label">Net Waste Cost</span>
                <p className="eq-kpi-val" style={{ color: curr.ws.netCost <= 0 ? "#15803d" : "#111" }}>{formatINR(curr.ws.netCost)}</p>
                <div className="eq-kpi-foot"><span>{curr.ws.netCost < 0 ? "Net scrap credit" : "Disposal − Revenue"}</span></div>
              </div>
            </div>

            <div className="eq-charts-2">
              <div className="eq-chart-card">
                <p className="eq-sec-title">Recycled vs Non-Recycled Waste (kg)</p>
                <ResponsiveContainer width="100%" height={230}>
                  <BarChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="wsRecycled" stackId="w" name="Recycled (kg)" fill="#16a34a" />
                    <Bar dataKey="wsNonRecycled" stackId="w" name="Landfill/Disp (kg)" fill="#ea580c" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="eq-chart-card">
                <p className="eq-sec-title">Waste Streams ({MONTH_LABELS[selectedMonth]})</p>
                <ResponsiveContainer width="100%" height={230}>
                  <PieChart>
                    <Pie data={wasteCategoryPie} dataKey="value" nameKey="name" innerRadius={56} outerRadius={86} paddingAngle={3}>
                      {wasteCategoryPie.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="eq-table-card">
              <div className="eq-table-hdr">
                <p className="eq-sec-title" style={{ margin: 0 }}>Waste &amp; Recycling Logs ({MONTH_LABELS[selectedMonth]})</p>
                <button className="eq-btn-primary" style={{ padding: "7px 14px", fontSize: 12 }} onClick={() => openModal("waste")}>
                  + Add Waste Entry
                </button>
              </div>
              <div className="eq-table-wrap">
                <table className="eq-table">
                  <thead>
                    <tr>
                      <th>Facility</th>
                      <th>Category</th>
                      <th className="eq-num">Total (kg)</th>
                      <th className="eq-num">Recycled (kg)</th>
                      <th className="eq-num">Disposal (₹)</th>
                      <th className="eq-num">Revenue (₹)</th>
                      <th>Vendor</th>
                      <th className="eq-num">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {curr.ws.records.length ? (
                      curr.ws.records.map((r) => (
                        <tr key={r.id}>
                          <td style={{ fontWeight: 700 }}>{r.facility}</td>
                          <td><span className="eq-pill" style={{ background: "#f3f4f6", color: "#374151" }}>{r.category}</span></td>
                          <td className="eq-num">{formatNum(r.totalKg)}</td>
                          <td className="eq-num" style={{ color: "#15803d", fontWeight: 600 }}>{formatNum(r.recycledKg)}</td>
                          <td className="eq-num" style={{ color: "#ea580c" }}>{formatINR(r.disposalCost)}</td>
                          <td className="eq-num" style={{ color: "#15803d", fontWeight: 700 }}>+{formatINR(r.recoveryRevenue)}</td>
                          <td style={{ color: "#6b7280" }}>{r.vendor}</td>
                          <td className="eq-num">
                            <button className="eq-icon-btn" onClick={() => openModal("waste", r.id)} title="Edit"><Pencil size={14} /></button>
                            <button className="eq-icon-btn danger" onClick={() => requestDelete("waste", r.id)} title="Delete"><Trash2 size={14} /></button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={8} style={{ textAlign: "center", padding: 28, color: "#9ca3af" }}>No waste records for this filter.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ══════════════════════════════════════════════════════════════════
         * TAB 5: SAVINGS & PROFITABILITY
         * ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "savings" && (() => {
          const ytdNetSpend = MONTHS.reduce((s, m) => s + getCombinedMetrics(appData, selectedFacility, m).netResourceCost, 0);
          const annualised = totalEstMonthlySavings * 12;
          const compRows = [
            { name: "Electricity", prevVal: prev?.el.hasData ? prev.el.billAmount : null, currVal: curr.el.hasData ? curr.el.billAmount : null },
            { name: "Water", prevVal: prev?.wa.hasData ? prev.wa.billAmount : null, currVal: curr.wa.hasData ? curr.wa.billAmount : null },
            { name: "Waste (Net of Scrap)", prevVal: prev?.ws.hasData ? prev.ws.netCost : null, currVal: curr.ws.hasData ? curr.ws.netCost : null },
          ];
          return (
            <>
              <div className="eq-kpi-grid">
                <div className="eq-card">
                  <span className="eq-kpi-label">Current Net Spend</span>
                  <p className="eq-kpi-val">{formatINR(curr.netResourceCost)}</p>
                  <div className="eq-kpi-foot"><span>{MONTH_LABELS[selectedMonth]}</span></div>
                </div>
                <div className="eq-card">
                  <span className="eq-kpi-label">6-Month Cumulative Spend</span>
                  <p className="eq-kpi-val">{formatINR(ytdNetSpend)}</p>
                  <div className="eq-kpi-foot"><span>Jun – Nov 2026</span></div>
                </div>
                <div className="eq-card">
                  <span className="eq-kpi-label">Est. Monthly Savings</span>
                  <p className="eq-kpi-val" style={{ color: "#16a34a" }}>{formatINR(totalEstMonthlySavings)}/mo</p>
                  <div className="eq-kpi-foot"><span>{opps.length} modeled actions</span></div>
                </div>
                <div className="eq-card-dark">
                  <span className="eq-kpi-label" style={{ color: "#4ade80" }}>Annualised EBITDA Lift</span>
                  <p className="eq-kpi-val" style={{ color: "#fff" }}>+{formatINR(annualised)}/yr</p>
                  <div className="eq-kpi-foot" style={{ borderColor: "rgba(255,255,255,.1)", color: "rgba(255,255,255,.65)" }}>
                    <span>Indicative 12-mo run rate</span>
                  </div>
                </div>
              </div>

              <div className="eq-table-card">
                <div className="eq-table-hdr">
                  <p className="eq-sec-title" style={{ margin: 0 }}>
                    MoM Financial Resource Comparison ({prevMonth ? MONTH_LABELS[prevMonth] : "Prior"} vs {MONTH_LABELS[selectedMonth]})
                  </p>
                </div>
                <div className="eq-table-wrap">
                  <table className="eq-table">
                    <thead>
                      <tr>
                        <th>Resource</th>
                        <th className="eq-num">Previous Month (₹)</th>
                        <th className="eq-num">Current Month (₹)</th>
                        <th className="eq-num">Difference (₹)</th>
                        <th className="eq-num">% Change</th>
                      </tr>
                    </thead>
                    <tbody>
                      {compRows.map((r) => {
                        const diff = r.prevVal !== null && r.currVal !== null ? r.currVal - r.prevVal : null;
                        const mom = calcMoM(r.currVal, r.prevVal);
                        return (
                          <tr key={r.name}>
                            <td style={{ fontWeight: 700 }}>{r.name}</td>
                            <td className="eq-num">{r.prevVal !== null ? formatINR(r.prevVal) : "N/A"}</td>
                            <td className="eq-num" style={{ fontWeight: 700 }}>{r.currVal !== null ? formatINR(r.currVal) : "Missing"}</td>
                            <td className="eq-num" style={{ fontWeight: 700, color: diff === null ? "#9ca3af" : diff < 0 ? "#15803d" : "#ea580c" }}>
                              {diff !== null ? `${diff > 0 ? "+" : ""}${formatINR(diff)}` : "N/A"}
                            </td>
                            <td className="eq-num"><MomPill mom={mom} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="eq-tips">
                <p className="eq-sec-title" style={{ color: "#15803d" }}>Prioritised Corrective Actions &amp; Payback</p>
                <div className="eq-opp-grid">
                  {opps.map((o) => (
                    <div key={o.id} className="eq-opp-card">
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                          <span className="eq-pill" style={{ background: "#f0fdf4", color: "#15803d" }}>{o.category}</span>
                          <span className="eq-pill" style={{ background: o.difficulty === "Low" ? "#f0fdf4" : "#fff7ed", color: o.difficulty === "Low" ? "#15803d" : "#ea580c" }}>
                            {o.difficulty} Effort
                          </span>
                        </div>
                        <h4 style={{ fontSize: 13.5, fontWeight: 800, margin: "0 0 6px" }}>{o.title}</h4>
                        <p style={{ fontSize: 12, color: "#4b5563", margin: "0 0 8px", lineHeight: 1.5 }}>{o.action}</p>
                        <p style={{ fontSize: 11.5, color: "#166534", background: "#f0fdf4", padding: "8px 10px", borderRadius: 10, margin: 0 }}>
                          {o.sustainabilityBenefit}
                        </p>
                      </div>
                      <div style={{ fontSize: 12, borderTop: "1px solid #f3f4f6", paddingTop: 10, display: "flex", flexDirection: "column", gap: 4 }}>
                        <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "#6b7280" }}>Est. Savings:</span><strong style={{ color: "#15803d" }}>{formatINR(o.estMonthlySavings)}/mo</strong></div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: "#6b7280" }}>Payback:</span><strong>{o.payback}</strong></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          );
        })()}

        {/* ══════════════════════════════════════════════════════════════════
         * TAB 6: REPORTS & DATA MANAGEMENT
         * ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "reports" && (
          <>
            <div className="eq-toolbar">
              <div className="eq-filters" style={{ flex: 1 }}>
                <select className="eq-select" value={reportType} onChange={(e) => setReportType(e.target.value)}>
                  <option value="ALL">All Resources</option>
                  <option value="electricity">Electricity</option>
                  <option value="water">Water</option>
                  <option value="waste">Waste</option>
                </select>
                <select className="eq-select" value={reportRange} onChange={(e) => setReportRange(e.target.value)}>
                  <option value="6M">Full 6 Months</option>
                  <option value="3M">Last 3 Months</option>
                  <option value="1M">Selected Month Only</option>
                </select>
                <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
                  <Search size={14} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9ca3af" }} />
                  <input
                    className="eq-input"
                    style={{ paddingLeft: 34, borderRadius: 50, height: 36 }}
                    placeholder="Search meter, vendor, facility..."
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
                  />
                </div>
              </div>
              <button className="eq-btn-primary" onClick={handleExportCSV}>
                <Download size={14} /> Export CSV ({unifiedRecords.length})
              </button>
            </div>

            <div className="eq-table-card">
              <div className="eq-table-hdr">
                <p className="eq-sec-title" style={{ margin: 0 }}>Historical Audit Log ({unifiedRecords.length} records)</p>
              </div>
              <div className="eq-table-wrap">
                <table className="eq-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Resource</th>
                      <th>Facility</th>
                      <th>Details</th>
                      <th className="eq-num">Net Cost (₹)</th>
                      <th>Document</th>
                      <th className="eq-num">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unifiedRecords.map((r) => (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 600 }}>{MONTH_LABELS[r.month]}</td>
                        <td>
                          <span
                            className="eq-pill"
                            style={
                              r.type === "electricity"
                                ? { background: "#fefce8", color: "#a16207" }
                                : r.type === "water"
                                  ? { background: "#eff6ff", color: "#1d4ed8" }
                                  : { background: "#f0fdf4", color: "#15803d" }
                            }
                          >
                            {r.typeLabel}
                          </span>
                        </td>
                        <td style={{ fontWeight: 600 }}>{r.facility}</td>
                        <td style={{ color: "#4b5563" }}>{r.summary}</td>
                        <td className="eq-num" style={{ fontWeight: 700, color: r.netCost < 0 ? "#15803d" : "#111" }}>
                          {formatINR(r.netCost)}
                        </td>
                        <td style={{ fontFamily: "monospace", fontSize: 11.5, color: "#6b7280" }}>{r.docName}</td>
                        <td className="eq-num">
                          <button className="eq-icon-btn" onClick={() => openModal(r.type, r.id)}><Pencil size={14} /></button>
                          <button className="eq-icon-btn danger" onClick={() => requestDelete(r.type, r.id)}><Trash2 size={14} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="eq-card">
              <p className="eq-sec-title">Supporting Utility Bill &amp; Manifest Vault</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 12, marginTop: 6 }}>
                <div style={{ border: "1.5px dashed #d1d5db", borderRadius: 14, padding: 14, background: "#f9fafb", display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700 }}>
                    <UploadCloud size={16} color="#16a34a" /> Attach Local Bill (PDF/JPG/PNG)
                  </div>
                  <select className="eq-input" value={docUtility} onChange={(e) => setDocUtility(e.target.value)}>
                    <option value="Electricity">Electricity Bill</option>
                    <option value="Water">Water / Tanker Bill</option>
                    <option value="Waste">Waste / Scrap Manifest</option>
                  </select>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleStandaloneUpload} style={{ fontSize: 12 }} />
                </div>

                {appData.uploadedDocs.map((doc) => (
                  <div key={doc.id} style={{ border: "1px solid #e5e7eb", borderRadius: 14, padding: 14, display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <div className="eq-icon-box" style={{ background: "#f0fdf4" }}><FileCheck2 size={16} color="#16a34a" /></div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{doc.name}</div>
                      <div style={{ fontSize: 11.5, color: "#6b7280", marginTop: 2 }}>{doc.utility} • {doc.facility}</div>
                      <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>{MONTH_LABELS[doc.month] || doc.month} • {doc.size}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ══════════════════════════════════════════════════════════════════
         * TAB 7: SETTINGS
         * ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "settings" && (
          <form onSubmit={handleSaveSettings} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="eq-card">
              <p className="eq-sec-title">Organization &amp; Alert Settings</p>
              <div className="eq-form-grid" style={{ marginTop: 6 }}>
                <div>
                  <label className="eq-label">Organization / Vendor Name</label>
                  <input className="eq-input" value={setCompanyName} onChange={(e) => setSetCompanyName(e.target.value)} required />
                </div>
                <div>
                  <label className="eq-label">MoM Cost Spike Alert Threshold (%)</label>
                  <input
                    className="eq-input"
                    type="number"
                    min={1}
                    max={50}
                    step={0.5}
                    value={setThreshold}
                    onChange={(e) => setSetThreshold(Number(e.target.value))}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="eq-table-card">
              <div className="eq-table-hdr">
                <div>
                  <p className="eq-sec-title" style={{ margin: 0 }}>Monthly Production Output (Units Produced)</p>
                  <p style={{ fontSize: 12, color: "#6b7280", margin: "2px 0 0" }}>Updates kWh/unit, KL/100u, and kg/unit intensity across all dashboards</p>
                </div>
                <button type="submit" className="eq-btn-primary" disabled={saving}>
                  {saving ? "Saving..." : "Save Settings & Recalculate"}
                </button>
              </div>
              <div className="eq-table-wrap">
                <table className="eq-table">
                  <thead>
                    <tr>
                      <th>Facility</th>
                      {MONTHS.map((m) => (
                        <th key={m} className="eq-num">{MONTH_LABELS[m]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {FACILITIES.map((fac) => (
                      <tr key={fac}>
                        <td style={{ fontWeight: 700 }}>{fac}</td>
                        {MONTHS.map((m) => (
                          <td key={m} className="eq-num">
                            <input
                              type="number"
                              min={100}
                              className="eq-input"
                              style={{ width: 92, textAlign: "right", height: 32 }}
                              value={setProduction[fac]?.[m] ?? 10000}
                              onChange={(e) =>
                                setSetProduction((prevProd) => ({
                                  ...prevProd,
                                  [fac]: { ...prevProd[fac], [m]: Math.max(1, Number(e.target.value) || 1) },
                                }))
                              }
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* ── ADD / EDIT RECORD MODAL ── */}
      {modalOpen && (
        <div className="eq-backdrop" onClick={() => setModalOpen(false)}>
          <div className="eq-modal" onClick={(e) => e.stopPropagation()}>
            <div className="eq-modal-hdr">
              <div>
                <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800 }}>
                  {editingId ? "Edit" : "Add"} {modalType.charAt(0).toUpperCase() + modalType.slice(1)} Record
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: 11.5, color: "rgba(255,255,255,.55)" }}>
                  Enter verified utility bill or operational log values
                </p>
              </div>
              <button onClick={() => setModalOpen(false)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer" }}>
                <X size={18} />
              </button>
            </div>

            <form className="eq-form" onSubmit={handleSaveRecord}>
              <div className="eq-form-grid">
                <div>
                  <label className="eq-label">Resource Type</label>
                  <select
                    className="eq-input"
                    value={modalType}
                    disabled={Boolean(editingId)}
                    onChange={(e) => setModalType(e.target.value as ResourceType)}
                  >
                    <option value="electricity">Electricity</option>
                    <option value="water">Water</option>
                    <option value="waste">Waste</option>
                  </select>
                </div>
                <div>
                  <label className="eq-label">Reporting Month</label>
                  <select className="eq-input" value={fMonth} onChange={(e) => setFMonth(e.target.value)}>
                    {[...MONTHS].reverse().map((m) => (
                      <option key={m} value={m}>{MONTH_LABELS[m]}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="eq-label">Facility</label>
                <select className="eq-input" value={fFacility} onChange={(e) => setFFacility(e.target.value)}>
                  {FACILITIES.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>

              {modalType === "electricity" && (
                <div className="eq-form-grid">
                  <div>
                    <label className="eq-label">Meter Number *</label>
                    <input className="eq-input" value={fMeterNo} onChange={(e) => setFMeterNo(e.target.value)} required />
                  </div>
                  <div>
                    <label className="eq-label">Bill Amount (₹) *</label>
                    <input className="eq-input" type="number" min={0} value={fBillAmount} onChange={(e) => setFBillAmount(Number(e.target.value))} required />
                  </div>
                  <div>
                    <label className="eq-label">Grid Consumption (kWh) *</label>
                    <input className="eq-input" type="number" min={1} value={fGridKwh} onChange={(e) => setFGridKwh(Number(e.target.value))} required />
                  </div>
                  <div>
                    <label className="eq-label">Solar Self-Consumed (kWh)</label>
                    <input className="eq-input" type="number" min={0} value={fSolarSelf} onChange={(e) => setFSolarSelf(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="eq-label">Solar Exported (kWh)</label>
                    <input className="eq-input" type="number" min={0} value={fSolarExport} onChange={(e) => setFSolarExport(Number(e.target.value))} />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <div>
                      <label className="eq-label">Peak (kVA)</label>
                      <input className="eq-input" type="number" min={0} value={fPeakKva} onChange={(e) => setFPeakKva(Number(e.target.value))} />
                    </div>
                    <div>
                      <label className="eq-label">Power Factor</label>
                      <input className="eq-input" type="number" min={0.5} max={1} step={0.01} value={fPowerFactor} onChange={(e) => setFPowerFactor(Number(e.target.value))} />
                    </div>
                  </div>
                </div>
              )}

              {modalType === "water" && (
                <div className="eq-form-grid">
                  <div>
                    <label className="eq-label">Municipal Intake (KL) *</label>
                    <input className="eq-input" type="number" min={0} value={fMunicipalKl} onChange={(e) => setFMunicipalKl(Number(e.target.value))} required />
                  </div>
                  <div>
                    <label className="eq-label">Private Tanker (KL) *</label>
                    <input className="eq-input" type="number" min={0} value={fTankerKl} onChange={(e) => setFTankerKl(Number(e.target.value))} required />
                  </div>
                  <div>
                    <label className="eq-label">Recycled STP (KL) *</label>
                    <input className="eq-input" type="number" min={0} value={fRecycledKl} onChange={(e) => setFRecycledKl(Number(e.target.value))} required />
                  </div>
                  <div>
                    <label className="eq-label">Total Water Bill (₹) *</label>
                    <input className="eq-input" type="number" min={0} value={fWaterBill} onChange={(e) => setFWaterBill(Number(e.target.value))} required />
                  </div>
                </div>
              )}

              {modalType === "waste" && (
                <div className="eq-form-grid">
                  <div>
                    <label className="eq-label">Waste Category *</label>
                    <select className="eq-input" value={fWasteCategory} onChange={(e) => setFWasteCategory(e.target.value)}>
                      {WASTE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="eq-label">Recycler / Vendor *</label>
                    <input className="eq-input" value={fVendor} onChange={(e) => setFVendor(e.target.value)} required />
                  </div>
                  <div>
                    <label className="eq-label">Total Generated (kg) *</label>
                    <input className="eq-input" type="number" min={1} value={fTotalKg} onChange={(e) => setFTotalKg(Number(e.target.value))} required />
                  </div>
                  <div>
                    <label className="eq-label">Recycled (kg) *</label>
                    <input className="eq-input" type="number" min={0} value={fRecycledKg} onChange={(e) => setFRecycledKg(Number(e.target.value))} required />
                  </div>
                  <div>
                    <label className="eq-label">Disposal Expense (₹) *</label>
                    <input className="eq-input" type="number" min={0} value={fDisposalCost} onChange={(e) => setFDisposalCost(Number(e.target.value))} required />
                  </div>
                  <div>
                    <label className="eq-label">Recovery Revenue (₹) *</label>
                    <input className="eq-input" type="number" min={0} value={fRecoveryRevenue} onChange={(e) => setFRecoveryRevenue(Number(e.target.value))} required />
                  </div>
                </div>
              )}

              <div className="eq-preview">
                <span style={{ color: "#166534", fontWeight: 600 }}>Live Unit Metric:</span>
                <strong style={{ color: "#15803d" }}>{livePreviewText}</strong>
              </div>

              <div>
                <label className="eq-label">Supporting Bill / Manifest (Optional)</label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFDocFile(e.target.files?.[0] || null)} style={{ fontSize: 12 }} />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 8, borderTop: "1px solid #f3f4f6" }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  style={{ padding: "9px 18px", borderRadius: 50, border: "1px solid #e5e7eb", background: "#fff", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button type="submit" className="eq-btn-primary" disabled={saving}>
                  {saving ? "Saving..." : "Save Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── CONFIRMATION MODAL ── */}
      {confirmState && (
        <div className="eq-backdrop" onClick={() => setConfirmState(null)}>
          <div className="eq-modal" style={{ maxWidth: 420, padding: 22 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <div className="eq-icon-box" style={{ background: "#fff7ed" }}><AlertTriangle size={18} color="#ea580c" /></div>
              <div>
                <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800 }}>{confirmState.title}</h3>
                <p style={{ margin: "6px 0 0", fontSize: 13, color: "#4b5563", lineHeight: 1.5 }}>{confirmState.message}</p>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 20 }}>
              <button
                onClick={() => setConfirmState(null)}
                style={{ padding: "8px 16px", borderRadius: 50, border: "1px solid #e5e7eb", background: "#fff", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={() => void confirmState.onConfirm()}
                style={{ padding: "8px 18px", borderRadius: 50, border: "none", background: "#ea580c", color: "#fff", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── TOAST ── */}
      {toast && (
        <div className="eq-toast">
          <CheckCircle2 size={15} color="#4ade80" />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}