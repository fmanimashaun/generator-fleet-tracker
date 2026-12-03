// Test harness: builds a throwaway database from the real migrations and seed,
// then lets each test act as a given user so row-level security is exercised.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import pg from "pg";

const ROOT = join(import.meta.dirname, "..");
const ADMIN_URL = process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/postgres";

export const USERS = {
  admin: { id: "33333333-3333-4333-8333-000000000001", email: "admin@example.test" },
  eastgateLead: { id: "33333333-3333-4333-8333-000000000002", email: "eastgate.lead@example.test" },
} as const;

export const SITES = {
  eastgate: "11111111-1111-4111-8111-000000000002",
  riverside: "11111111-1111-4111-8111-000000000003",
} as const;

export const GENERATORS = {
  CO: "22222222-2222-4222-8222-000000000001",
  EG: "22222222-2222-4222-8222-000000000002",
  RS: "22222222-2222-4222-8222-000000000003",
  LS: "22222222-2222-4222-8222-000000000005",
} as const;

function sqlFile(path: string): string {
  return readFileSync(join(ROOT, path), "utf8");
}

export interface TestDb {
  pool: pg.Pool;
  as<T>(userId: string | null, fn: (c: pg.PoolClient) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export async function createTestDb(): Promise<TestDb> {
  const dbName = `gen_test_${randomBytes(4).toString("hex")}`;
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  await admin.query(`create database ${dbName}`);

  const url = new URL(ADMIN_URL);
  url.pathname = `/${dbName}`;
  const pool = new pg.Pool({ connectionString: url.toString(), max: 4 });

  await pool.query(sqlFile("test/supabase-stub.sql"));
  const migrations = readdirSync(join(ROOT, "supabase/migrations")).filter((f) => f.endsWith(".sql")).sort();
  for (const m of migrations) await pool.query(sqlFile(`supabase/migrations/${m}`));
  await pool.query(sqlFile("supabase/seed.sql"));

  await pool.query(
    `insert into auth.users (id, email) values ($1, $2), ($3, $4)`,
    [USERS.admin.id, USERS.admin.email, USERS.eastgateLead.id, USERS.eastgateLead.email],
  );
  await pool.query(
    `insert into public.profiles (id, full_name, role, site_id) values
       ($1, 'Test Admin', 'facilities_admin', null),
       ($2, 'Test Eastgate Lead', 'site_lead', $3)`,
    [USERS.admin.id, USERS.eastgateLead.id, SITES.eastgate],
  );

  return {
    pool,
    // Runs fn inside a transaction as the given user (null = signed out), then rolls back,
    // so tests never leak changes into each other.
    async as(userId, fn) {
      const c = await pool.connect();
      try {
        await c.query("begin");
        await c.query(`set local role ${userId ? "authenticated" : "anon"}`);
        await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? ""]);
        return await fn(c);
      } finally {
        await c.query("rollback").catch(() => {});
        c.release();
      }
    },
    async close() {
      await pool.end();
      await admin.query(`drop database if exists ${dbName} with (force)`);
      await admin.end();
    },
  };
}
