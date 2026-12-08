# Firmware

The proposed ESP32-C3 firmware has two targets. [Cane](cane/README.md) would control cues, manual controls, and local safety behavior. [Footstrap](footstrap/README.md) would sample, timestamp, and stream foot motion. [Shared](shared/README.md) tracks their common interface responsibilities. Define BLE service IDs, message formats, timeout behavior, and error handling before integration. Pin assignments and board configuration depend on hardware verification. [System architecture](../docs/ARCHITECTURE.md)
