# Status

Updated: 2026-12-12

## Now

Generator with 5 operations (`parse`, `serialize-roundtrip`, `toggle`, `set-status`, `edit`),
custom statuses, 214 cases and goldens, pinned to Tasks 8.7.0 (matches the owner's fork, 8.7.0-jb.1). `yarn test` 39/39,
`yarn typecheck` clean, `yarn check-goldens` up to date (2026-12-12). CI: `ci-ok` job in
`.github/workflows/ci.yml`. Phases and open questions: `docs/PLAN.md`. Judgment calls made
without the owner: `docs/DECISIONS.md`.

## Next session

1. Check the cloud environment: `/opt/flutter` must exist (Flutter 3.44.7). On 2026-12-11 a
   session ran on the wrong environment without Flutter. If missing, tell the owner which
   environment to select.

## Next

- [ ] Refresh issue #63 references: fixed upstream in Vankir/vaultmate PR #64 (released
      1.8.1). README "Why", PLAN open question 9, seed case `toggle-done-recurring-weekly-global-filter`
      description (id stays).
- [ ] VaultMate consumes goldens by commit SHA (`test/parity/SOURCE`), no `goldens-v1` branch
      needed (DECISIONS 2026-12-12 #6).
- [ ] More cases as VaultMate gaps show up (P3), e.g. query-independent behaviours VaultMate adds.
      2026-12-12: 7 cases from VaultMate's own parser tests (Dataview edge cases, `[X]`, emoji
      before Dataview text), so VaultMate's tests can be checked against the oracle.

## Blocked

- (none) The injectable clock lands on VaultMate `jb` directly (VaultMate DECISIONS), so P2 is
  no longer blocked on upstream.

## Owner

- (none)

## Dead ends

- (none yet)

## Done (recent)

- 2026-12-12 Pin bumped 8.6.0 -> 8.7.0 (fork synced, 8.7.0-jb.1); all case goldens unchanged.
- 2026-12-12 Generator: `edit` operation (Tasks' Create or edit task modal), `customStatuses`
  setting, `yarn check-goldens`; 204 new cases (parse, serialize, global filter, statuses,
  toggle, recurrence, edit, dataview); CI with `ci-ok`.

- 2026-12-11 CLAUDE.md aligned with dev-conventions; procedures moved to skills; this file added.
