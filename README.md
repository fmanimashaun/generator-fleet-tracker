# Generator Fleet Tracker

A small internal app for the Facilities team: one place to see every backup generator's run hours, servicing and faults, and which ones need attention.

It replaced a spreadsheet. The maintenance rules from that spreadsheet now live in the database, so every screen and every user sees the same answer.


## What it does

- **Fleet dashboard.** Every generator, worst first, with its maintenance status.
- **Generator page.** Details, maintenance log, observations, recent meter readings.
- **Record a meter reading** (anyone who can see the generator). A reading may not go backwards.
- **Report an observation** (a fault or finding). Facilities admins close observations.
- **Log a service** (facilities admins only). The log is append only.

### Maintenance status rules

Only **Run-in, Routine and Major** services reset the maintenance clock, because those are the ones that change the oil and oil filter. Repairs, inspections and top-ups are logged but do not reset it.

| Status | Meaning |
| --- | --- |
| Not commissioned | No meter reading yet |
| Record error | A service was logged at more hours than the meter shows |
| Never serviced | No service yet, and the generator has run a full interval |
| Baseline missing | Services exist but none recorded its run hours |
| Critical – overdue | Two or more intervals since the last service |
| Overdue | One interval or more |
| Due soon | 80% of the interval or more |
| OK | Under 80% |

The rules are in the `public.generator_status` view in [`supabase/migrations`](supabase/migrations).

### Who can do what

| | Facilities admin | Site lead |
| --- | --- | --- |
| See generators | All sites | Own site only |
| Record a meter reading | Yes | Own site |
| Report an observation | Yes | Own site |
| Close an observation | Yes | No |
| Log a service | Yes | No |

These rules are enforced by row-level security in the database, and are covered by tests.

<!--
How to use this file
- The sections above "Tech stack" describe the base app; update them when your feature changes what the app does or who can do what.
- Fill in every section from "Tech stack" down, and check that every step works.
- Links: "Documents" points to every document in docs/; keep it complete (see docs/README.md for how they fit together).
- Never put keys, passwords or real logins here. Delete the guidance comments when you fill it in.
-->

## Tech stack

<!-- Add the version of each. -->

- **Next.js 16** (App Router, server actions), TypeScript, plain CSS
- **Supabase**: PostgreSQL, authentication, row-level security
- **Vitest** tests for the database rules

## Prerequisites

<!-- The tools to install, with minimum versions. -->

## Local setup

<!-- Numbered steps from cloning the repository to the app running locally with the demo logins. -->

## Environment variables

<!-- Every variable: what it is for and where to get it. Never put values here. -->

| Name | What it is for | Where to get it |
| --- | --- | --- |
| | | |

## Running the tests

<!-- How to run the tests locally. -->

## Deploying

<!-- How to deploy to Vercel and Supabase. -->

## Branching and releases

<!-- How work moves through Git Flow: branches, pull requests, and what happens when develop is merged into main. -->

## Project structure

<!-- The main folders and what each one holds. -->

## Documents

- [Architecture](docs/ARCHITECTURE.md)
- [PRD](docs/PRD.md)
- [Release notes](docs/RELEASE_NOTES.md)
- [Agentic setup](docs/AGENTIC_SETUP.md)
- [Plans](docs/plans/README.md)
- [How the documents fit together](docs/README.md)
- [Changelog](CHANGELOG.md)

## Data

Everything in `supabase/seed.sql` is made up.
