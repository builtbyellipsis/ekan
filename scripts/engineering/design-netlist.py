"""Generate EKAN's proposed logical interconnect. Pin names describe unassigned roles."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "packages/engineering-data"
components, nets = {}, []


def component(identifier, name, zone, purpose, terminals="", asset=None, **extra):
    components[identifier] = {
        "id": identifier, "name": name, "zone": zone, "purpose": purpose,
        "asset": asset, "pins": {
            name: {"voltage": None, "kind": kind, "physical": None}
            for name, kind in (token.split(":") for token in terminals.split())
        }, **extra,
    }


def net(identifier, category, endpoints, note):
    nets.append({
        "id": identifier, "category": category, "voltage": None,
        "endpoints": [{"component": item, "terminal": pin} for item, pin in endpoints],
        "notes": note, "status": "proposed",
    })


component("smartphone", "Reused Android smartphone", "wireless",
          "Proposed host for camera context, phone IMU, analysis, storage and caregiver connectivity. Handset and mount selection are deferred.",
          virtualOnly=True, interfaces=["BLE"])
component("cane_mcu", "Cane ESP32-C3 SuperMini", "control",
          "Receives cue commands and handles local buttons and cue outputs. Allocate GPIO after board selection and boot/USB review.",
          "SUPPLY:power_in GND:ground LASER:output HAPTIC:output BUZZER:output CUE:input SOS:input", "c3")
component("strap_mcu", "Footstrap ESP32-C3 SuperMini", "strap",
          "Reads the foot IMU and sends timestamped samples to the phone. GPIO and pull-up compatibility require verification.",
          "SUPPLY:power_in GND:ground SDA:signal SCL:output", "c3")
component("strap_imu", "Footstrap MPU6050 breakout", "strap",
          "Provides foot acceleration and angular rate. Confirm the actual breakout supply and I²C levels.",
          "SUPPLY:power_in GND:ground SDA:signal SCL:input", "imu")
component("cane_power", "Reused power bank", "power",
          "Independent cane supply. Confirm actual output, protection and load behavior.",
          "OUT:power_out GND:ground", "power")
component("cane_protection", "Cane input protection and regulation", "power",
          "Proposed input switching, protection and controller supply. Exact topology and ratings require bench review.",
          "IN:power_in MCU_OUT:power_out GND:ground")
component("cue_supply", "Cue supply stage", "power",
          "Proposed supply stage with independently qualified actuator outputs.",
          "IN:power_in LASER:power_out HAPTIC:power_out BUZZER:power_out GND:ground")
component("strap_battery", "Protected footstrap LiPo", "strap",
          "Independent battery. CAD envelope is provisional. Verify cell, charging and protection requirements.",
          "PLUS:power_out MINUS:ground")
component("strap_charger", "Footstrap charge and protection stage", "strap",
          "Proposed charge stage. Verify charger and cell compatibility and charge/use isolation.",
          "IN:power_in BAT:power_out GND:ground")
component("strap_reg", "Footstrap regulated supply", "strap",
          "Proposed regulator. Verify mode, current margin, allowable input and behavior across battery discharge.",
          "IN:power_in OUT:power_out GND:ground")
component("strap_switch", "Footstrap power switch", "strap", "Proposed wear-mode isolation switch.",
          "IN:power_in OUT:power_out")
component("charge_port", "Footstrap charging input", "strap", "Charge-only input. Verify electrical and enclosure details.",
          "OUT:power_out GND:ground")

for identifier, label, output, asset, zone in [
    ("laser", "Line projector", "LASER", "laser", "control"),
    ("haptic_motor", "Coin vibration motor", "HAPTIC", "motor", "handle"),
    ("buzzer", "Active buzzer", "BUZZER", "buzzer", "control"),
]:
    component(identifier, label, zone,
              "Proposed local cue actuator. Supply, current and actuator suitability remain unverified.",
              "PLUS:power_in MINUS:load_return", asset)
    driver = "driver_" + identifier
    component(driver, label + " switch stage", "control",
              "Conceptual low-side switching with gate conditioning and default-off behavior. Select switch and passives after load qualification.",
              "CONTROL:input LOAD:load_return GND:ground")
    net(identifier + "_control", "gpio", [("cane_mcu", output), (driver, "CONTROL")],
        "Logical GPIO role. Assign a compatible non-conflicting physical pin after board review.")
    rail = [("cue_supply", output), (identifier, "PLUS")]
    load = [(driver, "LOAD"), (identifier, "MINUS")]
    if identifier == "haptic_motor":
        component("motor_protection", "Motor inductive protection", "control",
                  "Proposed protection across the motor load. Choose and validate topology against selected motor and switching stage.",
                  "SUPPLY:passive RETURN:passive")
        rail.append(("motor_protection", "SUPPLY"))
        load.append(("motor_protection", "RETURN"))
    net(identifier + "_supply", "power", rail, "Electrical rating pending. Keep projector disabled until optical and electrical qualification.")
    net(identifier + "_return", "driver", load, "Proposed switched return. Confirm actual load and polarity.")

for identifier, name, pin in [("cue_button", "Manual cue button", "CUE"), ("sos_button", "SOS / cancel button", "SOS")]:
    component(identifier, name, "handle", "Momentary local input. Pull state and debounce require validation.",
              "SIGNAL:signal GND:ground")
    net(identifier + "_input", "gpio", [("cane_mcu", pin), (identifier, "SIGNAL")],
        "Proposed active-low button. Define bias and verify GPIO boot behavior.")

net("cane_bank_input", "power", [("cane_power", "OUT"), ("cane_protection", "IN"), ("cue_supply", "IN")],
    "Verify bank output, independent branch protection and shared load margin.")
net("cane_controller_supply", "power", [("cane_protection", "MCU_OUT"), ("cane_mcu", "SUPPLY")],
    "Supply input and regulation pending actual SuperMini board identification.")
net("strap_cell", "power", [("strap_battery", "PLUS"), ("strap_charger", "BAT"), ("strap_switch", "IN")],
    "Protected battery and compatible charge stage required.")
net("strap_switched_input", "power", [("strap_switch", "OUT"), ("strap_reg", "IN")], "Verify charge and use isolation.")
net("strap_sensor_supply", "power", [("strap_reg", "OUT"), ("strap_mcu", "SUPPLY"), ("strap_imu", "SUPPLY")],
    "Confirm acceptable board inputs and I²C logic levels.")
net("strap_charge_input", "power", [("charge_port", "OUT"), ("strap_charger", "IN")], "Charge-only input.")
for signal in ("SDA", "SCL"):
    net("strap_" + signal.lower(), "i2c_" + signal.lower(), [("strap_mcu", signal), ("strap_imu", signal)],
        "Verify breakout pull-ups, bus timing and physical pin allocation.")
for strap in (False, True):
    endpoints = [(identifier, name) for identifier, part in components.items()
                 if (part["zone"] == "strap") == strap
                 for name, pin in part["pins"].items() if pin["kind"] == "ground"]
    net("strap_ground" if strap else "cane_ground", "ground", endpoints, "Independent local ground domain.")

features = [
    ("Personalized cueing", ["smartphone", "cane_mcu", "laser", "haptic_motor", "buzzer"], "Explore phone-selected visual, tactile and audible cues, with a local manual input."),
    ("Cane and footstrap sensing", ["smartphone", "strap_mcu", "strap_imu"], "Explore synchronizing phone and foot motion over BLE."),
    ("Fall assistance", ["smartphone", "cane_mcu", "buzzer", "sos_button"], "Investigate alerts, local cancellation and caregiver notification. Delivery is unverified."),
    ("Gait insights", ["smartphone", "strap_mcu", "strap_imu"], "Investigate summaries of walking rhythm, pauses and cue use on the phone."),
    ("Freezing prediction", ["smartphone", "strap_imu", "cane_mcu", "haptic_motor"], "Investigate motion patterns and earlier cues. There is no trained or validated model."),
    ("Context awareness", ["smartphone", "cane_mcu", "laser", "haptic_motor"], "Explore phone camera context at thresholds and around obstacles. Navigation safety is unverified."),
]
data = dict(
    schemaVersion=2, units="millimeter", status="virtual engineering proposal", components=components, nets=nets,
    wireless=[
        dict(id="strap_telemetry", source="strap_mcu", destination="smartphone", protocol="BLE", physicalWire=False, purpose="Timestamped foot motion"),
        dict(id="cue_commands", source="smartphone", destination="cane_mcu", protocol="BLE", physicalWire=False, purpose="Cue command and local event exchange"),
    ],
    features=[dict(id=i, name=name, components=parts, description=description) for i, (name, parts, description) in enumerate(features, 1)],
    colors=dict(power="#ed655e", ground="#20232a", i2c_sda="#e3c75d", i2c_scl="#659eea", gpio="#79bd9c", driver="#79bd9c"),
    releaseBlockers=[
        "Select handset and measure envelope, camera visibility, mount retention and load balance.",
        "Identify both SuperMini boards and verify pin assignments, boot behavior, USB backfeed and I²C levels.",
        "Verify supply, charging, cell protection, switch parts and actual current requirements.",
        "Keep laser disabled pending electrical and optical safety assessment.",
        "Confirm wiring clearance, mechanical loads and enclosure fit before fabrication.",
        "Firmware, Android integration, assistive performance and clinical outcomes remain unvalidated.",
    ],
)
(OUT / "netlist.json").write_text(json.dumps(data, indent=2) + "\n")
bom = json.loads((ROOT / "hardware/electronics/bom/components.json").read_text())
(OUT / "prices.json").write_text(json.dumps(bom, indent=2) + "\n")
print(f"{len(components)} logical components, {len(nets)} nets, 2 wireless links")
