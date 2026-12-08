# Android app

The Android app is planned. A reused phone would act as the BLE central, align footstrap telemetry with on-device IMU samples, and use optional camera context to select cue commands. The app would also host user controls, gait summaries, and an opt-in caregiver flow.

Design for Bluetooth permission differences across Android versions, optional camera permission, background sensing limits, and clear control of alert delivery and data retention. Select the supported Android versions and define BLE interfaces with firmware contributors before implementation. [System architecture](../../docs/ARCHITECTURE.md)
