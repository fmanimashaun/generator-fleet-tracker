import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, GENERATORS, SITES, USERS, type TestDb } from "./db.ts";

let db: TestDb;
beforeAll(async () => { db = await createTestDb(); });
afterAll(async () => { await db?.close(); });

const statusOf = async (code: string, userId: string = USERS.admin.id) =>
  db.as(userId, async (c) => {
    const { rows } = await c.query(`select * from public.generator_status where code = $1`, [code]);
    return rows[0];
  });

describe("maintenance status (ported from the spreadsheet dashboard)", () => {
  it.each([
    ["GEN-CO", "due_soon"],
    ["GEN-EG", "critical_overdue"],
    ["GEN-RS", "overdue"],
    ["GEN-HT", "never_serviced"],
    ["GEN-LS", "ok"],
    ["GEN-EG2", "baseline_missing"],
    ["GEN-LS2", "not_commissioned"],
    ["GEN-RS2", "record_error"],
  ])("%s is %s", async (code, expected) => {
    expect((await statusOf(code)).pm_status).toBe(expected);
  });

  it("counts open and in-progress observations, not closed ones", async () => {
    expect(Number((await statusOf("GEN-EG")).open_observations)).toBe(1);
    expect(Number((await statusOf("GEN-LS")).open_observations)).toBe(0);
  });

  it("flags the overhaul review threshold", async () => {
    expect((await statusOf("GEN-CO")).life_status).toBe("approaching_review");
  });

  it("does not reset the PM clock for a repair", async () => {
    // GEN-CO's last event is a repair at 11,910 hrs; the clock still runs from the 11,770 routine.
    expect(Number((await statusOf("GEN-CO")).hours_since_pm)).toBe(11975 - 11770);
  });

  it("resets the PM clock for a routine service", async () => {
    await db.as(USERS.admin.id, async (c) => {
      await c.query(
        `insert into public.maintenance_events (generator_id, performed_on, run_hours, service_type)
         values ($1, '2026-11-07', 1610, 'routine')`, [GENERATORS.EG]);
      const { rows } = await c.query(`select pm_status, hours_since_pm from public.generator_status where code = 'GEN-EG'`);
      expect(rows[0].pm_status).toBe("ok");
      expect(Number(rows[0].hours_since_pm)).toBe(0);
    });
  });

  it("reports a record error when a service is logged above the meter", async () => {
    await db.as(USERS.admin.id, async (c) => {
      await c.query(
        `insert into public.maintenance_events (generator_id, performed_on, run_hours, service_type)
         values ($1, '2026-11-07', 2500, 'routine')`, [GENERATORS.RS]);
      const { rows } = await c.query(`select pm_status from public.generator_status where code = 'GEN-RS'`);
      expect(rows[0].pm_status).toBe("record_error");
    });
  });
});

describe("access rules (row-level security)", () => {
  it("lets an admin see every active generator", async () => {
    const n = await db.as(USERS.admin.id, async (c) =>
      (await c.query(`select count(*)::int as n from public.generator_status`)).rows[0].n);
    expect(n).toBe(8);
  });

  it("limits a site lead to their own site", async () => {
    const codes = await db.as(USERS.eastgateLead.id, async (c) =>
      (await c.query(`select code from public.generator_status order by code`)).rows.map((r) => r.code));
    expect(codes).toEqual(["GEN-EG", "GEN-EG2"]);
  });

  it("shows nothing to a signed-out visitor", async () => {
    await expect(db.as(null, (c) => c.query(`select * from public.generators`))).rejects.toThrow();
  });

  it("stops a site lead from logging maintenance", async () => {
    await expect(db.as(USERS.eastgateLead.id, (c) => c.query(
      `insert into public.maintenance_events (generator_id, performed_on, run_hours, service_type)
       values ($1, '2026-11-07', 1600, 'routine')`, [GENERATORS.EG]))).rejects.toThrow(/row-level security/);
  });

  it("lets a site lead report an observation at their own site only", async () => {
    await db.as(USERS.eastgateLead.id, async (c) => {
      await c.query(
        `insert into public.observations (generator_id, description, severity, reported_by)
         values ($1, 'Oil leak under the set', 'high', 'Site lead')`, [GENERATORS.EG]);
    });
    await expect(db.as(USERS.eastgateLead.id, (c) => c.query(
      `insert into public.observations (generator_id, description, severity, reported_by)
       values ($1, 'Not my site', 'low', 'Site lead')`, [GENERATORS.RS]))).rejects.toThrow(/row-level security/);
  });

  it("stops a site lead from closing an observation", async () => {
    const changed = await db.as(USERS.eastgateLead.id, async (c) =>
      (await c.query(
        `update public.observations set status = 'closed', resolved_on = current_date
         where generator_id = $1`, [GENERATORS.EG])).rowCount);
    expect(changed).toBe(0);
  });

  it("stops a site lead from reading another site's meter", async () => {
    await expect(db.as(USERS.eastgateLead.id, (c) => c.query(
      `insert into public.meter_readings (generator_id, read_on, run_hours) values ($1, '2026-11-08', 2200)`,
      [GENERATORS.RS]))).rejects.toThrow(/row-level security/);
  });

  it("hides other sites from a site lead", async () => {
    const ids = await db.as(USERS.eastgateLead.id, async (c) =>
      (await c.query(`select id from public.sites`)).rows.map((r) => r.id));
    expect(ids).toEqual([SITES.eastgate]);
  });
});

describe("data integrity", () => {
  it("rejects a meter reading lower than the latest one", async () => {
    await expect(db.as(USERS.eastgateLead.id, (c) => c.query(
      `insert into public.meter_readings (generator_id, read_on, run_hours) values ($1, '2026-11-08', 1500)`,
      [GENERATORS.EG]))).rejects.toThrow(/lower than the latest reading/);
  });

  it("accepts a forward meter reading", async () => {
    await db.as(USERS.eastgateLead.id, (c) => c.query(
      `insert into public.meter_readings (generator_id, read_on, run_hours) values ($1, '2026-11-08', 1650)`,
      [GENERATORS.EG]));
  });

  it("requires a resolved date to close an observation", async () => {
    await expect(db.as(USERS.admin.id, (c) => c.query(
      `update public.observations set status = 'closed' where generator_id = $1`,
      [GENERATORS.EG]))).rejects.toThrow(/closed_needs_date/);
  });
});
