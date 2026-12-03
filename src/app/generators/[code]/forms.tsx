"use client";

import { useActionState } from "react";
import { SERVICE_TYPES, SEVERITIES } from "@/lib/status";
import { addMaintenance, addObservation, addReading, type FormState } from "./actions";

function Result({ state }: { state: FormState }) {
  if (state?.error) return <p className="error" role="alert">{state.error}</p>;
  if (state?.ok) return <p className="notice" role="status">{state.ok}</p>;
  return null;
}

const today = () => new Date().toISOString().slice(0, 10);

export function ReadingForm({ generatorId, code }: { generatorId: string; code: string }) {
  const [state, action, pending] = useActionState(addReading, undefined);
  return (
    <form action={action} className="stack panel">
      <h2 style={{ marginTop: 0 }}>Record a meter reading</h2>
      <Result state={state} />
      <input type="hidden" name="generator_id" value={generatorId} />
      <input type="hidden" name="code" value={code} />
      <label>Run hours on the meter<input name="run_hours" type="number" step="0.1" min="0" required /></label>
      <label>Date read<input name="read_on" type="date" defaultValue={today()} required /></label>
      <button disabled={pending}>Save reading</button>
    </form>
  );
}

export function MaintenanceForm({ generatorId, code }: { generatorId: string; code: string }) {
  const [state, action, pending] = useActionState(addMaintenance, undefined);
  return (
    <form action={action} className="stack panel">
      <h2 style={{ marginTop: 0 }}>Log a service</h2>
      <Result state={state} />
      <input type="hidden" name="generator_id" value={generatorId} />
      <input type="hidden" name="code" value={code} />
      <label>Service type
        <select name="service_type" defaultValue="routine">
          {SERVICE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </label>
      <label>Date<input name="performed_on" type="date" defaultValue={today()} /></label>
      <label>Run hours at service<input name="run_hours" type="number" step="0.1" min="0" /></label>
      <label>Work done / parts replaced<input name="work_done" /></label>
      <label>Vendor<input name="vendor" /></label>
      <label>Cost (NGN)<input name="cost_ngn" type="number" min="0" /></label>
      <label>Notes<textarea name="notes" rows={2} /></label>
      <button disabled={pending}>Log service</button>
    </form>
  );
}

export function ObservationForm({ generatorId, code }: { generatorId: string; code: string }) {
  const [state, action, pending] = useActionState(addObservation, undefined);
  return (
    <form action={action} className="stack panel">
      <h2 style={{ marginTop: 0 }}>Report an observation</h2>
      <Result state={state} />
      <input type="hidden" name="generator_id" value={generatorId} />
      <input type="hidden" name="code" value={code} />
      <label>What did you see?<textarea name="description" rows={3} required /></label>
      <label>Severity
        <select name="severity" defaultValue="medium">
          {SEVERITIES.map((s) => <option key={s} value={s}>{s[0]!.toUpperCase() + s.slice(1)}</option>)}
        </select>
      </label>
      <button disabled={pending}>Report</button>
    </form>
  );
}
