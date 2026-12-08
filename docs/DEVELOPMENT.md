# Development

Use Git and install tools for the module you are working on.

| Work | Tools |
| --- | --- |
| Product and content | Browser, Git, and Node.js 22 for local previews |
| Website | Node.js 22, npm, and Chrome with WebGL for browser tests |
| CAD | Blender, Python 3, and Node.js 22 |
| Electronics | CAD and circuit design tools for the proposed hardware |
| Android and firmware | Planned modules with setup deferred until implementation |

## Website and regression tests

```sh
npm run setup:web
npm run build:web
npm --prefix apps/website/source run preview -- --host 127.0.0.1 --port 5191 --strictPort
```

In another shell run `npm run test:web`. Tests use `/usr/bin/google-chrome` by default. Set `CHROME_PATH` to use a different compatible browser. Screenshots and test outputs go to the ignored `.artifacts/` directory.

For the frozen release, run `PORT=5192 npm run snapshot:serve` and then `npm run test:production -- http://127.0.0.1:5192 .artifacts/production`.

## Engineering

```sh
npm run setup:engineering
npm run engineering:prepare
npm run engineering:stl
npm run engineering:generate
npm run check
```

Prepare CAD when STEP files change. The STL export covers the four current mesh deliverables. Generate after changes to the inventory, circuit definitions, or assembly source. Review regenerated files before committing. The validator checks schema, identities, price totals, BLE separation, geometry references, routing states, and source hashes. The repository check also verifies the protected deployment and local asset links.

The three GitHub Actions definitions are in [.github/workflow-candidates](../.github/workflow-candidates/). To activate them, move the files into `.github/workflows/` using an authorized GitHub session with workflow write access. The workflows run checks and publish test evidence only.
