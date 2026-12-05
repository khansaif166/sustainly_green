/**
 * Display labels for RFQ fields stored as codes. Shared by the admin RFQ
 * views; the values match what the buyer RFQ form saves.
 */

export const RFQ_TIMELINE_LABELS: Record<string, string> = {
  URGENT_0_7_DAYS: "Urgent — within 7 days",
  WITHIN_1_MONTH: "Within 1 month",
  "1_3_MONTHS": "1–3 months",
  "3_MONTHS_PLUS": "3 months or more",
};

export const RFQ_TYPE_LABELS: Record<string, string> = {
  PRODUCT: "Product",
  SERVICE: "Service",
};

/**
 * Admin-facing status. The database enum has no REJECTED/OPEN, so a rejected
 * RFQ is stored as CANCELLED and shown as "REJECTED"; a reset one goes back to
 * RFQ_REQUESTED.
 */
export function adminRfqStatus(dbStatus: string) {
  return dbStatus === "CANCELLED" ? "REJECTED" : dbStatus;
}

export const RFQ_STATUS_LABELS: Record<string, string> = {
  RFQ_REQUESTED: "New",
  VENDOR_RESPONDED: "Vendor responded",
  QUOTED: "Quoted",
  ACCEPTED: "Accepted",
  CONTACT_SHARED: "Contact shared",
  CLOSED: "Closed",
  REJECTED: "Rejected",
};

export function rfqLabel(map: Record<string, string>, value: string | null | undefined) {
  if (!value) return "";
  return map[value] || value;
}
