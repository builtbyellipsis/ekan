# Website

[Source](source/) contains the React, TypeScript, Vite, and Three.js website. Home, Problem, Features, Inside Ekan, Roadmap, and Team share the same app. Development `/engineering` opens Inside Ekan directly. It includes component selection, cane and footstrap models, exploded views, circuit terminals linked to parts, BLE links, and a BOM.

```sh
npm run setup:web
npm run dev:web
```

[Staging](../../scripts/stage-assets.mjs) reads the current [engineering package](../../packages/engineering-data/README.md) and shared media from the protected snapshot. Build output and staging are ignored. The snapshot remains a separate release during the [deployment migration](../../docs/DEPLOYMENT.md). See [development](../../docs/DEVELOPMENT.md) for the local build and browser tests.
