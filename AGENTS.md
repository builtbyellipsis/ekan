# EKAN repository instructions

EKAN is an early-stage assistive mobility initiative for people living with Parkinson’s. The current design uses a reused Android phone for computation, camera, IMU, and connectivity, one ESP32-C3 in the cane, and one ESP32-C3 with an MPU6050 in the footstrap. The phone exchanges data over BLE. Android and firmware implementation are planned. The Raspberry Pi, ESP32-S3, separate camera, and VL53L5CX are superseded.

- Read [architecture](docs/ARCHITECTURE.md), [development](docs/DEVELOPMENT.md), and the relevant module guide before changing the design.
- Keep component IDs stable across inventory, netlist, CAD, validation, and the website.
- Edit generation inputs first and regenerate the shared outputs. Keep build and browser artifacts ignored.
- Treat the virtual electrical and mechanical checks as consistency checks. Record pending component specifications, geometry, and physical validation explicitly.
- Work on a dedicated branch, preserve shared history, and include relevant checks with review.
- Protect the public site. Read [deployment](docs/DEPLOYMENT.md) before modifying routing, hosting, or release configuration. Production changes require owner approval.
- For major overhauls, finish the guides after code, assets, and validation.
