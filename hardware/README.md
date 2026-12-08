# Hardware

The cane uses an ESP32-C3 SuperMini, line laser, coin vibration motor, active buzzer, cue and SOS/cancel buttons, and a reused power bank. The footstrap uses a second ESP32-C3 SuperMini, one MPU6050, a protected LiPo, and proposed charging and regulation. A reused Android phone exchanges data over BLE. Handset and mount dimensions are deferred.

| Source | Purpose |
| --- | --- |
| [Inventory](electronics/bom/components.json) | Canonical quantities, planning prices, and component IDs |
| [Cane](electronics/cane/README.md) and [footstrap](electronics/footstrap/README.md) | Electrical design intent and open checks |
| [CAD inventory](cad/cad-inventory.json) | Supplier STEP geometry and envelope data |
| [Blender assembly](cad/assemblies/ekan-assembly.blend) | Combined virtual cane and footstrap |
| [Engineering data](../packages/engineering-data/README.md) | Display model, netlist, BOM, routes, and validation |
| [Mechanical guide](mechanical/README.md) | Fit, packaging, and qualification |

The ₹1,040 target is a planning estimate for electronics. The design records proposed endpoint and routing relationships. Verify the exact boards, power rails, GPIO assignments, driver ratings, optical classification, charger, fit, and mounting before bench or human-use testing. [Generation and checks](../docs/DEVELOPMENT.md)
