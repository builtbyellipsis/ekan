# EKAN

EKAN is a four-person engineering prototype for a Parkinson's assistive cane and ankle strap. The viewer illustrates proposed sensing, cues and telemetry. The [engineering report](docs/engineering/ENGINEERING_REPORT.md) records unresolved pin identities, electrical and mechanical qualification, fit, thermal and clinical limitations.

- [Public website](https://ellipsis-ekan.vercel.app/)
- [Architecture and data ownership](docs/ARCHITECTURE.md)
- [Development and contribution](CONTRIBUTING.md)
- [Migration evidence and Vercel cutover](docs/migration/README.md)

The editable React website is in `apps/website/source`. The static production release is in `apps/website/deployment`. The Three.js engineering viewer is in `apps/engineering-viewer`. Hardware originals and Blender masters are in `hardware/cad`.

## Run locally

Use Node.js 22, npm and Git LFS. Run `git lfs install` and `git lfs pull` for the full supplier CAD checkout.

```sh
npm run setup
npm run viewer:dev
npm run website:dev
```

Run the two development servers in separate shells. `npm run viewer:build` and `npm run website:build` create module-local builds. `npm run website:serve` serves the frozen snapshot on port 5177 with its `/problem` rewrite.

```sh
npm run snapshot:verify
npm run engineering:check-copies
npm run engineering:validate
```

See the [viewer guide](apps/engineering-viewer/README.md) for CAD generation and browser checks.
