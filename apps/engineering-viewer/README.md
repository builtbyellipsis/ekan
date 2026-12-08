# EKAN engineering explorer

Interactive Three.js engineering teardown using the original cane structure and supplied detailed electronics CAD. Includes independent cane/ankle modes, exploded assembly, shell transparency, component information, proposed physical wiring, a shared-netlist circuit diagram and six explanatory hardware flows.

**Current status:** a virtual engineering proposal. Clone-board pad identities, complete physical harness routing, power-bank capacity, several fit/clearance details and hardware qualification remain unresolved. See [the engineering report](../../docs/engineering/ENGINEERING_REPORT.md). This is not a manufacturing release or clinically validated medical device.

## Run locally

Requires Node.js 20+ and npm. Install Git LFS before cloning if you plan to regenerate the Raspberry Pi CAD from its source STEP file.

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

Open the URL printed by Vite. Use the cane/ankle tabs to inspect each assembly independently. Drag to rotate, scroll to zoom and right-drag to pan. Select a component from the list or click its mesh. The explosion slider interpolates from the saved assembled coordinates; wiring hides during explosion to represent disconnected harnesses. Circuit terminals link back to the 3D components. Feature flow animation is illustrative, not sensor output.

```sh
npm run build
npm run preview -- --host 0.0.0.0
```

Production output excludes supplier STEP files, CAD intermediates and backups. Detailed GLB and JSON reports are copied into `dist/engineering`.

## Engineering source

- `hardware/cad/assemblies/EKAN-engineering.blend` — master with original CAD detail, proposed installation, netlist text block, wire curves and frame 1–100 explosion.
- `packages/engineering-data/EKAN-engineering.glb` — optimized export with stable component IDs and transforms.
- `packages/engineering-data/netlist.json` — logical electrical interconnect, pin metadata, feature memberships and unresolved identities.
- `packages/engineering-data/routing.json` — physical route coordinates or explicit unmapped-terminal blockers for every branch.
- `packages/engineering-data/assembly.json` — assembled positions and explosion vectors, in metres, Y up.
- `hardware/cad/cad-inventory.json` — measured source STEP envelopes and triangle counts, millimetres.
- `packages/engineering-data/electrical-validation.json` — logical checks, netlist hash and physical routing blockers.
- `packages/engineering-data/mechanical-validation.json` — conservative AABB overlaps, envelope checks and limitations.
- `docs/engineering/browser-validation.json` — browser smoke-check results and screenshots alongside it.
- `backups/ekan-before-engineering-20261127.tar.gz` at the original canonical head, archived outside the active tree — pre-integration source snapshot, including pre-existing edits.
- `hardware/cad/assemblies/EKAN-original-import.blend` — unchanged GLB import; original Blender authoring source was unavailable.

## Rebuild assets

Blender 5+ is required. STEP conversion uses the OpenCascade WebAssembly importer from the locked npm package. The Pi STEP is large and conversion may take substantial time. CAD originals are always retained.

```sh
npm run cad:prepare
npm run engineering:netlist
npm run engineering:build
npm run engineering:validate -- --write
npm run build
```

For faster native conversion of the large Pi source, use an isolated Python environment:

```sh
python3 -m venv .venv-cad
.venv-cad/bin/pip install -r ../../hardware/cad/requirements-cad.txt
.venv-cad/bin/python ../../scripts/engineering/prepare-pi-native.py
```

Run this after converting the other assets, or use the subset command below to avoid the slower WASM Pi conversion.

To convert a subset, run `node tools/prepare-cad.mjs imu c3` (supported keys: motor, c3, tof, imu, laser, s3, camera, pi, power, buzzer). The Blender builder consumes compressed CAD intermediates from `hardware/cad/tessellation`. It never stretches electronics to fit. It applies a documented, provisional 0.22 m/source-unit calibration to the illustrative cane.

To edit electrical connectivity, update `scripts/engineering/design-netlist.py` and regenerate. Then rebuild Blender and web assets so that terminal routes, metadata and embedded netlist stay in sync. Imported contacts intentionally remain unmapped until pin-to-pad identity is verified. Proposed custom carrier pad positions are editable in `scripts/engineering/build-engineering.py`. Do not assign an unknown supplier contact merely to make a wire visible. A changed netlist requires a rebuild, validation and mechanical review.

In Blender, the `EngineeringDatum` root maps interop Y-up coordinates to conventional Blender Z-up. Frame 1 is assembled, frame 100 exploded. Web export shares the same component IDs, base positions and offsets; the website owns animation interpolation. The master retains source mesh separation. The web export joins geometry by component and material, reduces the densest Pi mesh groups, and applies 16-bit position quantization and Meshopt compression. Wire curves become meshes and retain their net and route IDs.

## Checks

```sh
npm run engineering:validate
npm run test:browser
```

The browser test uses Playwright and a local Chrome installation (`CHROME_PATH` overrides `/usr/bin/google-chrome`). Start the development server first. `EKAN_TEST_URL` overrides the default `http://127.0.0.1:5174/`.

Checks establish logical consistency, traceability and browser behavior. They do not establish verified supplier pinouts, safe power delivery, wire clearance, load-bearing suitability, thermal capability, reliable fall alerts or clinical freezing prediction. All such limits remain visible in the app and engineering report.
