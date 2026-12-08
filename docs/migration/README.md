# Repository consolidation and Vercel cutover

## Baseline and recovery

- Canonical head: `c33740a95e3c7652fadca1611215f8d50b9a9811` in `hasmorbyu/ekan`.
- Static release head: `3ab2dd4798c0650ca26c28aa4a33e5e143559e7b` in `hasmorbyu/ekan-final`.
- Both remotes had only `main` and no tags, issues, PRs or releases at discovery. No tag collision occurred.
- The non-squashed subtree merge imports the full static release ancestry. Use `git merge-base --is-ancestor <original-head> HEAD` for each hash above.
- The editable site was recovered from the local `EKAN-N/EKAN` checkout. Its base is `b6f3f6fa450fbfa01467fe76327fed3014f79115` from `notdekyy/EKAN`. The working tree included uncommitted React, styles, media and tooling. The recovery starts with the actual TSX source and its original lockfile. Its separate build reproduces the production index, JS and CSS byte-for-byte.
- Git bundles, remote metadata, working-tree archives and LFS objects are in `~/Projects/ekan-migration-backups/2026-12-08/` on the migration host, outside all project checkouts. Bundle verification, restored refs, Git fsck and archive checksums were checked. The full original untracked Blender file is inside the canonical working-tree archive. Git LFS object bytes are preserved with SHA-256 hashes. Copy this directory to owner-controlled durable storage before eventual retirement.
- See the two original tree inventories here and the [movement and cleanup ledger](CLEANUP.md).

## Production parity

The [production manifest](production.sha256) pins all 26 paths to the original release. [Live response hashes](live-assets.json) cover all 25 publicly served files. The Vercel config is verified against the repository, where it is stored as a deployment input. The direct `/problem` response and root both returned HTTP 200 at baseline.

The website preview server reads the actual rewrite from the snapshot and supports byte ranges. It provides a parity check for local content and browser behavior. Vercel-specific routing, cache behavior and deployment configuration must be checked again on the owner-operated preview.

## Vercel cutover checklist

The existing production host is `ellipsis-ekan.vercel.app`, and GitHub reports successful builds under the `ellipsis-ekan` Vercel project. Available access confirmed the live website and GitHub deployment status. Authenticated Vercel project settings were unavailable for direct inspection.

1. Keep `ekan-final` connected and record the current production deployment URL, dashboard project ID, Git connection, root/build settings, domain assignments and environment configuration. Keep credentials and environment values out of tickets and docs.
2. Review the draft PR, its checks and this inventory. Merge with **Create a merge commit** only after owner approval. Verify both original heads remain ancestors of canonical `main`.
3. Before changing the production Git connection, validate a preview in the existing project. From the merged checkout, enter `apps/website/deployment`, link Vercel CLI to the existing `ellipsis-ekan` project, and create a preview with `vercel deploy` without the production flag. A local CLI preview is subject to the current project's settings. Review the resulting deployment's project, URLs and output before continuing.
4. After explicit owner approval, open **Vercel → ellipsis-ekan → Settings → Git**. Connect `hasmorbyu/ekan` in place of `hasmorbyu/ekan-final`. In **Settings → Environments → Production → Branch Tracking**, confirm `main`. In **Settings → Build and Deployment**, set **Root Directory** to `apps/website/deployment` and **Framework Preset** to **Other**. Leave build and install commands empty and set output to `.`. Keep the project, domains and environment settings.
5. Confirm the deployment represents the merged canonical commit. If reconnecting did not deploy it, use the existing project's Deployments UI to deploy canonical `main`. Verify production Home and direct `/problem`, refresh, film, fonts, team, pricing, 3D, mobile layout, asset hashes, and response headers.
6. If acceptance fails, restore the prior production deployment in the existing project and reconnect the previous repository and recorded settings. Keep both repositories and backups available through the rollback window. The owner may retire `ekan-final` once the site, ancestry and durable backups have been verified.

## Evidence

- Original and relocated viewer builds produced byte-identical JS and CSS. The viewer browser test passed before and after relocation with 65 assemblies and no console errors or failed requests.
- The original and relocated electrical checks passed all 15 checks. An isolated generation run passed IMU STEP conversion, netlist generation, Blender 5.0.1 assembly and geometry export, Meshopt compression and validation, retaining the 43 blocked routes and one collision candidate.
- The [screenshot comparison](screenshot-comparison.json) records nine pixel-identical pairs across desktop and mobile. The film pairs use the SHA-256-verified production MP4 replayed during browser capture to control for intermittent live video downloads. The actual live film download succeeded on retry and matched the snapshot.
- The checkout's Vite builds retain the original chunk size warning. The hardware checks retain the pre-existing unresolved assumptions. Initial parity runs exposed browser-test timing sensitivity with paused-media network-idle and mobile software WebGL. The harness now avoids the network-idle wait and explicitly scrolls controls into view.
- Raw screenshots and request records are in the external backup's `baseline/` directory and the migration checkout's `.artifacts/`. CI uploads its own browser evidence.

See [Vercel Git settings](https://vercel.com/docs/project-configuration/git-settings), [production branch tracking](https://vercel.com/docs/git#production-branch) and [build settings](https://vercel.com/docs/builds/configure-a-build).

## Team migration

Follow [CONTRIBUTING.md](../../CONTRIBUTING.md) to merge the new main into existing feature branches. Use the movement map when resolving file conflicts. Keep shared main protected and merge commits available.

## GitHub Actions activation

GitHub rejected writes to `.github/workflows/` because the current CLI credential lacks the `workflow` scope. The review branch contains the tested workflow definition as [validation.workflow.yml](validation.workflow.yml). Before merging, use an approved workflow-capable credential or the GitHub web editor to add that exact file at `.github/workflows/validation.yml` on the migration branch and remove the review copy. Confirm both Actions jobs pass on the draft PR. The local implementation contains the workflow at its active path.
