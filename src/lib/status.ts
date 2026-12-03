// Display labels only. The rules that decide a status live in the database
// view public.generator_status (supabase/migrations), never here.
export const PM_STATUS_LABEL: Record<string, { label: string; tone: "bad" | "warn" | "ok" | "muted" }> = {
  not_commissioned: { label: "Not commissioned", tone: "muted" },
  record_error: { label: "Record error – check", tone: "bad" },
  never_serviced: { label: "Never serviced – critical", tone: "bad" },
  baseline_missing: { label: "Baseline missing – investigate", tone: "warn" },
  critical_overdue: { label: "Critical – overdue", tone: "bad" },
  overdue: { label: "Overdue", tone: "bad" },
  due_soon: { label: "Due soon", tone: "warn" },
  ok: { label: "OK", tone: "ok" },
};

export const LIFE_STATUS_LABEL: Record<string, string> = {
  review_due: "Overhaul / review due",
  approaching_review: "Approaching review",
  ok: "OK",
};

export const SERVICE_TYPES = [
  { value: "run_in", label: "Run-in" },
  { value: "routine", label: "Routine" },
  { value: "major", label: "Major" },
  { value: "repair", label: "Repair" },
  { value: "inspection", label: "Inspection" },
  { value: "top_up", label: "Top-up" },
] as const;

export const SEVERITIES = ["low", "medium", "high", "critical"] as const;

export function fmtHours(n: number | string | null | undefined): string {
  if (n === null || n === undefined || n === "") return "–";
  return Number(n).toLocaleString("en-GB", { maximumFractionDigits: 1 });
}
