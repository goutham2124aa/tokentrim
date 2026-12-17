import crypto from "node:crypto";
import { PortfolioCostResult, WorkloadLineInput } from "./costEngine";

export interface SavedReportRecord {
  id: string;
  createdAt: string;
  lines: WorkloadLineInput[];
  portfolio: PortfolioCostResult;
  lead?: {
    email?: string;
    company?: string;
    role?: string;
    spendBand?: string;
  };
}

const memoryStore = new Map<string, SavedReportRecord>();

export function saveReport(
  lines: WorkloadLineInput[],
  portfolio: PortfolioCostResult,
  lead?: SavedReportRecord["lead"]
): SavedReportRecord {
  const id = crypto.randomBytes(6).toString("hex");
  const record: SavedReportRecord = {
    id,
    createdAt: new Date().toISOString(),
    lines,
    portfolio,
    lead: lead?.email
      ? {
          email: lead.email.trim(),
          company: lead.company?.trim() || undefined,
          role: lead.role?.trim() || undefined,
          spendBand: lead.spendBand?.trim() || undefined,
        }
      : undefined,
  };
  memoryStore.set(id, record);
  return record;
}

export function getPublicReport(
  id: string
): (Omit<SavedReportRecord, "lead"> & { hasSavedLead: boolean }) | null {
  const record = memoryStore.get(id);
  if (!record) return null;
  const { lead, ...publicPart } = record;
  return {
    ...publicPart,
    hasSavedLead: Boolean(lead?.email),
  };
}
