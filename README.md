# EKAN

**Making the next step possible.**

Assistive mobility for Parkinson’s, by Team Ellipsis.

[Visit the website](https://ellipsis-ekan.vercel.app/) · [Watch The Doorway](https://ellipsis-ekan.vercel.app/problem)

![EKAN cane rendered from the current virtual assembly](media/product/hero.webp)

EKAN explores how an assistive cane, a foot-worn motion sensor, and a reused Android phone could support people living with Parkinson’s. The project is at the virtual engineering stage. Its sensing, cueing, and alerts are proposed capabilities.

## When the next step won’t come

Freezing of gait can make starting a stride, turning, or crossing a doorway unexpectedly difficult. *The Doorway* follows one everyday trip to the kitchen.

[![Watch The Doorway, a film about freezing of gait](apps/website/deployment/media/the-doorway-poster.jpg)](https://ellipsis-ekan.vercel.app/problem)

## A cane that understands more

- **Personalized cueing** explores a line to step over, a beat to follow, or a tap in the hand.
- **Wearable sensing** combines foot motion with the phone’s motion data.
- **Fall assistance** explores local alerts and caregiver notification after a suspected fall.
- **Gait insights** summarize walking rhythm, pauses, and cue use.
- **Freezing prediction** investigates movement patterns that may precede an episode.
- **Context awareness** explores cue choices for situations such as doorways and obstacles.

## Designed to work together

The phone interprets context and motion, the cane delivers cues and handles button input, and the footstrap reports movement. The proposed devices communicate over Bluetooth Low Energy.

![Architecture diagram showing the phone’s BLE links to the cane and footstrap](media/product/architecture.svg)

## Inside EKAN

![Animated exploded view of the current EKAN cane](media/product/exploded-view.gif)

The cane and footstrap each use an ESP32-C3 SuperMini. The footstrap adds an MPU6050, and the cane carries a line laser, buzzer, and vibration motor. The **₹1,040 electronics target** assumes a reused phone and power bank and excludes mechanical and integration costs. [Component inventory](hardware/electronics/bom/components.json) · [Cane circuit preview](media/product/cane-electronics.webp) · [Footstrap render](media/product/footstrap.webp)

## Building towards a physical prototype

**Virtual design** → Electrical verification → Firmware → Bench testing → Android integration → Physical prototype → Evaluation

The virtual prototype uses Blender and OpenCascade for CAD and React, TypeScript, Vite, and Three.js for the website and engineering explorer. Android and ESP32 firmware are planned.

## Getting started

Use Node.js 22 and npm to run the website. The engineering explorer is at `http://localhost:5173/engineering`.

```sh
npm run setup:web
npm run dev:web
```

[Architecture](docs/ARCHITECTURE.md) · [Development](docs/DEVELOPMENT.md) · [Deployment](docs/DEPLOYMENT.md) · [Website](apps/website/README.md) · [Hardware](hardware/README.md) · [Android](apps/mobile/README.md) · [Firmware](firmware/README.md) · [Contributing](CONTRIBUTING.md)

## Team

| Member | Responsibility |
| --- | --- |
| Krishna V. Barot | Product and user experience |
| Chirag Bhatia | CAD and interactive prototype |
| Areen Chauhan | Electronics and systems design |
| Subham Roy | Sensing and software design |

## Limitations

EKAN is an experimental design and lacks clinical validation. Handset selection and mounting, component ratings, pin assignments, physical fit, and bench verification remain open.
