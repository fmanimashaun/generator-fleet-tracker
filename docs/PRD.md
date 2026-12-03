# PRD: <feature name>

<!--
How to use this file
- What it is: the mini PRD for this release. It turns the problem into a decision about what release 1 does.
- When: before any issue, plan or code.
- Links: every rule is numbered R-1, R-2, … and every acceptance criterion AC-1, AC-2, …
  Those numbers are reused in the issues, the plans, the test names and the demo (see docs/README.md).
- Limits: 500 words maximum, not counting these guidance comments. Keep every heading and its number.
- Delete the guidance comments when you fill it in.
-->

## 1. Findings

<!-- What your agents' investigation found: how the app works today, its data and maintenance statuses, and what each of the six problems looks like in it. -->

## 2. Problem and users

<!-- The problem in a few sentences, and who has it (site leads, facilities admins). -->

## 3. Release 1 scope

### In scope

- <what release 1 includes, and why it comes first>

### Left out

- <what release 1 leaves out, and why>

## 4. Rules

<!-- Every rule the server or database must enforce. Number them R-1, R-2, ...
Name each automated test after its rule, for example "R-1: <short name of the rule>". -->

- **R-1:** <rule>

## 5. Questions for the Facilities lead

1. <question>

## 6. Assumptions

- <assumption>

## 7. Acceptance criteria

<!-- Number them AC-1, AC-2, ... Each names a role, an action and a result we can check in the app.
Your demo shows them in this order. -->

- **AC-1:** As a <role>, when I <action>, then <result I can see in the app>.

## 8. Problems to solve

<!-- One row for each of the six problems you were given. Every row needs a reason, whether it is solved or left out. -->

| # | Problem | Solved in release 1, or left out? | Where (R-/AC- numbers) | Why |
| --- | --- | --- | --- | --- |
| 1 | Site leads cannot ask for a service in the app | | | |
| 2 | Requests for generators that do not need a service | | | |
| 3 | The same generator requested more than once | | | |
| 4 | No single place to see, decide and record who and when | | | |
| 5 | Nobody closes the loop after a service | | | |
| 6 | Dashboard does not show which generators have a request in progress | | | |
