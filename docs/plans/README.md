# Plans

One folder per work slice (one pull request), holding a `plan.md` the agents write before any work on the slice starts.

How to use it:

1. Group one or more related issues into a slice; one slice becomes one feature branch and one pull request.
2. Before any code, `plan.md` is written in the format below and commit it as the first change on the feature branch.
3. Every issue in the slice links to the plan in its "Plan" section.
4. The plan's Tests section names one test per `R-` rule the slice covers, and those tests are written with the same names.
5. The pull request links the plan and closes every issue in the slice (`Closes #<issue>`).

Name the folder `<issue number>-<short-name>`, using the slice's first issue,
for example `docs/plans/12-request-a-service/plan.md`.

## Format

```markdown
# <slice name> (#<issue>, #<issue>)

## Goal

<!-- What this slice delivers, in one or two sentences. -->

## Steps

1. <step>

## Tests

<!-- One test per rule (R-) this slice covers, named after it, for example "R-1: <short name of the rule>". -->

- <test>

## Out of scope

<!-- What this slice leaves out, and why. -->
```
