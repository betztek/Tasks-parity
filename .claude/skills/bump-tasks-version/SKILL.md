---
name: bump-tasks-version
description: Move the Tasks-parity submodule pin (vendor/obsidian-tasks) to another upstream release tag, regenerate goldens and explain every changed case.
---

# Bump Tasks version

The pin follows the base tag of the owner's Tasks fork (betztek/obsidian-tasks, branch
`custom`). Bump to that tag, not past it. Plan first and get a go-ahead.

1. Find the fork's base tag (its `manifest.json` version is `<tag>-jb.<n>`) and confirm the
   tag exists upstream: `git -C vendor/obsidian-tasks fetch --tags` then
   `git -C vendor/obsidian-tasks tag --sort=-v:refname | grep -E '^[0-9]+\.[0-9]+\.[0-9]+$' | head`.
   Release tags only (upstream also has non-release tags like `3631-start`).
2. `git -C vendor/obsidian-tasks checkout <tag>`.
3. `./setup.sh` (reinstalls deps if `yarn.lock` changed).
4. `yarn test`. If `tests/config.test.ts` fails, re-mirror upstream's `vitest.config.ts`
   into ours. Fix generator breakage from upstream API changes red-green as usual.
5. `yarn generate`, then diff `out/parity-cases.json`.
6. Summarise for the owner: per changed case id, old vs new expected line(s), and why,
   citing the upstream commit, PR or changelog entry
   (`git -C vendor/obsidian-tasks log <old>..<new> -- src/`). Unexplained changes are a
   stop-and-ask.
7. Commit `vendor/obsidian-tasks` and `out/` together with message `Bump Tasks <old> -> <new>`
   and the summary in the body.
8. Update the pinned version in README.md and PLAN.md where mentioned, and STATUS.
