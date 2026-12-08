# EKAN architecture

| Location | Responsibility |
| --- | --- |
| `apps/website/source` | Recovered React and Vite application, with its original lockfile. |
| `apps/website/deployment` | Frozen static release with Vercel routing and all assets. |
| `apps/engineering-viewer` | Vite and Three.js assemblies, circuit views and feature explanations. |
| `hardware/cad` | Supplier geometry, Blender masters, CAD inventory, tessellation inputs and derived exports. |
| `hardware/electronics` and `hardware/mechanical` | Scope, design references and outstanding qualification work. |
| `packages/engineering-data` | Canonical GLB, netlist, assembly, routing, validation and pricing. |
| `scripts` and `tests` | Generation, staging, snapshot verification and browser coverage. |

OpenCascade tessellates supplier STEP input. Blender combines that geometry with the original cane GLB and designed hardware, emitting assembly and routing data. The Node compressor creates the Meshopt web export. Electrical validation checks the logical wiring and its consistency with the assembly and physical routing metadata.

`scripts/stage-assets.mjs` copies canonical assets into ignored module-local directories for Vite. Website fonts, portraits, favicon and film are read from the frozen snapshot. The deployment consumes its own physical asset copies. `npm run engineering:check-copies` detects drift in its four shared engineering files.

For a separately approved production asset update, use `node scripts/stage-assets.mjs release --update-snapshot` and review the updated static files and SHA-256 manifest as a release change. During this migration the manifest is pinned to the imported snapshot. The viewer and recovered website builds write to their own `dist` directories.

The Pi supplier CAD stays LFS-managed at its new path with the original object ID. Font licenses are alongside the deployment fonts. Bundled dependency license copies are in [licenses](licenses/). Supplier STEP and media provenance is recorded in the engineering and migration documentation. An upstream redistribution grant is not inferred from file presence.
