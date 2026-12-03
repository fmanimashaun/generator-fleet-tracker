# How the documents fit together

Every template in this repository is one link in a single chain, from a problem to a release.
Each file says, at the top, what it is for, when it is used, and what it links to.

## The chain

| Step | File | Links to |
| --- | --- | --- |
| 1. Investigate and decide | `docs/PRD.md` | Numbers every rule `R-1, R-2, …` and every acceptance criterion `AC-1, AC-2, …` |
| 2. Sketch the screens | `docs/design/` and `docs/design/README.md` | The acceptance criteria each screen serves |
| 3. Split into work | GitHub issues, from `.github/ISSUE_TEMPLATE/` | The `R-` and `AC-` numbers each issue covers, and its plan |
| 4. Plan before building | `docs/plans/<issue number>-<short-name>/plan.md` | The issues the slice covers; one test per `R-` rule |
| 5. Build on a branch | `feature/<short-name>`, cut from `develop` | The plan, committed first |
| 6. Test | Test files, each test named after its rule (`R-1: …`) | The `R-` numbers in the PRD |
| 7. Pull request into `develop` | `.github/pull_request_template.md` | `Closes #<issue>` for every issue in the slice |
| 8. Release | `develop` merged into `main` | Creates the version tag and deploys |
| 9. Record the release | `CHANGELOG.md` and `docs/RELEASE_NOTES.md` | The version number of the tag |
| 10. Keep the docs current | `README.md`, `docs/ARCHITECTURE.md`, `docs/AGENTIC_SETUP.md` | Each other |

## The numbers that tie it together

- **`R-` numbers** (rules) start in the PRD, appear in each issue's "From the PRD" section, in the plan's Tests section, and in the name of each test. Searching the repository for `R-3` should find all four.
- **`AC-` numbers** (acceptance criteria) start in the PRD, appear in each issue, and are what you show working, in order, when you demo a release.
- **Issue numbers** name the plan folder (`docs/plans/12-…`), and every pull request closes its issues with `Closes #12`.
- **Version numbers** (`v1.1.0`, `v1.2.0`) are the tag, the `CHANGELOG.md` heading and the `docs/RELEASE_NOTES.md` heading.

## Rules for every template

- Keep every heading and its number.
- Replace every `<placeholder>` and delete every guidance comment (`<!-- … -->`) when you fill it in.
- Respect the word limits given at the top of a file.
- Never put keys, passwords or real personal data in any file.
