# Deployment

The production site is [ellipsis-ekan.vercel.app](https://ellipsis-ekan.vercel.app/). Its current Vercel project deploys the existing release from `ekan-final`. Route `/problem` rewrites to `/`, where the app starts the film and renders the story after playback. The development website in this repository includes `/engineering`. Deploy development as a preview with its own hostname. Use [the development template](../scripts/maintenance/development-vercel.json) as the preview checkout’s root configuration so direct visits to both development routes resolve through the app.

## Reproduce the production candidate

The archive tag `archive/pre-overhaul-2026-12-08` points to `fbd92491712eb5fcbdd4ec034e02a0409d4aab98`. Use a separate checkout so the production candidate uses that tag’s source, original lockfile, and assets. Copy [the reviewed production template](../scripts/maintenance/production-vercel.json) from the overhaul checkout into the candidate at `vercel.json`.

```sh
git worktree add --detach ../ekan-production-candidate archive/pre-overhaul-2026-12-08
cp scripts/maintenance/production-vercel.json ../ekan-production-candidate/vercel.json
cd ../ekan-production-candidate
npm --prefix apps/website/source ci
npm --prefix apps/website/source run build
diff -qr --exclude=vercel.json apps/website/deployment apps/website/source/dist
```

The local build reproduced the frozen output byte for byte, excluding Vercel routing config. The candidate template retains the direct film rewrite and response headers. It uses the repository root, Vercel’s Other framework setting, and the website’s `dist` output directory.

## Hosted preview and release

1. Record the current production deployment ID, Git settings, environment, and last known-good alias. Keep access to the old Vercel project source and release.
2. Build the candidate as a Vercel preview. Compare home, direct and refreshed `/problem`, media byte-range playback, type, portraits, animation, and original 3D controls against the live site on desktop and mobile.
3. With owner approval, create `production` from the verified candidate and configure the existing project to use that branch in `hasmorbyu/ekan`. Promote only after preview parity and a rollback path are verified.
4. Verify production home, clean-film URL, media, model, and static assets again. If verification fails, restore the prior known-good deployment in Vercel, restore its Git settings as needed, and repeat the live checks.
5. After hosted parity, rollback rehearsal, and workflow activation, extract the film, poster, portraits, favicon, fonts, and font notices into the development app’s canonical static assets. Update the staging script and references. Remove the compiled snapshot and migration records only after their verification logic is migrated and recovery remains verified.

The frozen release, migration records, and old repository remain available until those gates are met. Local bundle restores cover historical commits and the archived LFS CAD object.
