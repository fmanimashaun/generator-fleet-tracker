# Architecture

<!--
How to use this file
- What it is: how the app is built today. It describes the base app; it is not a template to replace.
- When: in the same pull request as the change.
- Links: the README's "Documents" section and docs/README.md point here.
- Delete this comment once you have updated the file for your feature.
-->

## Shape

```
Browser ──► Next.js (server components + server actions) ──► Supabase (PostgreSQL + Auth)
                 │                                               │
                 └─ acts as the signed-in user (publishable key + session cookie)
                                                                 └─ row-level security decides what that user may read or write
```

- The app never uses the Supabase secret (service role) key. Every query runs as the signed-in user, so the database's row-level security is the single place access is decided.
- `src/proxy.ts` refreshes the session cookie and sends signed-out visitors to `/login`. It is a convenience, not a security boundary.
- Business rules that decide maintenance status live in the `public.generator_status` view. The UI only maps status codes to labels (`src/lib/status.ts`).

## Data model

| Table | Purpose |
| --- | --- |
| `sites` | Clinics and offices |
| `profiles` | One per user: role (`facilities_admin` or `site_lead`) and, for site leads, their site |
| `generators` | The register: one row per generator, with service interval and overhaul threshold |
| `meter_readings` | Run-hour readings; the latest is the current run hours; may not go backwards |
| `maintenance_events` | Append-only service log; `resets_pm_clock` is computed from the service type |
| `observations` | Faults and findings, open → in progress → closed |
| `generator_status` (view) | The dashboard: hours since last PM, next PM due, status, open observations |

## Where things are

| Path | What |
| --- | --- |
| `supabase/migrations/` | Schema, view, security policies, triggers |
| `supabase/seed.sql` | Made-up demo data covering every status (8 generators) |
| `src/app/` | Pages and server actions |
| `src/lib/supabase/server.ts` | Per-request Supabase client and `requireProfile()` |
| `test/` | Database tests: status rules, access rules, integrity rules |
| `scripts/create-users.ts` | Creates the two demo logins (run locally only) |

## Decisions

- **Rules in the database, not the app.** The spreadsheet's formulas became a SQL view, so the dashboard, any report and any future integration all compute status the same way.
- **One table for meter readings** instead of a "current hours" column on the generator, so history is kept and a backwards reading can be rejected.
- **Append-only maintenance log.** There is no update or delete policy on `maintenance_events`.
