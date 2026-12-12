# Tasks-parity: notes for Claude

Oracle repo: runs real Obsidian Tasks code (submodule `vendor/obsidian-tasks`, pinned to a
release tag) on case inputs in `cases/*.json` and writes goldens to `out/parity-cases.json`,
which a Dart test in the owner's VaultMate fork consumes.
A wrong golden makes VaultMate "fix" correct code into Tasks-incompatible code, and that
corrupts task lines in the owner's real vault. Be conservative with goldens and the pin.

Conventions: betztek/dev-conventions `CONVENTIONS.md`. This file wins where they differ.
Read `README.md`, `docs/PLAN.md` (phases, open questions) and `docs/CASE-FORMAT.md` (schema)
before non-trivial work.

## Session start

1. `git pull`. Run `./setup.sh` if the SessionStart hook didn't (see Environment quirks).
   Read `docs/STATUS.md`.
2. List open PRs: `gh api 'repos/betztek/Tasks-parity/pulls?state=open' --jq '.[]|[.number,.title,.draft]|@tsv'`.
   Report each before other work. Never merge one without the owner's ask.
3. Repo hygiene: `gh api repos/betztek/Tasks-parity --jq .delete_branch_on_merge` must be
   `true`. List branches with commits not on `main` and no open PR (stranded work).
   Report either under "Needs you"; don't touch other sessions' branches.
4. Propose the next step from STATUS.

## Commands

| Command | What |
|---|---|
| `./setup.sh` | Prepare the checkout (idempotent, ~0.1 s when done) |
| `yarn test` | Generator unit tests + config drift guard |
| `yarn generate` | Regenerate `out/parity-cases.json` |
| `yarn check-goldens` | Fail if `out/parity-cases.json` is stale (writes nothing). Not `yarn check`: that is a yarn builtin. |
| `yarn typecheck` | `tsc --noEmit` over generator and tests |

`yarn test` and `yarn typecheck` pass before every commit.

Procedures live in skills: `regenerate-goldens`, `bump-tasks-version`. Adding a case:
README "Add a case"; pick the case file by theme, ids per CASE-FORMAT.md.

## Hard rules

1. Never edit `out/parity-cases.json` by hand. Always `yarn generate`. If a golden looks
   wrong, the fix is in the case input, the generator, or the pin.
2. Never modify the submodule: no edits, patches or commits inside `vendor/obsidian-tasks`.
   The only allowed change is moving the pin to another release tag (skill
   `bump-tasks-version`). Never pin to `main` or a branch.
3. Oracle output comes from real Tasks code only. The generator may set up state (settings,
   global filter, clock) and extract fields from Tasks objects. It never computes dates,
   statuses, recurrence or serialisation itself. If something can't be done with an
   upstream entry point, stop and ask.
4. Case ids are permanent. Never rename or reuse one; VaultMate's
   `expected-divergences.json` refers to them. Retire a case by deleting it and noting it
   in the commit message.
5. The pin matches the base tag of the owner's Tasks fork (betztek/obsidian-tasks, branch
   `custom`), because that is the Tasks the owner runs. When the fork syncs to a new
   upstream tag, bump the pin to the same tag; don't bump past it. (owner, 2026-12-11; may
   be revisited if the parity suite gets wider use.)

## Working rules

- The owner works from a phone. Claude runs every command and does all git work.
  Replies open with a numbered "Needs you" list when the owner must act. Ask for
  approvals as short yes/no lists; letter sets of proposals (A, B, C).
- Before starting a task, state its "done when" and the command that proves it.
  Report the command and its output as evidence.
- Plan first for non-trivial work (new operation, schema change, version bump, anything
  touching more than 2 files): state the plan, get a go-ahead.
- Red-green TDD for generator code (`generator/`): write the test first, run `yarn test`,
  show the owner the red output, then implement until green. Stub new modules (throwing
  "not implemented") so the red run fails on assertions, not imports.
- Keep changes scoped to what was asked. No drive-by refactors.
- Don't touch the VaultMate fork from a session unless the task says so.
- Small logical commits. Commit case inputs and their regenerated goldens together.
- Anything only the owner can do goes in `docs/STATUS.md` → Owner, with steps.
- Owner answers that matter later go into a file, marked `(owner, YYYY-MM-DD)`.
- When the owner corrects you, propose a CLAUDE.md update capturing the lesson.

## Git

- One branch per session; PR into `main`. Never push to `main`.
- After the first pushed commit, open a draft PR: `gh api repos/betztek/Tasks-parity/pulls
  -f title=<intent> -f head=<branch> -f base=main -f body=<done when + proof command>
  -F draft=true`. A one-commit change gets a normal PR instead.
- Done and checks pass: mark it ready (`gh api -X POST
  repos/betztek/Tasks-parity/pulls/<n>/ccr/ready_for_review`) and ask the owner to approve.
  Abandoned: close it with a one-line reason as a comment.
- Claude merges after the owner approves, with a merge commit, never squash:
  `gh api -X PUT repos/betztek/Tasks-parity/pulls/<n>/merge -f merge_method=merge`.
  Never merge locally. Afterwards confirm GitHub deleted the head branch; report it if not.
- No CI yet, so the owner's approval is the only gate. Once `.github/workflows/` defines a
  `ci-ok` job, merge only with `ci-ok` green on the PR's current head (pending is not green).
- Keep the `Claude-Session:` commit trailer.

## Status

`docs/STATUS.md` is the only task list. `docs/PLAN.md` holds phases, exit criteria and open
questions (design), not next steps. Any commit that finishes or advances an item updates
STATUS in the same commit.

## Environment quirks

- Cloud environment `tasks-parity`: Node 22 + yarn (base image), Flutter 3.44.7 at
  `/opt/flutter` (setup script, for sessions that also attach the VaultMate fork). If
  `/opt/flutter` is missing, the session runs on the wrong environment: say so under
  "Needs you".
- `./setup.sh` (idempotent): submodule init, `yarn install --frozen-lockfile` in the
  submodule (skipped if `yarn.lock` unchanged), `node_modules` symlink to the submodule's.
  Runs from the SessionStart hook in `.claude/settings.json`.
- Hooks don't run in multi-repo sessions (e.g. this repo + the VaultMate fork): run
  `./setup.sh` by hand first.
- This repo has no npm dependencies of its own, on purpose. Don't add a `yarn.lock` or
  install packages here; that would create a second copy of moment/vitest that diverges
  from what Tasks tests with.
- `gh pr …` and other GraphQL `gh` commands are refused. Use `gh api repos/…` (REST).
- Cross-fork compare (`compare/main...owner:repo:main`) is refused by the proxy. Fetch the
  other repo's branch and compare locally.
- Sessions can't push tags or delete remote branches. Use branches for baselines (e.g. a
  `goldens-v1` branch instead of a tag).

## How the generator works (orientation)

- `vitest.config.ts` mirrors upstream's (obsidian mock alias, setup files, `TZ=UTC` global
  setup). `tests/config.test.ts` fails on upstream drift.
- `generator/runCase.ts`: per case, `resetSettings()` + `updateSettings()`, mirror
  `globalFilter`/`removeGlobalFilter` into the `GlobalFilter` singleton (as `src/main.ts`
  does), reset `StatusRegistry`, pin the clock with `vi.setSystemTime(today 12:00)`, call
  the upstream entry point.
- Fake timers, not just the `today` argument, because `Task.toggle()` takes no date and
  `createNextOccurrence` reads `window.moment()` for the created date regardless of `today`.
- Upstream entry points: `parse` → `Task.fromLine`; `serialize-roundtrip` →
  `toFileLineString`; `toggle` → `toggleLine` (Commands/ToggleDone.ts); `set-status` →
  `handleNewStatusWithRecurrenceInUsersOrder`; `edit` → `taskFromLine` + `EditableTask`
  (the Create or edit task modal).
