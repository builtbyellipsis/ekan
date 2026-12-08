export type PartId =
  | '01'
  | '02'
  | '03'
  | '04'
  | '05'
  | '06'
  | '07'
  | '08'
  | '09'
  | '10'
  | '11'
  | '12'
  | '13'
  | '14'
  | '15'
  | '16'
  | 'buzzer'
  | 'wearable_sensor';

export type WireType = 'power' | 'data' | 'cue';

export interface EkanPart {
  id: PartId;
  glbAssemblyId: string | null; // '01'..'16' inside EKAN.glb, or null for virtual/conceptual parts
  name: string;
  category:
    | 'Cane & Enclosure'
    | 'Sensing'
    | 'Compute'
    | 'Cue Outputs'
    | 'Power'
    | 'Wearable';
  location: string;
  purpose: string;
  whyNeeded: string;
  qty: number;
  unitPriceUsd: number | null; // null => TBD
  source: string;
  relatedFeatures: string[];
  wireConnections: {
    type: WireType;
    pathLabel: string;
    carries: string;
  }[];
}

export interface ProblemCardData {
  id: 'freezing' | 'doorways' | 'falls' | 'changes';
  title: string;
  shortCaption: string;
  fullText: string;
  detailNote: string;
}

export interface FeatureCardData {
  id: string;
  title: string;
  status: string;
  addresses: string;
  whyNeeded: string;
  howEkanDoesIt: string;
  relatedParts: PartId[];
}

export interface MilestoneData {
  num: string;
  title: string;
  statusLabel: string;
  state: 'done' | 'current' | 'next' | 'planned' | 'future';
  achievedOrBuilt: string;
  verifyText: string;
  gateText: string;
  links?: { label: string; to: string }[];
}

export interface TeamMember {
  name: string;
  role: string;
  contribution: string;
}

export const PROBLEM_CARDS: ProblemCardData[] = [
  {
    id: 'freezing',
    title: 'Freezing of Gait',
    shortCaption: 'Intending to step while your feet briefly feel stuck in place.',
    fullText:
      'Freezing of gait is a sudden, brief episode where a person intends to walk forward but feels as though their feet are glued to the floor. External sensory cues—like a visible line to step over, a steady beat, or a gentle tap—can often help restart a stride.',
    detailNote:
      'Common triggers include starting to walk, turning in tight spaces, or approaching narrow passages.',
  },
  {
    id: 'doorways',
    title: 'Doorways & Obstacles',
    shortCaption: 'Why crossing a threshold and avoiding an object require different responses.',
    fullText:
      'Thresholds and narrow doorways frequently trigger hesitation or freezing, where a clear stepping line helps invite the next stride. By contrast, a chair leg, curb, or bag ahead in the walkway requires an alert to slow down or steer around rather than a cue to step forward.',
    detailNote:
      'EKAN treats doorways and path obstacles as distinct contexts rather than sending one generic warning.',
  },
  {
    id: 'falls',
    title: 'Falls',
    shortCaption: 'Reaching a trusted caregiver quickly after a suspected fall.',
    fullText:
      'Loss of balance during freezing episodes or turns can lead to a fall, especially when walking alone at home or outdoors. If a sudden impact and stillness are detected, a person may need a straightforward way to reach a caregiver without unlocking a phone.',
    detailNote:
      'An alert flow should always leave room to cancel a false alarm before notifying someone.',
  },
  {
    id: 'changes',
    title: 'Changes in Walking',
    shortCaption: 'Tracking shifts in rhythm, stride timing, and pauses across sessions.',
    fullText:
      'Mobility with Parkinson’s often varies across medication cycles, fatigue levels, and weeks. Observing trends in walking cadence, pause duration, and cue responses over time helps individuals and clinicians discuss what is changing between visits.',
    detailNote:
      'Summaries focus on clear session patterns rather than overwhelming raw motion numbers.',
  },
];

export const FEATURES_DATA: FeatureCardData[] = [
  {
    id: 'cue-selection',
    title: 'Adaptive & Personalized Multimodal Cue Selection',
    status: 'Modeled in CAD',
    addresses: 'Freezing of gait and step-initiation hesitation.',
    whyNeeded:
      'Different environments and users favor visual lines, rhythmic sound, or discrete vibration—and a static beat may not match the person’s current walking tempo.',
    howEkanDoesIt:
      'Selection chooses between a projected green line laser, audible buzzer tone, or 10mm grip vibration motor; Personalization stores user preferences; Adaptation adjusts rhythmic cue timing to match walking cadence.',
    relatedParts: ['15', 'buzzer', '05'],
  },
  {
    id: 'sensor-fusion',
    title: 'Wearable + Cane Sensor Fusion',
    status: 'Proposed',
    addresses: 'Distinguishing body stillness from normal cane movement.',
    whyNeeded:
      'A sensor on the cane alone moves when the arm shifts, while a body sensor alone misses ground contact. Aligning both streams adds context about what person and cane are doing together.',
    howEkanDoesIt:
      'Time-aligned IMU packets from the wearable clip and the cane’s MPU-6050 + FSR-402 grip sensor are compared in the ESP32 controller to identify intent to step, pauses, and abrupt impacts.',
    relatedParts: ['wearable_sensor', '14', '04', '08'],
  },
  {
    id: 'fall-alerts',
    title: 'Fall Detection + Caregiver Alerts',
    status: 'Proposed',
    addresses: 'Delayed help after a suspected fall.',
    whyNeeded:
      'After a hard fall, reaching a phone may be difficult; meanwhile, false alerts from dropping a cane must be cancelable.',
    howEkanDoesIt:
      'Combined impact and post-fall stillness signals start a brief local countdown on the buzzer and 10mm haptic motor; if uncancelled, the ESP32 triggers a caregiver notification via a paired phone.',
    relatedParts: ['14', 'wearable_sensor', '08', 'buzzer'],
  },
  {
    id: 'gait-analytics',
    title: 'Gait Analytics',
    status: 'Proposed',
    addresses: 'Visibility into changes in walking rhythm over time.',
    whyNeeded:
      'Short-term fluctuations between medication doses and longer-term shifts in pauses are hard to recall accurately from memory.',
    howEkanDoesIt:
      'Completed walking sessions are summarized into cadence, pause counts, grip pressure, and cue triggers, forming a simple session history for personal or clinical review.',
    relatedParts: ['08', '14', '04', 'wearable_sensor'],
  },
  {
    id: 'predictive-freezing',
    title: 'Predictive Freezing Detection',
    status: 'Proposed',
    addresses: 'Offering a stepping cue before a freeze fully locks the stride.',
    whyNeeded:
      'Waiting until feet have completely stopped can lengthen recovery; subtle pre-freeze shortening of stride or cadence jitter may appear moments earlier.',
    howEkanDoesIt:
      'Continuous motion features from the fused wearable and cane signals are monitored for pre-freeze patterns so a stepping cue can be offered earlier.',
    relatedParts: ['wearable_sensor', '14', '08', '15'],
  },
  {
    id: 'context-obstacle',
    title: 'Context-Aware Obstacle and Doorway Assistance',
    status: 'Proposed',
    addresses: 'Separating doorway thresholds from physical obstacles ahead.',
    whyNeeded:
      'A doorway often benefits from a floor stepping line, whereas a low object in the path requires a caution alert so the person does not step into it.',
    howEkanDoesIt:
      'The VL53L0X forward distance sensor characterizes objects ahead, routing doorway scenarios toward the green line laser and blocking obstacles toward distinct vibration feedback.',
    relatedParts: ['13', '08', '15', '05'],
  },
];

export const EKAN_PARTS: EkanPart[] = [
  {
    id: '01',
    glbAssemblyId: '01',
    name: '01 · Aluminum Shaft',
    category: 'Cane & Enclosure',
    location: 'Primary hollow structural tube running grip to ferrule',
    purpose: 'Carries axial load, shields the internal 18650 cell, and mounts pods',
    whyNeeded: 'Provides familiar cane stability and houses internal power & harness',
    qty: 1,
    unitPriceUsd: null,
    source: 'Hollow aluminum tube stock (CAD assembly 01)',
    relatedFeatures: ['Context-Aware Obstacle and Doorway Assistance'],
    wireConnections: [],
  },
  {
    id: '02',
    glbAssemblyId: '02',
    name: '02 · Rubber Ferrule',
    category: 'Cane & Enclosure',
    location: 'Bottom ground-contact tip with molded tread',
    purpose: 'Maintains high-friction grip across tile, pavement, and ramps',
    whyNeeded: 'Prevents tip slip during starts, stops, and turns',
    qty: 1,
    unitPriceUsd: 6,
    source: 'Standard molded rubber cane tip',
    relatedFeatures: ['Fall Detection + Caregiver Alerts'],
    wireConnections: [],
  },
  {
    id: '03',
    glbAssemblyId: '03',
    name: '03 · Ergonomic Grip Shell',
    category: 'Cane & Enclosure',
    location: 'Top curved ribbed handle assembly',
    purpose: 'Distributes palm pressure and houses the FSR-402 and 10mm haptic motor',
    whyNeeded: 'Keeps wrist posture neutral and brings tactile cues directly under the hand',
    qty: 1,
    unitPriceUsd: null,
    source: 'Conceptual 3D-printed textured grip shell',
    relatedFeatures: ['Adaptive & Personalized Multimodal Cue Selection'],
    wireConnections: [
      {
        type: 'cue',
        pathLabel: 'Grip Shell Cavity → Haptic Motor & FSR-402',
        carries: 'Mounts pressure pad & vibration motor inside handle ribs',
      },
    ],
  },
  {
    id: '06',
    glbAssemblyId: '06',
    name: '06 · Control Enclosure',
    category: 'Cane & Enclosure',
    location: 'Upper shaft enclosure housing ESP32, charger & boost',
    purpose: 'Protects main electronics, USB port, and power switch',
    whyNeeded: 'Keeps electronics mass high near the hand for balanced swing',
    qty: 1,
    unitPriceUsd: null,
    source: 'Conceptual 3D-printed control box',
    relatedFeatures: ['Wearable + Cane Sensor Fusion', 'Gait Analytics'],
    wireConnections: [],
  },
  {
    id: '07',
    glbAssemblyId: '07',
    name: '07 · Removable Control Cover',
    category: 'Cane & Enclosure',
    location: 'Front fastened faceplate on control enclosure',
    purpose: 'Seals the electronics bay while allowing bench access with 4 screws',
    whyNeeded: 'Enables servicing controller, charging, and boost boards',
    qty: 1,
    unitPriceUsd: null,
    source: 'Conceptual 3D-printed faceplate + M2/M3 screws',
    relatedFeatures: ['Wearable + Cane Sensor Fusion'],
    wireConnections: [],
  },
  {
    id: '11',
    glbAssemblyId: '11',
    name: '11 · Battery Insulation Sleeve',
    category: 'Cane & Enclosure',
    location: 'Inside upper-mid aluminum tube around 18650 cell',
    purpose: 'Electrically isolates the 18650 lithium cell from the metal tube',
    whyNeeded: 'Prevents short circuits and rattling inside the conductive shaft',
    qty: 1,
    unitPriceUsd: null,
    source: 'Conceptual printed/heat-shrink battery holder sleeve',
    relatedFeatures: ['Adaptive & Personalized Multimodal Cue Selection'],
    wireConnections: [],
  },
  {
    id: '04',
    glbAssemblyId: '04',
    name: '04 · FSR-402 Pressure Sensor',
    category: 'Sensing',
    location: 'Recessed circular pad on upper ergonomic grip',
    purpose: 'Detects grip force changes and active hand contact',
    whyNeeded: 'Signals whether the cane is actively held versus dropped or idle',
    qty: 1,
    unitPriceUsd: 7,
    source: 'Interlink FSR-402 force sensing resistor',
    relatedFeatures: ['Wearable + Cane Sensor Fusion', 'Gait Analytics'],
    wireConnections: [
      {
        type: 'power',
        pathLabel: '3.3V Pull-up Divider → FSR-402',
        carries: '3.3V analog excitation reference',
      },
      {
        type: 'data',
        pathLabel: 'FSR-402 → ESP32 ADC Pin',
        carries: 'Continuous grip force voltage signal',
      },
    ],
  },
  {
    id: '13',
    glbAssemblyId: '13',
    name: '13 · VL53L0X Distance Sensor',
    category: 'Sensing',
    location: 'Split-collar forward optical mount on shaft',
    purpose: 'Optical time-of-flight ranging for upcoming obstacles and doorways',
    whyNeeded: 'Separates open thresholds from blocking obstacles in the walking path',
    qty: 1,
    unitPriceUsd: 8,
    source: 'VL53L0X Time-of-Flight breakout',
    relatedFeatures: ['Context-Aware Obstacle and Doorway Assistance'],
    wireConnections: [
      {
        type: 'power',
        pathLabel: '3.3V Rail → VL53L0X',
        carries: 'Regulated 3.3V sensor supply',
      },
      {
        type: 'data',
        pathLabel: 'VL53L0X → ESP32 (I²C)',
        carries: 'Millimeter forward distance readings',
      },
    ],
  },
  {
    id: '14',
    glbAssemblyId: '14',
    name: '14 · MPU-6050 Motion Sensor',
    category: 'Sensing',
    location: 'Saddle-mounted along upper-lower shaft bus',
    purpose: 'Captures 6-axis acceleration and angular velocity of the cane',
    whyNeeded: 'Provides the cane-side motion stream for fusion, gait tracking & falls',
    qty: 1,
    unitPriceUsd: 4,
    source: 'GY-521 MPU-6050 accelerometer + gyro breakout',
    relatedFeatures: [
      'Wearable + Cane Sensor Fusion',
      'Predictive Freezing Detection',
      'Fall Detection + Caregiver Alerts',
      'Gait Analytics',
    ],
    wireConnections: [
      {
        type: 'power',
        pathLabel: '3.3V Rail → MPU-6050',
        carries: '3.3V supply',
      },
      {
        type: 'data',
        pathLabel: 'MPU-6050 → ESP32 (I²C)',
        carries: '6-axis cane acceleration & gyro stream',
      },
    ],
  },
  {
    id: '08',
    glbAssemblyId: '08',
    name: '08 · ESP32 Development Board',
    category: 'Compute',
    location: 'Primary bay inside control enclosure',
    purpose: 'Runs sensor fusion, cue timing adaptation, BLE wearable sync & alerts',
    whyNeeded: 'Coordinates sensing, adaptive outputs, and caregiver alert relay',
    qty: 1,
    unitPriceUsd: 12,
    source: 'ESP32 / ESP32-C3 BLE microcontroller board',
    relatedFeatures: [
      'Adaptive & Personalized Multimodal Cue Selection',
      'Wearable + Cane Sensor Fusion',
      'Fall Detection + Caregiver Alerts',
      'Gait Analytics',
      'Predictive Freezing Detection',
      'Context-Aware Obstacle and Doorway Assistance',
    ],
    wireConnections: [
      {
        type: 'power',
        pathLabel: 'MT3608 / Battery Rail → ESP32',
        carries: 'Regulated 5V/3.3V logic power',
      },
      {
        type: 'data',
        pathLabel: 'I²C Sensors, FSR & BLE Wearable → ESP32',
        carries: 'Distance, IMU, grip pressure & wearable packets',
      },
      {
        type: 'cue',
        pathLabel: 'ESP32 GPIO/PWM → Laser, Motor & Buzzer',
        carries: 'Synchronized cue timing and alert triggers',
      },
    ],
  },
  {
    id: '15',
    glbAssemblyId: '15',
    name: '15 · Green Line Laser',
    category: 'Cue Outputs',
    location: 'Pivoting shaft collar projecting forward to the floor',
    purpose: 'Projects a crisp horizontal green stepping line ahead of the tip',
    whyNeeded: 'Provides the primary visual cue to step across during freezing episodes',
    qty: 1,
    unitPriceUsd: 8,
    source: 'Green line laser diode + focus optic',
    relatedFeatures: [
      'Adaptive & Personalized Multimodal Cue Selection',
      'Predictive Freezing Detection',
      'Context-Aware Obstacle and Doorway Assistance',
    ],
    wireConnections: [
      {
        type: 'power',
        pathLabel: 'Boost 5V Rail → Line Laser',
        carries: 'Switched diode power',
      },
      {
        type: 'cue',
        pathLabel: 'ESP32 Driver Output → Line Laser',
        carries: 'Cue on/off & rhythmic flash gating',
      },
    ],
  },
  {
    id: '05',
    glbAssemblyId: '05',
    name: '05 · 10mm Haptic Motor',
    category: 'Cue Outputs',
    location: 'Seated inside the ergonomic grip handle',
    purpose: 'Produces discreet rhythmic vibration cues and obstacle alerts in the palm',
    whyNeeded: 'Delivers private tactile cues in noisy or public environments',
    qty: 1,
    unitPriceUsd: 4,
    source: '10mm coin/LRA haptic vibration motor',
    relatedFeatures: [
      'Adaptive & Personalized Multimodal Cue Selection',
      'Context-Aware Obstacle and Doorway Assistance',
    ],
    wireConnections: [
      {
        type: 'cue',
        pathLabel: 'ESP32 PWM / Driver → 10mm Motor',
        carries: 'Rhythmic tempo pulses & obstacle vibration patterns',
      },
    ],
  },
  {
    id: 'buzzer',
    glbAssemblyId: '06',
    name: 'Active Audio Buzzer (Enclosure)',
    category: 'Cue Outputs',
    location: 'Planned acoustic port inside 06 Control Enclosure',
    purpose: 'Produces rhythmic audio beats and pre-alert fall countdown tones',
    whyNeeded: 'Supports auditory cueing and local alert cancellation confirmation',
    qty: 1,
    unitPriceUsd: 3,
    source: 'Active piezo buzzer module (planned enclosure fit)',
    relatedFeatures: [
      'Adaptive & Personalized Multimodal Cue Selection',
      'Fall Detection + Caregiver Alerts',
    ],
    wireConnections: [
      {
        type: 'cue',
        pathLabel: 'ESP32 PWM → Active Buzzer',
        carries: 'Metronome tempo clicks & countdown tones',
      },
    ],
  },
  {
    id: '12',
    glbAssemblyId: '12',
    name: '12 · 18650 Li-ion Battery',
    category: 'Power',
    location: 'Inside insulation sleeve within the hollow aluminum shaft',
    purpose: 'Stores rechargeable 3.7V energy for untethered daily walks',
    whyNeeded: 'Keeps battery weight centered inside the tube without bulk',
    qty: 1,
    unitPriceUsd: 8,
    source: 'Single-cell 3.7V 18650 Li-ion cell',
    relatedFeatures: ['Adaptive & Personalized Multimodal Cue Selection'],
    wireConnections: [
      {
        type: 'power',
        pathLabel: 'TP4056 ↔ 18650 Cell → MT3608 Boost',
        carries: '3.7V charge & discharge current',
      },
    ],
  },
  {
    id: '09',
    glbAssemblyId: '09',
    name: '09 · TP4056 Charging Module',
    category: 'Power',
    location: 'Control enclosure aligned with external USB-C port',
    purpose: 'Manages safe constant-current / constant-voltage Li-ion charging',
    whyNeeded: 'Allows recharging the internal 18650 cell over standard USB-C',
    qty: 1,
    unitPriceUsd: 2,
    source: 'TP4056 USB-C 1A Li-ion charger PCB',
    relatedFeatures: ['Adaptive & Personalized Multimodal Cue Selection'],
    wireConnections: [
      {
        type: 'power',
        pathLabel: 'USB-C Input → TP4056 → 18650 Cell',
        carries: '5V USB input regulated to 4.2V cell charging',
      },
    ],
  },
  {
    id: '10',
    glbAssemblyId: '10',
    name: '10 · MT3608 Boost Converter',
    category: 'Power',
    location: 'Lower bay of control enclosure',
    purpose: 'Steps 3.7V cell voltage up to stable 5V for controller & laser',
    whyNeeded: 'Prevents laser dimming or brownouts as battery charge drops',
    qty: 1,
    unitPriceUsd: 3,
    source: 'MT3608 DC-DC step-up converter PCB',
    relatedFeatures: ['Adaptive & Personalized Multimodal Cue Selection'],
    wireConnections: [
      {
        type: 'power',
        pathLabel: '18650 Cell → MT3608 → 5V System Bus',
        carries: 'Stepped-up 5V rail for ESP32 & Green Line Laser',
      },
    ],
  },
  {
    id: '16',
    glbAssemblyId: '16',
    name: '16 · Internal Wiring Harness',
    category: 'Power',
    location: 'Routed inside shaft between grip, control box & lower pods',
    purpose: 'Carries power and sensor/cue signals cleanly through the shaft',
    whyNeeded: 'Avoids snagging external cables during walking or storage',
    qty: 1,
    unitPriceUsd: 5,
    source: 'Silicone multi-conductor pigtails & JST harness',
    relatedFeatures: ['Wearable + Cane Sensor Fusion'],
    wireConnections: [
      {
        type: 'power',
        pathLabel: 'Shaft Harness Bus',
        carries: 'Routes 3.3V/5V power, I²C data & PWM cue lines',
      },
    ],
  },
  {
    id: 'wearable_sensor',
    glbAssemblyId: null,
    name: 'Wearable Motion Sensor Clip',
    category: 'Wearable',
    location: 'Worn separately at waist, belt, or ankle',
    purpose: 'Streams body-frame stride and posture motion over BLE to the ESP32',
    whyNeeded: 'Allows EKAN to pair body intent with cane movement for fusion & freeze prediction',
    qty: 1,
    unitPriceUsd: 24,
    source: 'Compact BLE + IMU wearable node (estimated)',
    relatedFeatures: [
      'Wearable + Cane Sensor Fusion',
      'Fall Detection + Caregiver Alerts',
      'Gait Analytics',
      'Predictive Freezing Detection',
    ],
    wireConnections: [
      {
        type: 'data',
        pathLabel: 'Wearable Node → ESP32 Controller (BLE)',
        carries: 'Timestamped body accelerometer & orientation packets',
      },
    ],
  },
];

export const MILESTONES: MilestoneData[] = [
  {
    num: '01',
    title: 'Define the problem and product',
    statusLabel: 'Design defined',
    state: 'done',
    achievedOrBuilt:
      'Mapped four core Parkinson’s mobility challenges (Freezing of Gait, Doorways & Obstacles, Falls, and Changes in Walking) into six product features and a clear sense-to-cue system flow.',
    verifyText:
      'Inspect the four problem scenarios on /problem and all six feature definitions on the homepage.',
    gateText:
      'Required clear user-centered requirements before committing parts or CAD geometry.',
    links: [
      { label: 'Problem', to: '/problem' },
      { label: 'Features', to: '/#features' },
    ],
  },
  {
    num: '02',
    title: 'Build the virtual cane',
    statusLabel: 'Current stage',
    state: 'current',
    achievedOrBuilt:
      'Completed the Blender/CAD cane assembly (EKAN.glb) with 16 modeled sub-assemblies (shaft, ferrule, ergonomic grip, FSR-402, 10mm haptic motor, control box, ESP32, TP4056, MT3608 boost, 18650 cell, VL53L0X, MPU-6050, green line laser, and harness), bill of materials, and concept wiring architecture. Note: the enclosure and mounts are conceptual, and pin-level wiring still needs bench verification.',
    verifyText:
      'Compare the assembled cane render in Overview with the interactive exploded EKAN.glb model, parts table, and concept wiring diagram in Inside EKAN.',
    gateText:
      'Part selection, rough power budget, and physical clearance assumptions documented before ordering and wiring bench hardware.',
    links: [{ label: 'Inside EKAN', to: '/#inside-ekan' }],
  },
  {
    num: '03',
    title: 'Make the electronics work on the bench',
    statusLabel: 'Next',
    state: 'next',
    achievedOrBuilt:
      'Assemble a repeatable sensor–controller–output chain on the bench: verify timestamped motion data from both the wearable and cane sensors, trigger visual laser, sound, and grip vibration cues individually, and demonstrate a simulated fall alert.',
    verifyText:
      'Recorded input/output bench logs and repeatable demo videos of each cue and simulated alert flow.',
    gateText:
      'All three cue outputs and synchronized wearable + cane packets run reliably without brownouts or dropped frames.',
  },
  {
    num: '04',
    title: 'Integrate the first physical cane',
    statusLabel: 'Planned',
    state: 'planned',
    achievedOrBuilt:
      'Fit the verified electronics into a physical 3D-printed enclosure and cane shaft. Validate component clearance, fasteners, cable routing, grip access, weight balance, power behavior, and floor laser visibility.',
    verifyText:
      'Assembled physical prototype photos, balance measurements, and optical alignment checks.',
    gateText:
      'Mechanical integrity, safe enclosure clearances, and clear stepping-line visibility verified prior to walking evaluations.',
  },
  {
    num: '05',
    title: 'Evaluate the features in controlled scenarios',
    statusLabel: 'Planned',
    state: 'planned',
    achievedOrBuilt:
      'Run structured tests for doorway vs. obstacle sensing, cue timing, and gait summaries; measure false fall alerts, missed events, and alert delivery. Evaluate freeze prediction separately (early flag lead time, missed freezes, unnecessary cues).',
    verifyText:
      'Published test protocols alongside dated evaluation metrics and observations.',
    gateText:
      'Demonstrated acceptable false-alert rates and reliable cue response in controlled trials.',
  },
  {
    num: '06',
    title: 'Prepare for public availability',
    statusLabel: 'Future milestone',
    state: 'future',
    achievedOrBuilt:
      'Refine industrial design from evaluation feedback, then work through usability, reliability, small-batch manufacturing, final pricing, setup documentation, and caregiver/user support.',
    verifyText:
      'Confirmed pilot availability plan, final BOM pricing, and user documentation once testing completes.',
    gateText:
      'Tested physical build, verified safety/reliability data, and confirmed production plan.',
  },
];

export const TEAM_MEMBERS: TeamMember[] = [
  {
    name: 'KRISHNA V. BAROT',
    role: 'Product & User Experience',
    contribution:
      'Maps everyday walking challenges to product requirements and defines where stepping cues, caregiver alerts, and gait summaries could be useful.',
  },
  {
    name: 'CHIRAG BHATIA',
    role: 'CAD & Interactive Prototype',
    contribution:
      'Develops the virtual cane assembly, plans component placement, and prepares the exploded view and interactive part callouts.',
  },
  {
    name: 'AREEN CHAUHAN',
    role: 'Electronics & Systems Design',
    contribution:
      'Defines the proposed connections between sensors, controllers, power, and cue modules. Maintains the concept wiring diagram and electronics parts list.',
  },
  {
    name: 'SUBHAM ROY',
    role: 'Sensing & Software Design',
    contribution:
      'Defines the proposed wearable and cane data flow and how it would support freeze prediction, fall detection, cue selection, and gait analytics.',
  },
];
