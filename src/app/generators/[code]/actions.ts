"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: string } | undefined;

function num(v: FormDataEntryValue | null): number | null {
  const s = String(v ?? "").trim();
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}
function text(v: FormDataEntryValue | null): string | null {
  const s = String(v ?? "").trim();
  return s === "" ? null : s;
}

// The database enforces who may write what (row-level security) and the integrity
// rules (no backwards readings, closed observations need a date). These actions only
// shape the input and turn database errors into plain messages.

export async function addReading(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireProfile();
  const code = String(formData.get("code"));
  const run_hours = num(formData.get("run_hours"));
  const read_on = text(formData.get("read_on"));
  if (run_hours === null || Number.isNaN(run_hours) || run_hours < 0) return { error: "Enter the run hours shown on the meter." };
  if (!read_on) return { error: "Enter the date of the reading." };

  const { error } = await supabase.from("meter_readings")
    .insert({ generator_id: String(formData.get("generator_id")), run_hours, read_on });
  if (error) return { error: error.message.includes("lower than the latest") ? error.message : `Could not save the reading: ${error.message}` };
  revalidatePath(`/generators/${code}`);
  return { ok: "Reading saved." };
}

export async function addMaintenance(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, profile } = await requireProfile();
  if (profile.role !== "facilities_admin") return { error: "Only facilities admins can log maintenance." };
  const code = String(formData.get("code"));
  const run_hours = num(formData.get("run_hours"));
  const cost_ngn = num(formData.get("cost_ngn"));
  if (Number.isNaN(run_hours) || Number.isNaN(cost_ngn)) return { error: "Run hours and cost must be numbers." };

  const { error } = await supabase.from("maintenance_events").insert({
    generator_id: String(formData.get("generator_id")),
    performed_on: text(formData.get("performed_on")),
    run_hours,
    service_type: String(formData.get("service_type")),
    work_done: text(formData.get("work_done")),
    vendor: text(formData.get("vendor")),
    cost_ngn,
    notes: text(formData.get("notes")),
  });
  if (error) return { error: `Could not save the service: ${error.message}` };
  revalidatePath(`/generators/${code}`);
  return { ok: "Service logged." };
}

export async function addObservation(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, profile } = await requireProfile();
  const code = String(formData.get("code"));
  const description = text(formData.get("description"));
  if (!description) return { error: "Describe what you observed." };

  const { error } = await supabase.from("observations").insert({
    generator_id: String(formData.get("generator_id")),
    description,
    severity: String(formData.get("severity")),
    reported_by: profile.full_name,
  });
  if (error) return { error: `Could not save the observation: ${error.message}` };
  revalidatePath(`/generators/${code}`);
  return { ok: "Observation reported." };
}

export async function closeObservation(formData: FormData): Promise<void> {
  const { supabase, profile } = await requireProfile();
  if (profile.role !== "facilities_admin") return;
  await supabase.from("observations")
    .update({ status: "closed", resolved_on: new Date().toISOString().slice(0, 10), action_taken: text(formData.get("action_taken")) })
    .eq("id", String(formData.get("id")));
  revalidatePath(`/generators/${String(formData.get("code"))}`);
}
