# Decisions

Judgment calls made by Claude sessions without asking, for the owner to review later.
Format: question, reasoning, decision. Revert any of them freely.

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
4. **Merge without owner approval?** No CI here; the owner asked for autonomous work. Gate used: `yarn test`,
   `yarn typecheck`, goldens unchanged apart from `tasks_version`/`tasks_commit`, and a deterministic
   second `yarn generate`. Decision: merge.

Evidence: `yarn test` 23/23; `yarn typecheck` clean; `out/parity-cases.json` diff is 2 lines (version, commit).
Upstream 8.6.0..8.7.0 changed no parsing/serialisation logic (import paths only in `Task.ts`, serializers,
`ToggleDone.ts`), which matches the unchanged goldens.
