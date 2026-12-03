import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/supabase/server";
import { fmtHours, PM_STATUS_LABEL, SERVICE_TYPES } from "@/lib/status";
import { Header } from "../../header";
import { closeObservation } from "./actions";
import { MaintenanceForm, ObservationForm, ReadingForm } from "./forms";

export const dynamic = "force-dynamic";

export default async function GeneratorPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { supabase, profile } = await requireProfile();
  const isAdmin = profile.role === "facilities_admin";

  const { data: gen } = await supabase.from("generators").select("*, sites(name, city)").eq("code", code).maybeSingle();
  if (!gen) notFound();

  const [{ data: status }, { data: events }, { data: obs }, { data: readings }] = await Promise.all([
    supabase.from("generator_status").select("*").eq("generator_id", gen.id).maybeSingle(),
    supabase.from("maintenance_events").select("*").eq("generator_id", gen.id)
      .order("performed_on", { ascending: false, nullsFirst: false }),
    supabase.from("observations").select("*").eq("generator_id", gen.id).order("reported_on", { ascending: false }),
    supabase.from("meter_readings").select("*").eq("generator_id", gen.id).order("read_on", { ascending: false }).limit(10),
  ]);
  const s = status ? PM_STATUS_LABEL[status.pm_status] : undefined;
  const typeLabel = (v: string) => SERVICE_TYPES.find((t) => t.value === v)?.label ?? v;

  return (
    <>
      <Header profile={profile} />
      <main>
        <p><Link href="/">← Fleet dashboard</Link></p>
        <h1>{gen.code} {s && <span className={`pill ${s.tone}`}>{s.label}</span>}</h1>
        <p className="sub">{gen.sites?.name}, {gen.sites?.city}</p>

        <div className="grid">
          <div className="panel">
            <dl className="facts">
              <dt>Brand / model</dt><dd>{[gen.brand, gen.model].filter(Boolean).join(" ") || "–"}</dd>
              <dt>Rating</dt><dd>{gen.rating_kva ? `${gen.rating_kva} kVA` : "–"}</dd>
              <dt>Engine serial</dt><dd>{gen.engine_serial ?? "–"}</dd>
              <dt>Commissioned</dt><dd>{gen.commissioned_on ?? "–"}</dd>
              <dt>Warranty</dt><dd>{gen.warranty_expires_on ?? "–"}{gen.warranty_expires_hours ? ` or ${fmtHours(gen.warranty_expires_hours)} hrs` : ""}</dd>
              <dt>Service interval</dt><dd>{fmtHours(gen.service_interval_hours)} hrs</dd>
              <dt>Current run hours</dt><dd>{fmtHours(status?.current_run_hours)}</dd>
              <dt>Next PM at</dt><dd>{fmtHours(status?.next_pm_due_hours)} hrs</dd>
              <dt>Notes</dt><dd>{gen.notes ?? "–"}</dd>
            </dl>
          </div>
          <ReadingForm generatorId={gen.id} code={gen.code} />
          <ObservationForm generatorId={gen.id} code={gen.code} />
          {isAdmin && <MaintenanceForm generatorId={gen.id} code={gen.code} />}
        </div>

        <h2>Maintenance log</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Type</th><th className="num">Run hrs</th><th>Resets PM?</th><th>Work done</th><th>Vendor</th><th className="num">Cost (NGN)</th><th>Notes</th></tr></thead>
            <tbody>
              {(events ?? []).map((e) => (
                <tr key={e.id}>
                  <td>{e.performed_on ?? "Not recorded"}</td><td>{typeLabel(e.service_type)}</td>
                  <td className="num">{fmtHours(e.run_hours)}</td><td>{e.resets_pm_clock ? "Yes" : "No"}</td>
                  <td>{e.work_done ?? "–"}</td><td>{e.vendor ?? "–"}</td>
                  <td className="num">{e.cost_ngn === null ? "–" : Number(e.cost_ngn).toLocaleString("en-GB")}</td><td>{e.notes ?? ""}</td>
                </tr>
              ))}
              {!events?.length && <tr><td colSpan={8}>No services logged.</td></tr>}
            </tbody>
          </table>
        </div>

        <h2>Observations</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Reported</th><th>Observation</th><th>Severity</th><th>By</th><th>Status</th><th>Action taken</th><th>Resolved</th>{isAdmin && <th />}</tr></thead>
            <tbody>
              {(obs ?? []).map((o) => (
                <tr key={o.id}>
                  <td>{o.reported_on}</td><td style={{ whiteSpace: "normal" }}>{o.description}</td><td>{o.severity}</td>
                  <td>{o.reported_by}</td><td>{o.status.replace("_", " ")}</td><td style={{ whiteSpace: "normal" }}>{o.action_taken ?? "–"}</td>
                  <td>{o.resolved_on ?? "–"}</td>
                  {isAdmin && (
                    <td>
                      {o.status !== "closed" && (
                        <form action={closeObservation} style={{ display: "flex", gap: 6 }}>
                          <input type="hidden" name="id" value={o.id} />
                          <input type="hidden" name="code" value={gen.code} />
                          <input name="action_taken" placeholder="Action taken" defaultValue={o.action_taken ?? ""} />
                          <button type="submit">Close</button>
                        </form>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {!obs?.length && <tr><td colSpan={isAdmin ? 8 : 7}>No observations.</td></tr>}
            </tbody>
          </table>
        </div>

        <h2>Recent meter readings</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th className="num">Run hours</th></tr></thead>
            <tbody>
              {(readings ?? []).map((r) => <tr key={r.id}><td>{r.read_on}</td><td className="num">{fmtHours(r.run_hours)}</td></tr>)}
              {!readings?.length && <tr><td colSpan={2}>No readings yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
