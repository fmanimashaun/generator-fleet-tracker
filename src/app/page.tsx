import Link from "next/link";
import { requireProfile } from "@/lib/supabase/server";
import { fmtHours, LIFE_STATUS_LABEL, PM_STATUS_LABEL } from "@/lib/status";
import { Header } from "./header";

export const dynamic = "force-dynamic";

type StatusRow = {
  code: string; site_name: string; rating_kva: number | null; current_run_hours: number | null;
  last_reading_on: string | null; service_interval_hours: number; last_pm_hours: number | null;
  pm_services: number; non_pm_events: number; hours_since_pm: number | null; interval_used: number | null;
  next_pm_due_hours: number | null; open_observations: number; pm_status: string; life_status: string | null;
};

// Worst first, so what needs action is at the top.
const ORDER = ["record_error", "never_serviced", "critical_overdue", "overdue", "baseline_missing", "due_soon", "ok", "not_commissioned"];

export default async function Dashboard() {
  const { supabase, profile } = await requireProfile();
  const { data, error } = await supabase.from("generator_status").select("*");
  const rows = ((data ?? []) as StatusRow[]).sort(
    (a, b) => ORDER.indexOf(a.pm_status) - ORDER.indexOf(b.pm_status) || a.code.localeCompare(b.code));

  return (
    <>
      <Header profile={profile} />
      <main>
        <h1>Fleet dashboard</h1>
        <p className="sub">Only Run-in, Routine and Major services reset the maintenance clock.</p>
        {error && <p className="error">Could not load generators: {error.message}</p>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Generator</th><th>Site</th><th className="num">kVA</th><th className="num">Run hrs</th>
                <th>Last reading</th><th className="num">Interval</th><th className="num">Hrs since PM</th>
                <th className="num">% used</th><th className="num">Next PM at</th><th className="num">Open obs.</th>
                <th>Status</th><th>Life</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const s = PM_STATUS_LABEL[r.pm_status] ?? { label: r.pm_status, tone: "muted" as const };
                return (
                  <tr key={r.code}>
                    <td><Link href={`/generators/${r.code}`}>{r.code}</Link></td>
                    <td>{r.site_name}</td>
                    <td className="num">{r.rating_kva ?? "–"}</td>
                    <td className="num">{fmtHours(r.current_run_hours)}</td>
                    <td>{r.last_reading_on ?? "–"}</td>
                    <td className="num">{fmtHours(r.service_interval_hours)}</td>
                    <td className="num">{fmtHours(r.hours_since_pm)}</td>
                    <td className="num">{r.interval_used === null ? "–" : `${Math.round(Number(r.interval_used) * 100)}%`}</td>
                    <td className="num">{fmtHours(r.next_pm_due_hours)}</td>
                    <td className="num">{r.open_observations}</td>
                    <td><span className={`pill ${s.tone}`}>{s.label}</span></td>
                    <td>{r.life_status ? LIFE_STATUS_LABEL[r.life_status] : "–"}</td>
                  </tr>
                );
              })}
              {rows.length === 0 && !error && (
                <tr><td colSpan={12}>No generators to show.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
