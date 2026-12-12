# Decisions

Judgment calls made by Claude sessions without asking, for the owner to review later.
Format: question, reasoning, decision. Revert any of them freely.

## 2026-12-12 parity suite build-out (thread "Build parity suite and make VaultMate compliant")

The owner asked sessions to work without asking and log decisions (owner, 2026-12-12).

1. **Merge my own PRs?** CLAUDE.md says merge after owner approval; the owner's autonomous-mode
   instruction replaces that approval for now. Gate: `yarn test`, `yarn typecheck`,
   `yarn check-goldens` green, and CI `ci-ok` once it exists. Decision: merge with a merge commit.
2. **How to cover VaultMate's task editor (create and edit)?** Tasks' own equivalent is the
   *Create or edit task* modal: `taskFromLine` + `EditableTask.fromTask` + `applyEdits`. Those are
   upstream entry points, so hard rule 3 holds (the generator only sets modal fields). Decision:
   new operation `edit` with `input.edits`. `schema_version` stays 1: the change is additive and
   no consumer existed yet.
3. **Custom statuses.** The owner's vault may define them in Tasks' `data.json`. Decision: optional
   `customStatuses` setting in the same `[symbol, name, next, type]` shape Tasks stores, applied with
   `StatusSettings.applyToStatusRegistry` exactly as `main.ts` does. Side effect: the registry order is
   now the plugin's real order (` `, `x`, `/`, `-`) instead of `resetToDefaultStatuses()`'s
   (` `, `/`, `x`, `-`). No existing golden changed.
4. **`yarn check` name.** `yarn check` is a yarn 1 builtin (verifies `node_modules`) and never runs a
   script of that name. Decision: `yarn check-goldens`.
5. **Settings VaultMate can't express (PLAN open question 10).** Decision: list such cases as
   divergences, no skip outcome. A skip hides the gap; the goal is 100% compliance, so VaultMate
   should grow those settings instead.
6. **Golden baseline for VaultMate: `goldens-v1` branch or commit SHA?** Sessions can't push tags;
   a branch can move, a SHA can't. VaultMate records the SHA in `test/parity/SOURCE`. Decision: sync
   by SHA, no baseline branch.
7. **🏁 delete via the toggle command leaves `[""]`.** That is the command's real file effect (the
   line becomes empty); a checkbox click removes the line (`replaceTaskWithTasks`). Decision: keep
   `toggle` = the command, and add `set-status` cases for the click-like path, which yield `[]`.
8. **Surprising goldens kept as-is** (they are Tasks behaviour, not generator bugs): impossible
   dates serialise as `Invalid date`; `until <past date>` writes a next occurrence with
   `📅 Invalid date`; `every year in March on the 2nd` is rewritten to `every March`; `every month
   on the last day` to `every month on the last`; an unparseable rule (`every two days`) is
   deleted from the line; the modal prepends the global filter even when typed, and moves a
   mid-description filter to the front.

## 2026-12-12 pin bump 8.6.0 -> 8.7.0

The owner asked sessions to work without asking and log decisions (owner, 2026-12-12).

1. **Bump now?** Hard rule 5: the pin follows the fork's base tag. The fork was rebased onto 8.7.0 the same
   day (8.7.0-jb.1). Decision: bump to 8.7.0, not past it.
2. **Mirror `pool: 'vmForks'` too, or only what breaks?** Only `tsconfigPaths` was needed to run, but the
   goal is to run Tasks code exactly as upstream's tests do. Decision: mirror both, and extend
   `tests/config.test.ts` to guard both.
3. **TS 6 rejects our `baseUrl` (deprecated).** Upstream dropped it; the generator imports Tasks with relative
   paths, and Tasks' own `paths` resolve relative to its tsconfig. Decision: removed `baseUrl`, no
   `ignoreDeprecations`.
4. **Merge without owner approval?** The owner asked for autonomous work. Gate: `ci-ok` green, plus locally
   `yarn test`, `yarn typecheck`, `yarn check-goldens`. Decision: merge.
5. **Main gained 204 cases (built on 8.6.0) while this PR was open.** Merged main in and regenerated on 8.7.0:
   all 207 case goldens identical, only `tasks_version`/`tasks_commit` differ.

Evidence: `yarn test` 39/39 after merging main; `yarn typecheck` clean; `out/parity-cases.json` diff is 2 lines (version, commit).
Upstream 8.6.0..8.7.0 changed no parsing/serialisation logic (import paths only in `Task.ts`, serializers,
`ToggleDone.ts`), which matches the unchanged goldens.
