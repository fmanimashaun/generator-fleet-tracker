# Changelog

All notable changes to this project are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

<!--
How to use this file
- What it is: the technical record of every release, for the team.
- When: every release, newest first: version, date, and what was Added, Changed or Fixed. Changes waiting for the next release go under "Unreleased".
- Links: the version heading matches the release tag (## [1.1.0] is tag v1.1.0) and the heading in docs/RELEASE_NOTES.md.
  You may name the issues or pull requests each line came from (#12).
-->

## [Unreleased]

## [1.0.0] - 2026-12-01

### Added

- Fleet dashboard: every generator, worst first, with its maintenance status.
- Generator page: details, maintenance log, observations and recent meter readings.
- Recording meter readings, with readings that go backwards rejected.
- Reporting observations; facilities admins close them.
- Logging services (facilities admins only), with an append-only log.
- Access rules for facilities admins and site leads, enforced by row-level security.
- Automated tests for the maintenance status, access and integrity rules.
