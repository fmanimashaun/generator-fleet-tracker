# Changelog

All notable changes to this project are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

<!-- Add an entry for every release, newest first: version, date, and what was Added, Changed or Fixed. -->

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
