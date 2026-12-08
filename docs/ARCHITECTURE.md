# Architecture

The proposed system comprises three independently powered devices. The Android phone uses its own camera, IMU, battery, and network connection. The cane uses a reused power bank and an ESP32-C3 for buttons and visual, auditory, and tactile cues. The footstrap uses its own ESP32-C3, an MPU6050 on I²C, and a protected LiPo with proposed charging and regulation.

| Link | Proposed data |
| --- | --- |
| Footstrap → phone via BLE | Timestamped foot motion |
| Phone ↔ cane via BLE | Cue commands, local events, and device status |
| Phone → caregiver channel | Proposed alerts after a local user flow and delivery rules are implemented |

The phone and footstrap supply complementary motion data. Phone-side processing would combine these signals with context before selecting a cue. App permissions, synchronization, message formats, reconnect behavior, and confirmation flows remain design work. The phone has no wired links to either microcontroller.

[Component inventory](../hardware/electronics/bom/components.json) holds quantities and planning costs. [Netlist generation](../scripts/engineering/design-netlist.py) defines the electrical design intent. Supplier CAD and the retained cane structure feed the [Blender generator](../scripts/engineering/build-engineering.py). [Engineering data](../packages/engineering-data/README.md) feeds the React explorer and its circuit selections, exploded positions, and BOM. [Development](DEVELOPMENT.md) covers generation and validation.
