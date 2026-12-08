# EKAN engineering integration

Status: **virtual engineering proposal, not a verified electrical or mechanical release**.

The original website and assets have been preserved in the archived `backups/ekan-before-engineering-20261127.tar.gz` at the original canonical head. No original `.blend` was supplied. `hardware/cad/assemblies/EKAN-original-import.blend` is an untouched Blender import of the original GLB, not the unavailable authoring scene. Existing uncommitted source changes were included in the archive. Source STEP files and `hardware/cad/exports/EKAN.glb` remain untouched by this integration.

The new Blender master is reconstructed from the original external structure and supplied detailed electronic CAD. It contains proposed new carriers, serviceable housings, a separate ankle assembly, electrical metadata and an explosion animation. It must not be mistaken for a production CAD drawing or a fabrication-ready PCB design.

## Geometry and identity

`hardware/cad/cad-inventory.json` measures source STEP geometry in millimetres. Those electronics are installed at 1:1 metric scale, with rotations and translations only. The previous viewer stretched components into illustrative envelopes; that path is available in `src/legacy-main.js` at the original canonical head and no longer used by the entry point.

The original cane is approximately 4.2 illustrative units tall. The working calibration is **0.22 metres per source unit**, giving approximately 0.9 m overall height. It preserves the original proportions and does not enlarge the cane to fit boards. A dimensioned mechanical reference is still needed to establish real shaft diameter, wall thickness, grip size, fit and structural suitability. The old TP4056, MT3608, single cell, decorative wire meshes and C3 controller are archived in the original scene. They are excluded from the new cane architecture; the detailed C3 CAD is used in the ankle assembly.

The GOOUUU S3 source is not proof of an Espressif DevKitC-1 header map. The filename indicates N16R8, but an internal mesh is named ESP32-S3-WROOM-2 and the header meshes are 21-position rows. Confirm the actual module marking and header continuity. Its measured envelope is approximately 28.0 × 67.9 × 13.5 mm. RAM capacity on the Pi and Wide versus standard lens on the camera cannot be established from filenames or visual geometry. The current Pi 5 4GB and Camera Module 3 Wide labels are explicit procurement targets.

The Blender master retains all 3,489 tessellated Pi solids and separate source meshes. The web export joins by component and material, reduces the densest Pi mesh groups, and applies 16-bit position quantization and Meshopt compression. The exported GLB is 17.8 MiB. Enclosures and carrier geometry created in this integration are proposed custom CAD. They are not presented as supplied, manufactured electronic modules. Small IC/package shapes on those carriers do not establish a completed PCB layout.

## Architecture and power distribution

- Main cane: ESP32-S3 N16R8 target, rigid cane IMU, VL53L5CX, buttons and three low-side actuator drivers. Immediate local cueing is assigned to this controller independently of Pi availability; firmware is not supplied.
- AI enclosure: Pi 5 4GB target, microSD storage and CSI camera. No phone, display, AI HAT, cellular modem, GNSS or decorative active cooler is installed.
- Ankle: C3 SuperMini, second instance of the supplied detailed GY-521, protected 1S LiPo target, charger, power switch and buck-boost regulator. Its only link to the cane is BLE. Grounds are independent.

The original TP4056/MT3608/single-cell chain has no documented basis for supplying the Pi. It is not reused for that purpose. The detailed existing powerbank model is retained as a **mechanical asset with unknown electrical ratings**. Target outputs are a Pi branch capable of stable 5V/5A and a separate auxiliary 5V/1A branch, including simultaneous output capability. A generic high-wattage bank is not automatically capable of USB-C PD at 5V/5A. A suitable cable, PD negotiation, connector, switch and overcurrent design are required. The model does not establish that the existing bank meets those targets.

Pi supply is represented through USB-C, not an unprotected GPIO feed. Pi eFuse/switch and auxiliary fuse/switch nodes are functional design blocks with procurement and implementation pending. Wire-size targets are 20 AWG for the Pi feed, 24 AWG auxiliary and 28 AWG short sensor branches, subject to connector compatibility, length, insulation and measured voltage drop. Logical ground distribution is common across cane circuits; physical high-current returns and USB-C shield treatment require a real layout review.

Sensor rail is proposed at 3.3V. GY-521 regulator dropout and existing pull-ups must be inspected before using its VCC terminal at 3.3V. The Aliexpress ToF breakout supply and I/O rails are unknown. A bare-chip datasheet is not evidence of breakout compatibility. The 3.0V motor rail is conditional on the actual motor's rating. Laser and buzzer supply voltage/current are unqualified; laser operation must remain disabled until electrical and optical qualification.

Each actuator is behind an AO3400A low-side MOSFET, with 100Ω gate resistance and 100kΩ gate pull-down. Motor and buzzer have flyback diodes with cathode at the positive load supply. The laser module requires its own suitable current limiting / internal driver; a MOSFET is not a laser-diode current regulator. Gate, current and thermal calculations remain required.

The ankle concept uses a protected 1S 500mAh cell envelope, MCP73831 charger at 100mA target (10kΩ RPROG) and TPS63031 buck-boost to 3.3V. System power must be switched OFF during charging because this proposed MCP73831 carrier has no validated load-sharing design. Charger and regulator nodes abstract their reference-design passives and are not fabrication schematics. Cell charge/discharge ratings, protection, transient current margin, USB backfeed prevention and wearer comfort need verification. A 1A converter switch rating must not be read as 1A guaranteed 3.3V output.

## Pin assignments and wiring

`packages/engineering-data/netlist.json` is the shared interconnect source used for generated Blender routes, circuit diagram, component panels, feature membership and electrical validation. Rebuild the geometry after changing the netlist; `electrical-validation.json` stores the netlist hash for traceability. Changing logical endpoints cannot produce a physical route until both endpoint positions exist.

| Function | Proposed S3 GPIO | Destination |
| --- | --- | --- |
| Cane SDA / SCL | 8 / 9 | GY-521 and ToF shared I2C |
| ToF / cane IMU interrupt | 4 / 5 | Sensor interrupts |
| Laser / buzzer / haptic control | 6 / 7 / 10 | Gate resistors, not actuator loads |
| Manual / SOS input | 11 / 12 | Active-low buttons, external pull-ups |
| UART TX | 16 | Pi GPIO15 RXD, physical pin 10 |
| UART RX | 17 | Pi GPIO14 TXD, physical pin 8 |

Pi and S3 use 3.3V UART logic with common cane ground. Configure S3 UART matrix routing explicitly; GPIO16 is not assumed to be a default UART TX. Pi 5's default debug UART is distinct from the 40-pin header UART. Enable the appropriate Pi 5 header UART overlay (`uart0-pi5`, verify installed OS overlay help) and remove the serial console from the chosen port. Confirm the device node and loopback before connecting devices. Do not connect a 5V TTL serial adapter.

C3 GPIO4/5 are the intended ankle SDA/SCL, GPIO6 optional interrupt. The variant, board orientation, shared JTAG functions and USB/external-power backfeed behavior require verification. Avoid treating a generic SuperMini illustration as a verified board schematic.

Cane I2C pull-up targets are 2.2kΩ, ankle targets 4.7kΩ, both conditional on board resistors and bus capacitance. ToF interrupt and LPn use proposed 47kΩ pull-ups; its active-high I2C reset uses a 47kΩ pull-down. All pull-ups must terminate at the correct I/O voltage. The two IMUs are on separate physical buses, both with AD0 low / intended address 0x68. ToF address is intended as 0x29 in 7-bit notation.

### Terminal truth and routing status

Pi ground, TX and RX are mapped to header positions 6, 8 and 10 by matching the documented Pi numbering to the STEP solids. The clone ends of the UART remain unresolved. Other supplier CAD includes unlabelled or ambiguous contacts. No continuity test or schematic for the actual clone boards is available; the user confirmed that exact board pinouts and bank ratings are unavailable. The pipeline therefore records candidate contact geometry without assigning it electrical identities. **Connections to unmapped imported terminals are retained in the netlist but withheld from the physical harness.** No cable endpoint is snapped to an arbitrary PCB surface or silently assigned a pin identity.

The motor and laser CAD include identifiable colored lead geometry, which can generate provisional routes without verifying actuator ratings. Custom proposed lands also have named coordinates and can generate provisional physical routes. They are not supplier-verified pads, collision-cleared cables or a completed carrier PCB. `routing.json` enumerates every net branch, with either an explicit path or a blocking reason. The circuit presents all logical connections, including those lacking a physical route. This deliberate limitation means the requested fully corrected, verified physical harness is not yet delivered.

The camera CSI ribbon is a connector contact group. It calls for a 22-pin 0.5 mm Pi 5 to 15-pin 1 mm Camera Module cable. The supplied Pi CAD has two apparent FPC connector models with 1 mm spacing between adjacent modeled contacts. This differs from the [documented Pi 5 mini CSI/DSI port](https://www.raspberrypi.com/documentation/computers/sbcs.html). Confirm updated connector geometry, contact orientation and bend clearance before adding a physical ribbon. MicroSD is modeled as a slot contact group and proposed card envelope.

Wire color conventions: red positive supply, black ground, yellow SDA, blue SCL, green GPIO/driver, orange UART/interrupt. Harnesses are hidden during explosion with an explicit disconnection notice. They never stretch between exploded boards. Cane and ankle physical harnesses are separate.

## Mechanical checks and limitations

`mechanical-validation.json` reports conservative axis-aligned overlap candidates and enclosure envelope checks. These are computational findings, not an assertion of collision-free fit. AABB overlap can include empty space in concave components; a clean AABB result does not establish screw-hole, plug, ribbon, thermal, optical or structural clearance.

New Pi enclosure is ventilated without an active fan. The camera has an open bezel. Pi workload, temperature and throttling remain untested, so passive operation is not claimed adequate. Camera field-of-view guides are illustrative and move with the tilt control. Exact lens identity, optical axis, protective-window crosstalk and ToF aperture alignment still require calibration. The cane must be checked through its full motion range, not only in an upright rendered pose.

Powerbank selection, attachment, mass distribution, removable strap comfort, cable access and enclosure fastening require review against actual components. New housings are clamped concepts; no load-bearing shaft drilling is introduced. No mechanical load analysis or human use trial is provided.

The current geometric check found one Pi-to-microSD envelope overlap. The proposed card and slot placement need review against the underside of the actual board. Four component-sized housing envelopes pass their dimension comparisons, which leaves mount positions and cable access to check.

## Validation results

- The Blender master reopened with 65 assembly roots. It matches the manifest at frames 1 and 100 and its embedded netlist hash matches the released JSON.
- The electrical data passed 15 automated consistency checks across 43 components and 36 nets. The routing report lists 46 proposed branches with rendered geometry and 43 branches awaiting physical mapping.
- The production build passed. Chromium checked the viewer, circuit-to-3D selection, explosion states, ankle mode, six feature views and mobile layout without console errors or failed requests. See `docs/browser-validation.json`.

## Feature claims

The six interactive explanations trace intended hardware relationships only. They do not run deployed gait analytics, a trained freezing model, fall detection or clinical inference. No patient data or fabricated performance charts are shown. Suspected-fall alerts require confirmation/cancel logic, Wi-Fi and an available backend. Offline operation retains a local alarm and queued event in the intended architecture; this is not implemented firmware and not guaranteed delivery. Vision assistance is experimental and must not be described as validated safe navigation.

## Authoritative references consulted

- [Raspberry Pi computer hardware and power](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html)
- [Raspberry Pi UART configuration](https://www.raspberrypi.com/documentation/computers/configuration.html)
- [Raspberry Pi Camera Module 3](https://www.raspberrypi.com/products/camera-module-3/)
- [Camera hardware and dimensions](https://www.raspberrypi.com/documentation/accessories/camera.html)
- [Espressif ESP32-S3 DevKitC-1 reference pinout](https://documentation.espressif.com/esp-dev-kits/en/latest/esp32s3/esp32-s3-devkitc-1/user_guide_v1.0.html) — reference only; not proof of GOOUUU clone mapping
- [TDK / InvenSense MPU-6000/6050 product specification](https://product.tdk.com/system/files/dam/doc/product/sensor/mortion-inertial/imu/data_sheet/mpu-6000-datasheet1.pdf) — bare IC, not a GY-521 schematic
- [ST VL53L5CX datasheet](https://www.st.com/resource/en/datasheet/vl53l5cx.pdf) — bare IC, not the Aliexpress breakout
- [AOS AO3400A datasheet](https://www.aosmd.com/sites/default/files/res/datasheets/AO3400A.pdf)
- [Microchip MCP73831 datasheet](https://www.microchip.com/content/dam/mchp/documents/APID/ProductDocuments/DataSheets/MCP73831-Family-Data-Sheet-DS20001984H.pdf)
- [TI TPS63031 datasheet](https://www.ti.com/lit/ds/symlink/tps63031.pdf)

These references support design targets. They do not certify the supplied third-party models, clone boards, batteries or wiring.
