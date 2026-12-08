# Movement and cleanup ledger

Original contents are recoverable from the pinned canonical and static Git heads and verified external bundles. Working-tree-only files are recoverable from the separate archives.

| Original | Disposition | Reason and recovery |
| --- | --- | --- |
| Static repo root | `apps/website/deployment/` | Exact original tree, imported with its complete commit ancestry. |
| Engineering viewer root, entry point, npm files and live source | `apps/engineering-viewer/` | Retains independent Vite build and the original dependency versions. |
| Local editable React site | `apps/website/source/` | Actual source recovery with its lockfile. Local unsaved history and excluded working files are in the source archive. |
| `public/components/*.step`, `*.stp`, `*.STEP` | `hardware/cad/components/` | Supplier originals retained. Pi STEP keeps its Git LFS pointer and content hash. |
| `public/components/stl/` | `hardware/cad/exports/stl/` | Retained derived assets and the existing export tool, updated for the new paths. |
| `engineering/EKAN-engineering.blend`, `backups/EKAN-original-import.blend` | `hardware/cad/assemblies/` | Retained current master and original GLB import. |
| Untracked `engineering/EKAN-engineering` | Verified working-tree archive | Retained externally as a separate Blender file. It is unreferenced by tracked tools and is not assumed to be equivalent to the master. |
| `public/EKAN.glb` | `hardware/cad/exports/EKAN.glb` | Required source geometry for Blender generation. |
| `engineering/cad/*.json.gz`, including `pi.json.gz` | `hardware/cad/tessellation/` | Existing generation inputs. The Pi native converter and inventory are retained. |
| `public/engineering/` and website prices | `packages/engineering-data/` | Canonical model and JSON. The frozen deployment's duplicate files are required for isolation. |
| `public/wasm/occt-import-js.wasm` | Removed from active tree | Exact SHA-256 match (`33391fc9…1952`) to the WASM in locked `occt-import-js`. CAD tools now load that copy. |
| `backups/ekan-before-engineering-20261127.tar.gz` | Removed from active tree | Archived in the verified canonical bundle and working-tree archive. No current build references it. |
| `src/legacy-main.js`, `hardware.js`, `inspector.js`, `stl-hardware.js`, `style.css`, `wiring.js` | Removed from active viewer | These modules are reachable only through the obsolete viewer entry point. The STL generator still uses `hardware-assets.js`, which stays. |
| `src/counter.js`, `src/assets/{vite.svg,javascript.svg,hero.png}`, `public/icons.svg` | Removed from active viewer | Starter or unused assets absent from the active HTML, import graph and generator references. |
| `EKAN.PNG` and engineering report/browser evidence | `media/branding/` and `docs/engineering/` | Branding, reports, screenshots and warnings stay available. |
| Python and JS generation tools, browser checks | `scripts/engineering/`, module `tools/`, `tests/` | Updated absolute/module-relative paths and moved test output to ignored artifacts. |
| Superseded React `src/components/`, `src/data/`, `src/lib/` | Removed from recovered active source | No references from the production entry point or CSS. Recover from the source recovery commit or the working-tree archive. |
| Original website `node_modules`, local `dist`, and caches | Excluded from recovered source | Reinstall from lockfiles. The production build still exists as the exact separate snapshot. |

## Directory shape

Before, the canonical viewer occupied the repository root alongside `public/`, `engineering/`, `scripts/`, `docs/`, and `backups/`. The production site occupied the other repository's root.

After, both apps live under `apps/`, including the frozen deployment and editable production source. Supplier, mechanical and electronics work sits under `hardware/`. Canonical engineering data is under `packages/`, and stage, generator, test, media and documentation files have dedicated locations. Future mobile and firmware destinations contain scope notes only.


## Size

The original canonical and static committed trees contain 124,935,123 and 41,023,202 bytes respectively, counting the LFS pointer. The consolidated tracked working tree contains about 122.5 MB before LFS hydration and about 265 MB with the original Pi STEP materialized. These counts exclude ignored dependencies, build products and artifacts.

The remote backup clones contain approximately 81.1 MiB and 29.6 MiB of packed Git objects. Their combined packs provide a rough upper estimate for the merged full-transfer clone because exact duplicate Git blobs may be reused. The Pi STEP needed for a hydrated current clone is 142,473,529 bytes. Backups include a second 139,526,628-byte historical LFS object. Removing active paths does not prune the original history.
