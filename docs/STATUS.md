# Status

Updated: 2026-12-11

## Now

Generator, 3 seed cases and goldens on `main`, pinned to Tasks 8.7.0 (matches the owner's
fork, 8.7.0-jb.1). `yarn test`: 23/23 green (2026-12-12). No CI. Phases and open questions:
`docs/PLAN.md`.

## Next session

1. Check the cloud environment: `/opt/flutter` must exist (Flutter 3.44.7). On 2026-12-11 a
   session ran on the wrong environment without Flutter. If missing, tell the owner which
   environment to select.

## Next

- [ ] Refresh issue #63 references: fixed upstream in Vankir/vaultmate PR #64 (released
      1.8.1). README "Why", PLAN open question 9, seed case `toggle-done-recurring-weekly-global-filter`
      description (id stays).
- [ ] P1: ~17 more seed cases (PLAN P1 list).
- [ ] P1: `yarn check` (generate to memory, diff against committed goldens, non-zero on drift).
- [ ] P1: `goldens-v1` baseline as a branch (sessions can't push tags); update betztek/vaultmate#4.
- [ ] CI with a `ci-ok` job: `./setup.sh && yarn test && yarn typecheck` (+ `yarn check` once it exists).

## Blocked

- P2 date-dependent cases — waiting on the injectable clock (betztek/vaultmate#2).

## Owner

- (none)

## Dead ends

- (none yet)

## Done (recent)

- 2026-12-12 Pin bumped 8.6.0 -> 8.7.0; goldens unchanged except version/commit. Decisions in `docs/DECISIONS.md`.
- 2026-12-11 CLAUDE.md aligned with dev-conventions; procedures moved to skills; this file added.
