import { repairStatusLabel, type RepairStatus } from "@shared/repair";
import { Badge } from "@web/components/ui/misc";

const TONE: Record<RepairStatus, "neutral" | "success" | "warning" | "danger" | "accent"> = {
  requested: "neutral",
  received: "accent",
  diagnosing: "accent",
  quoted: "warning",
  approved: "accent",
  rejected: "danger",
  repairing: "accent",
  ready: "success",
  delivered: "success",
};

export function RepairStatusBadge({ status, ...props }: { status: RepairStatus; "data-testid"?: string }) {
  return <Badge tone={TONE[status]} {...props}>{repairStatusLabel[status]}</Badge>;
}
