---
name: regenerate-goldens
description: Regenerate out/parity-cases.json in Tasks-parity after a case, generator or pin change, and check the diff and determinism before committing.
---

# Regenerate goldens

1. `./setup.sh` (confirm it prints the expected tag).
2. `yarn test` must be green.
3. `yarn generate`.
4. `git diff --stat out/` and read the diff. Every changed case must be explained by a
   case-input change or generator change in the same commit.
5. Run `yarn generate` again; the second run must produce no diff (determinism).
6. Commit inputs and goldens together. Never edit `out/parity-cases.json` by hand.
