import type {
  HardwareAsset,
  HardwareCheck,
  HardwareCheckItem
} from "@/types/hardware";

export interface HardwareRepairTicket {
  id: string;
  hardware_asset_id: string | null;
  complaint: string;
  status: string;
  fix_note: string | null;
  repair_shop: string | null;
  repair_started_at: string | null;
  repaired_at: string | null;
  parts_used: unknown;
  repair_cost: string | null;
  repair_currency: string | null;
  repaired_by_name: string | null;
  repaired_by_email: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
}

export interface HardwareSiteTest extends HardwareCheck {
  ticket_id: string | null;
  location: string | null;
  scheduled_start: string | null;
  scheduled_end: string | null;
}

export interface HardwareRepairDetails extends HardwareRepairTicket {
  hardware_checks: HardwareSiteTest[];
}

export interface RecordHardwareRepairInput {
  fix_note: string;
  repair_shop: string;
  repaired_at: string;
  parts_used: string[];
  repair_cost?: number;
  repair_currency?: string;
}

export interface ScheduleHardwareTestInput {
  location: string;
  scheduled_start: string;
  scheduled_end: string;
}

export interface CompleteHardwareTestInput {
  result: "pass" | "fail";
  checklist: HardwareCheckItem[];
  notes: string;
}

export interface HardwareRepairResponse {
  asset: HardwareAsset;
  ticket: HardwareRepairTicket;
}

export interface CompleteHardwareTestResponse
  extends HardwareRepairResponse {
  check: HardwareSiteTest;
}