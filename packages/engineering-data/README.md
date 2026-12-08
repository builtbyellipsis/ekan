# Engineering data

The development website consumes the single generated GLB and its companion JSON files. `assembly.json` identifies parts and exploded positions. `netlist.json`, `routing.json`, and `prices.json` describe logical connections, proposed physical paths, and derived pricing. Electrical and mechanical validation reports record automated checks and unresolved engineering gates.

Regenerate from [CAD](../../hardware/cad/), the [component inventory](../../hardware/electronics/bom/components.json), and [generator scripts](../../scripts/engineering/). Review changes using the [engineering checks](../../docs/DEVELOPMENT.md).
