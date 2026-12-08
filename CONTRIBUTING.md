# Contributing to EKAN

Start from the current `origin/main` and create a branch named `feat/<topic>`, `fix/<topic>`, `docs/<topic>` or `refactor/<topic>`. Open a pull request with the relevant checks and use Conventional Commit subjects such as `fix(viewer): restore circuit selection`.

Use `npm run setup` and the commands in the root README. Include engineering validation results for data changes, browser evidence for interaction changes and snapshot checks for deployment changes. Record limitations in the engineering report, especially changes that affect fit, routing, regulation or assumed pin identity.

Recommend branch protection requiring one reviewer, passing applicable checks and resolved conversations. Keep force pushes and main deletion blocked. Keep merge commits enabled and use a merge commit for the consolidation PR so both ancestries remain reachable.

For existing team branches, commit or separately back up local edits, fetch origin, then run `git merge origin/main` from the feature branch after consolidation. Resolve old path conflicts using the migration map, rerun applicable checks and push the feature branch. For a branch living in the old deployment repository, first add the canonical repository as a remote and fetch its main. Coordinate any cutover or production asset release with the owner.
