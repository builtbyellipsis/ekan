
import * as THREE from 'three';


import { OrbitControls }
  from 'three/addons/controls/OrbitControls.js';

import { GLTFLoader }
  from 'three/addons/loaders/GLTFLoader.js';
import { loadStlHardware } from './stl-hardware.js';
import { hardwareAssets } from './hardware-assets.js';
import { createHarness } from './wiring.js';
import { createInspector } from './inspector.js';

import {
  CSS2DRenderer,
  CSS2DObject
} from 'three/addons/renderers/CSS2DRenderer.js';

import './style.css';

// ====================================================
// 01. CLEAN FULL-SCREEN VIEWPORT
// ====================================================

document.body.innerHTML = `
  <div id="ekan-stage"></div>
`;

const style = document.createElement('style');

style.textContent = `
  * {
    box-sizing: border-box;
  }

  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #15181d;
    font-family: Arial, Helvetica, sans-serif;
  }

  #ekan-stage {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
  }

  #ekan-stage canvas {
    display: block;
    width: 100%;
    height: 100%;
    outline: none;
    cursor: grab;
    touch-action: none;
  }

  .ekan-label-layer {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 5;
  }

  .ekan-error {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: min(460px, 90vw);
    padding: 24px;
    color: #f2f4f6;
    background: #222831;
    border: 1px solid #855555;
    border-radius: 10px;
    line-height: 1.6;
    z-index: 20;
  }

`;

document.head.appendChild(style);

const stage = document.getElementById('ekan-stage');

// ====================================================
// 02. THREE.JS SCENE
// ====================================================

const scene = new THREE.Scene();

scene.background = new THREE.Color('#15181d');

const camera = new THREE.PerspectiveCamera(
  38,
  stage.clientWidth / Math.max(stage.clientHeight, 1),
  0.005,
  200
);

camera.position.set(5, 3.5, 8);

// ====================================================
// 03. RENDERER
// ====================================================

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false
});

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, 2)
);

renderer.setSize(
  stage.clientWidth,
  stage.clientHeight
);

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping =
  THREE.ACESFilmicToneMapping;

renderer.toneMappingExposure = 1.3;

renderer.shadowMap.enabled = true;

renderer.shadowMap.type =
  THREE.PCFSoftShadowMap;

stage.appendChild(renderer.domElement);

// ====================================================
// 04. FLOATING LABEL RENDERER
// ====================================================

const labelRenderer = new CSS2DRenderer();

labelRenderer.setSize(
  stage.clientWidth,
  stage.clientHeight
);

labelRenderer.domElement.className =
  'ekan-label-layer';

stage.appendChild(labelRenderer.domElement);

// ====================================================
// 05. ROTATION AND ZOOM
// ====================================================

const controls = new OrbitControls(
  camera,
  renderer.domElement
);

controls.enableDamping = true;

controls.dampingFactor = 0.075;

controls.enableZoom = true;
controls.enablePan = true;

controls.zoomToCursor = true;

controls.minDistance = 0.07;
controls.maxDistance = 30;

controls.rotateSpeed = 0.65;
controls.zoomSpeed = 0.9;

controls.target.set(0, 2.1, 0);

controls.update();

// ====================================================
// 06. STUDIO LIGHTING
// ====================================================

scene.add(
  new THREE.HemisphereLight(
    0xffffff,
    0x666b78,
    2.5
  )
);

const keyLight = new THREE.DirectionalLight(
  0xffffff,
  3.5
);

keyLight.position.set(5, 8, 6);

keyLight.castShadow = true;

keyLight.shadow.mapSize.set(2048, 2048);

keyLight.shadow.camera.left = -6;
keyLight.shadow.camera.right = 6;
keyLight.shadow.camera.top = 6;
keyLight.shadow.camera.bottom = -6;

keyLight.shadow.camera.near = 0.1;
keyLight.shadow.camera.far = 30;

keyLight.shadow.normalBias = 0.02;

scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(
  0xdce6ff,
  2.4
);

fillLight.position.set(-5, 4, 4);

scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(
  0xffffff,
  2.6
);

rimLight.position.set(2, 5, -5);

scene.add(rimLight);

// ====================================================
// 07. INTERACTIVE ASSEMBLY STATES
// ====================================================

const sections = {
  handle: {
    target: 0,
    progress: 0,
    inspection: 0,
    center: new THREE.Vector3(),
    radius: 1.5,
    available: false
  },

  control: {
    target: 0,
    progress: 0,
    inspection: 0,
    center: new THREE.Vector3(),
    radius: 1.5,
    available: false
  },

  power: {
    target: 0,
    progress: 0,
    inspection: 0,
    center: new THREE.Vector3(),
    radius: 1.4,
    available: false
  },

  lower: {
    target: 0,
    progress: 0,
    inspection: 0,
    center: new THREE.Vector3(),
    radius: 1.4,
    available: false
  }
};

const parts = [];
const partMap = new Map();

let model = null;

let modelReady = false;

let activeInspection = null;
let selectedPart = null;
let harness = null;
let cameraGoal = null;
const labelPoint = new THREE.Vector3();
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const inspector = createInspector({
  onSection: name => setView(name, name === 'all' ? inspector.amount : 0.85),
  onAmount: amount => setView(inspector.section, amount, { frame: false }),
  onFrame: () => frameView(inspector.section, inspector.amount),
  onMode: () => setView(inspector.section, inspector.amount > 0 ? 0 : 1),
  onReset: resetAll,
  onFocus: () => frameSelectedPart(),
  onPart: id => inspectPart(partMap.get(id))
});
controls.addEventListener('start', () => { cameraGoal = null; });

let modelHeight = 4.2;

let fullModelBounds = null;

// ====================================================
// 08. BLENDER COMPONENT MAPPING
// ====================================================

// These IDs correspond to the assembly names
// in your Blender Python script.
//

const componentConfig = {

  '01': {
    name: 'Aluminum shaft',
    section: 'power',
    shell: true,
    offset: [0, 0, 0],
    description: 'Hollow aluminum structural tube.'
  },

  '02': {
    name: 'Rubber ferrule',
    section: 'lower',
    shell: false,
    offset: [-0.4, 0.08, 0.45],
    description: 'Anti-slip ground-contact support.'
  },

  '03': {
    name: 'Ergonomic grip',
    section: 'handle',
    shell: true,
    offset: [0, 0.65, -0.3],
    description: 'Textured impact-resistant handle.'
  },

  '04': {
    name: 'FSR-402 pressure sensor',
    section: 'handle',
    shell: false,
    offset: [0.5, 0.4, 0.55],
    description:
      'Detects changes in grip force and provides pressure data to the ESP32.'
  },

  '05': {
    name: '10mm haptic motor',
    section: 'handle',
    shell: false,
    offset: [-0.55, 0.55, 0.6],
    description:
      'Produces tactile vibration cues when commanded by the controller.'
  },

  '06': {
    name: 'Control enclosure',
    section: 'control',
    shell: true,
    offset: [-0.8, 0, -0.2],
    description: 'Protective electronics enclosure.'
  },

  '07': {
    name: 'Removable control cover',
    section: 'control',
    shell: true,
    offset: [-1.25, 0.15, 0.6],
    description: 'Removable enclosure faceplate.'
  },

  '08': {
    name: 'ESP32-C3 SuperMini',
    section: 'control',
    shell: false,
    offset: [0.65, 0.25, 0.8],
    description:
      'Processes sensor measurements and coordinates BLE communication and actuator control.'
  },

  '09': {
    name: 'TP4056 charging module',
    section: 'control',
    shell: false,
    offset: [0.93, -0.13, 0.64],
    description:
      'Single-cell lithium-ion charging circuit.'
  },

  '10': {
    name: 'MT3608 boost converter',
    section: 'control',
    shell: false,
    offset: [0.65, -0.62, 0.69],
    description:
      'Raises battery voltage for compatible downstream electronics.'
  },

  '11': {
    name: 'Battery insulation sleeve',
    section: 'power',
    shell: true,
    offset: [-0.9, 0.2, 0.5],
    description:
      'Separates the battery from the conductive metal shaft.'
  },

  '12': {
    name: '18650 Li-ion battery',
    section: 'power',
    shell: false,
    offset: [0.65, 0.1, 0.8],
    description:
      'Rechargeable 3.7V power source inside the aluminum tube.'
  },

  '13': {
    name: 'VL53L5CX distance sensor',
    section: 'lower',
    shell: false,
    offset: [0.85, 0.15, 0.75],
    description:
      'Optical time-of-flight ranging for nearby surfaces and obstacles.'
  },

  '14': {
    name: 'GY-521 / MPU-6050 motion sensor',
    section: 'lower',
    shell: false,
    offset: [0.72, -0.1, 0.6],
    description:
      'Measures acceleration and angular velocity for gait analysis.'
  },

  '15': {
    name: 'Green line laser',
    section: 'lower',
    shell: false,
    offset: [-0.63, -0.42, 0.6],
    description:
      'Projects a visual stepping cue as part of the assistive mobility concept.'
  },

  '16': {
    name: 'Internal wiring harness',
    section: 'power',
    shell: false,
    offset: [0, 0, 0],
    description:
      'Routes electrical power and sensor signals between modules.'
  }
};

// ====================================================
// 09. UTILITY FUNCTIONS
// ====================================================

function smoothStep(value) {

  const t = THREE.MathUtils.clamp(
    value,
    0,
    1
  );

  return t * t * (3 - 2 * t);
}

function getCenter(object) {

  const bounds =
    new THREE.Box3().setFromObject(object);

  if (bounds.isEmpty()) {

    return object.getWorldPosition(
      new THREE.Vector3()
    );
  }

  return bounds.getCenter(
    new THREE.Vector3()
  );
}

// Convert world-space movement into local-space
// movement, respecting the GLB parent transforms.

function worldOffsetToLocal(object, offset) {

  const vector = new THREE.Vector3(...offset);

  if (!object.parent) return vector;

  object.parent.updateWorldMatrix(true, false);

  const origin =
    object.parent.worldToLocal(
      new THREE.Vector3(0, 0, 0)
    );

  const endpoint =
    object.parent.worldToLocal(vector);

  return endpoint.sub(origin);
}

// ====================================================
// 10. DETECT BLENDER ASSEMBLIES
// ====================================================

const nameAliases = {

  '01': ['shaft'],

  '02': ['rubberferrule', 'rubbertip'],

  '03': ['gripshell'],

  '04': ['fsr402pressuresensor'],

  '05': ['coinvibrationmotor'],

  '06': ['controlbox'],

  '07': ['removablecontrolcover'],

  '08': ['esp32'],

  '09': ['tp4056'],

  '10': ['boostconverter'],

  '11': ['batteryholder'],

  '12': ['18650cell'],

  '13': ['tofdistancesensor'],

  '14': ['mpu6050'],

  '15': ['greenlinelaser'],

  '16': ['cableharness']
};

function normalizeName(name) {

  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function findAssemblyId(object) {

  const rawName =
    object.userData.component_name ||
    object.name ||
    '';

  const normalized = normalizeName(rawName);

  // Handles names like:
  // "03 Grip shell"
  // "03_Grip_shell"
  // "03Gripshell"

  const numbered = rawName.match(
    /^(0[1-9]|1[0-6])(?:[\s_.-]|[a-z])/i
  );

  if (
    numbered &&
    componentConfig[numbered[1]]
  ) {

    return numbered[1];
  }

  // Backup name matching.

  for (const [id, aliases] of
    Object.entries(nameAliases)) {

    if (aliases.includes(normalized)) {

      return id;
    }
  }

  return null;
}

// ====================================================
// 11. PREPARE IMPORTED MATERIALS
// ====================================================

function prepareMaterials(object) {

  const materials = [];

  object.traverse(child => {

    if (!child.isMesh) return;

    child.castShadow = true;
    child.receiveShadow = true;

    // Clone each material so X-ray does not
    // affect unrelated electronic components.

    if (Array.isArray(child.material)) {

      child.material =
        child.material.map(m => m.clone());

    } else {

      child.material = child.material.clone();
    }

    const list = Array.isArray(child.material)
      ? child.material
      : [child.material];

    for (const mat of list) {

      materials.push({

        mesh: child,
        material: mat,

        opacity: mat.opacity,

        transparent: mat.transparent,

        depthWrite: mat.depthWrite
      });
    }
  });

  return materials;
}

// ====================================================
// 12. ADD FLOATING LABELS
// ====================================================

function createLabel(part) {
  const element = document.createElement('div');
  element.className = 'ekan-label';
  element.setAttribute('aria-hidden', 'true');
  const name = document.createElement('span');
  name.textContent = part.config.name;
  element.append(name);

  const label = new CSS2DObject(element);
  label.position.copy(part.object.worldToLocal(part.originalCenter.clone()));
  label.visible = false;
  part.object.add(label);
  part.label = label;
}

// ====================================================
// 13. REGISTER IMPORTED BLENDER PARTS
// ====================================================

function registerPart(id, object) {

  if (partMap.has(id)) return;

  const config = componentConfig[id];

  const part = {

    id,

    object,

    config,

    originalPosition:
      object.position.clone(),

    originalCenter:
      getCenter(object),

    offset:
      worldOffsetToLocal(
        object,
        config.offset
      ),

    materials:
      prepareMaterials(object),

    label: null
  };

  object.userData.ekanPartId = id;

  object.traverse(child => {

    if (child.isMesh) {

      child.userData.ekanPartId = id;
    }
  });

  parts.push(part);

  partMap.set(id, part);

  createLabel(part);

  console.log(
    'Registered component:',
    id,
    config.name
  );
}

// ====================================================
// 14. CALCULATE INSPECTION ZONES
// ====================================================

function calculateInspectionZones() {

  for (const [name, section] of
    Object.entries(sections)) {

    const bounds = new THREE.Box3();

    let found = false;

    for (const part of parts) {

      if (part.config.section !== name) {
        continue;
      }

      // The full-length shaft and wiring
      // must not dominate the battery zone.

      if (
        part.id === '01' ||
        part.id === '16'
      ) {

        continue;
      }

      bounds.union(
        new THREE.Box3().setFromObject(
          part.object
        )
      );

      found = true;
    }

    section.available =
      found && !bounds.isEmpty();

    if (!section.available) continue;

    bounds.getCenter(section.center);

    // Relative to the actual model scale.

    section.radius =
      modelHeight * 0.32;
  }
}

// ====================================================
// 15. AUTOMATIC CAMERA FRAMING
// ====================================================

function resetCamera() {

  if (!fullModelBounds) return;

  const center =
    fullModelBounds.getCenter(
      new THREE.Vector3()
    );

  const size =
    fullModelBounds.getSize(
      new THREE.Vector3()
    );

  const halfFov =
    THREE.MathUtils.degToRad(
      camera.fov / 2
    );

  const aspect =
    stage.clientWidth /
    Math.max(stage.clientHeight, 1);

  const verticalDistance =
    size.y / (2 * Math.tan(halfFov));

  const horizontalDistance =
    size.x /
    (
      2 *
      Math.tan(halfFov) *
      aspect
    );

  const distance =
    Math.max(
      verticalDistance,
      horizontalDistance
    ) * 1.35;

  const direction =
    new THREE.Vector3(
      0.45,
      0.12,
      1
    ).normalize();

  controls.target.copy(center);

  camera.position
    .copy(center)
    .addScaledVector(direction, distance);

  controls.minDistance =
    modelHeight * 0.018;

  controls.maxDistance =
    modelHeight * 6;

  camera.near =
    modelHeight * 0.0005;

  camera.far =
    modelHeight * 50;

  camera.updateProjectionMatrix();

  controls.update();
}

// ====================================================
// 16. LOAD YOUR EXACT BLENDER MODEL
// ====================================================

async function replaceHardware(part, asset) {
  const hardware = await loadStlHardware(asset.file);
  const root = part.object;
  // The assembly roots in EKAN.glb have translation only.
  const sourceBounds = new THREE.Box3().setFromObject(root, true);
  hardware.rotation.set(...asset.rotation);
  const bounds = new THREE.Box3().setFromObject(hardware, true);
  const size = bounds.getSize(new THREE.Vector3());
  const envelope = sourceBounds.getSize(new THREE.Vector3());
  const scale = Math.min(envelope.x / size.x, envelope.y / size.y, envelope.z / size.z);
  // CAD has real dimensions. The GLB is an illustration with exaggerated envelopes.
  if (!Number.isFinite(scale) || scale <= 0) throw new Error(`Invalid bounds for ${asset.file}`);
  hardware.scale.multiplyScalar(scale);
  const center = root.worldToLocal(part.originalCenter.clone());
  hardware.position.copy(center).addScaledVector(bounds.getCenter(new THREE.Vector3()), -scale);

  for (const child of [...root.children]) {
    if (child === part.label) continue;
    if (part.id === '15' && /mounting/i.test(child.name)) continue;
    if (/mounting saddle/i.test(child.name)) continue;
    root.remove(child);
  }
  root.add(hardware);
  hardware.children[0].userData.ekanPartId = part.id;
  part.materials = prepareMaterials(root);
  part.hardwareSource = asset.file;
  part.cad = hardware;
  part.originalCenter = getCenter(root);
  part.label.position.copy(root.worldToLocal(part.originalCenter.clone()));
}

const loader = new GLTFLoader();

const hardwarePreviewFiles = [
  'Active_Buzzer (2).step',
  'Camera Moudule 3 v8 (1).step',
  'ESP32-C3 supermini v5 (1).step',
  'ESP32-S3-N16R8_GOOUUU_TECH (1).step',
  'GY-521_MPU6050 Accelerometer (1).step',
  'Line Laser (1).step',
  'Microdrive Haptic Motor (1).STEP',
  'Powerbank (2).stp',
  'rpi-5b_with_graphics.step',
  'TOF Sensor VL53L5CX (1).step'
];

const hardwarePreviewRequest =
  new URLSearchParams(window.location.search).get('hardwarePreview');

async function runHardwarePreview(request) {
  const { loadHardware } = await import('./hardware.js');
  const filenames = request === 'all'
    ? hardwarePreviewFiles
    : [request];
  const previewGroup = new THREE.Group();
  previewGroup.name = 'Developer CAD hardware preview';
  scene.add(previewGroup);

  const panel = document.createElement('pre');
  panel.className = 'ekan-hardware-preview';
  panel.style.cssText = [
    'position:absolute', 'left:16px', 'bottom:16px', 'z-index:20',
    'max-width:min(720px, calc(100vw - 32px))', 'max-height:45vh',
    'overflow:auto', 'margin:0', 'padding:12px', 'border:1px solid #536777',
    'border-radius:6px', 'background:rgba(10,15,20,.9)', 'color:#d8e6ee',
    'font:11px/1.45 ui-monospace, SFMono-Regular, Consolas, monospace',
    'pointer-events:none', 'white-space:pre-wrap'
  ].join(';');
  stage.appendChild(panel);

  const diagnostics = [];
  let cursorX = 0;
  const gap = 0.08;

  for (const filename of filenames) {
    try {
      const component = await loadHardware(filename);
      const bounds = new THREE.Box3().setFromObject(component);
      const size = bounds.getSize(new THREE.Vector3());
      if (bounds.isEmpty() || !component.children.some(child => child.isMesh)) {
        throw new Error('Imported component has no visible CAD meshes.');
      }

      const center = bounds.getCenter(new THREE.Vector3());
      component.position.x += cursorX - center.x;
      component.position.y -= center.y;
      component.userData.previewValidated = true;
      previewGroup.add(component);
      cursorX += size.x + gap;

      const info = component.userData.stepDiagnostics;
      diagnostics.push([
        'ACTUAL CAD MODEL SUCCESSFULLY IMPORTED',
        `file: ${filename}`,
        `meshes: ${info.meshCount} | vertices: ${info.vertexCount} | triangles: ${info.triangleCount}`,
        `dimensions mm: ${info.dimensionsMillimeters.map(value => value.toFixed(2)).join(' × ')}`,
        `scale: ${info.appliedScale.join(', ')}`,
        `colors: ${info.materialColors.length ? info.materialColors.join(' | ') : 'none supplied'}`
      ].join('\n'));
    } catch (error) {
      diagnostics.push([
        'CAD IMPORT FAILED',
        `file: ${filename}`,
        `error: ${error.message}`
      ].join('\n'));
    }
    panel.textContent = diagnostics.join('\n\n');
  }

  const bounds = new THREE.Box3().setFromObject(previewGroup);
  if (!bounds.isEmpty()) {
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const distance = Math.max(size.x, size.y, size.z) * 1.7;
    controls.target.copy(center);
    camera.position.copy(center).add(new THREE.Vector3(0.8, 0.55, 1).normalize().multiplyScalar(Math.max(distance, 0.2)));
    controls.minDistance = Math.max(size.length() * 0.02, 0.0001);
    controls.maxDistance = Math.max(size.length() * 12, 1);
    camera.near = Math.max(size.length() * 0.0001, 0.0001);
    camera.far = Math.max(size.length() * 20, 10);
    camera.updateProjectionMatrix();
    controls.update();
  }

  panel.textContent = diagnostics.join('\n\n');
  console.table(diagnostics.map((entry, index) => ({ index, entry })));
}

// Vite serves files inside public/ at the base URL.

const modelURL =
  import.meta.env.BASE_URL + 'EKAN.glb';

loader.load(

  modelURL,

  async gltf => {

    model = gltf.scene;

    model.name = 'EKAN Original Blender Model';

    scene.add(model);

    if (hardwarePreviewRequest) {
      model.visible = false;
      await runHardwarePreview(hardwarePreviewRequest);
      modelReady = true;
      return;
    }

    model.updateMatrixWorld(true);

    fullModelBounds =
      new THREE.Box3().setFromObject(model);

    if (fullModelBounds.isEmpty()) {

      showError(
        'The GLB loaded, but it contains no visible geometry.'
      );

      return;
    }

    const size =
      fullModelBounds.getSize(
        new THREE.Vector3()
      );

    modelHeight = Math.max(size.y, 0.01);

    console.log(
      'EKAN.glb loaded successfully.'
    );

    console.log(
      'Model dimensions:',
      size
    );

    // Print every imported object name
    // for debugging in the browser console.

    const importedObjects = [];

    model.traverse(object => {

      importedObjects.push({

        name: object.name,

        type: object.type,

        extras: object.userData

      });
    });

    console.table(
      importedObjects.map(object => ({

        name: object.name,

        type: object.type

      }))
    );

    // Prefer assembly parent objects rather
    // than individual detailed meshes.

    const candidates = [];

    model.traverse(object => {

      const id = findAssemblyId(object);

      if (!id) return;

      candidates.push({
        id,
        object
      });
    });

    // Parent groups should be registered first.

    candidates.sort((a, b) => {

      const aIsMesh =
        a.object.isMesh ? 1 : 0;

      const bIsMesh =
        b.object.isMesh ? 1 : 0;

      return aIsMesh - bIsMesh;
    });

    for (const candidate of candidates) {

      registerPart(
        candidate.id,
        candidate.object
      );
    }

    await Promise.all(Object.entries(hardwareAssets).map(async ([id, asset]) => {
      const part = partMap.get(id);
      if (!part) return;
      try {
        await replaceHardware(part, asset);
      } catch (error) {
        console.error(`Could not install ${asset.file}`, error);
      }
    }));

    fullModelBounds.setFromObject(model);
    for (const part of parts) part.assembledBounds = new THREE.Box3().setFromObject(part.object);
    calculateInspectionZones();
    harness = createHarness(partMap);
    restoreCalibratedPins();

    createStudioFloor();

    createLaserProjection();

    resetCamera();

    modelReady = true;
    inspector.load(parts, sections);

    console.log(
      'Interactive assemblies found:',
      parts.length
    );

    if (parts.length < 16) {

      const missing = Object.keys(
        componentConfig
      ).filter(id => !partMap.has(id));

      console.warn(
        'Missing or unmatched assemblies:',
        missing
      );

      // The model still remains visible even
      // if some assembly names are different.
    }
  },

  progress => {

    if (progress.total > 0) {

      console.log(

        'Loading model:',

        Math.round(
          progress.loaded /
          progress.total * 100
        ) + '%'

      );
    }
  },

  error => {

    console.error(
      'GLB loading error:',
      error
    );

    showError(
      'Could not load EKAN.glb. Make sure the file is inside the public folder and run the project using npm run dev.'
    );
  }
);

// ====================================================
// 17. ERROR MESSAGE — ONLY IF LOADING FAILS
// ====================================================

function showError(message) {

  const element = document.createElement('div');

  element.className = 'ekan-error';

  element.textContent = message;

  stage.appendChild(element);
}

// ====================================================
// 18. STUDIO FLOOR
// ====================================================

let floor = null;

function createStudioFloor() {

  const groundY =
    fullModelBounds.min.y - 0.015;

  floor = new THREE.Mesh(

    new THREE.PlaneGeometry(100, 100),

    new THREE.MeshStandardMaterial({

      color: '#1b1f25',

      roughness: 0.9,

      metalness: 0.05
    })
  );

  floor.rotation.x = -Math.PI / 2;

  floor.position.y = groundY;

  floor.receiveShadow = true;

  scene.add(floor);
}

// ====================================================
// 20. SIMULATED GREEN LASER PROJECTION
// ====================================================

let laserProjection = null;

function createLaserProjection() {

  const laserPart = partMap.get('15');

  if (!laserPart || !floor) return;

  // Do not duplicate a laser projection if it
  // is already included in the imported model.

  let existingProjection = false;

  laserPart.object.traverse(object => {

    if (
      /projectedgreensteppingline/i.test(
        normalizeName(object.name)
      )
    ) {

      existingProjection = true;
    }
  });

  if (existingProjection) return;

  // Matches the direction of your Blender design:
  // forward projection along negative X.

  const groundY = floor.position.y + 0.003;

  const tipPart = partMap.get('02');

  const tipCenter = tipPart

    ? tipPart.originalCenter

    : new THREE.Vector3();

  laserProjection = new THREE.Group();

  scene.add(laserProjection);

  const line = new THREE.Mesh(

    new THREE.PlaneGeometry(
      modelHeight * 0.65,
      modelHeight * 0.003
    ),

    new THREE.MeshBasicMaterial({

      color: '#39ff68',

      transparent: true,

      opacity: 0.85,

      side: THREE.DoubleSide
    })
  );

  line.rotation.x = -Math.PI / 2;

  line.rotation.z = Math.PI / 2;

  line.position.set(

    tipCenter.x - modelHeight * 0.22,

    groundY,

    tipCenter.z
  );

  laserProjection.add(line);
}

// ====================================================
// 21. RAYCASTING
// ====================================================

const raycaster = new THREE.Raycaster();

const pointer = new THREE.Vector2();

const pinCalibrationEnabled =
  new URLSearchParams(window.location.search).has('calibratePins') ||
  window.localStorage.getItem('ekanPinCalibration') === '1';

const calibratedPins = new Map();


function loadCalibratedPins() {
  if (!pinCalibrationEnabled) return;

  try {
    const saved = JSON.parse(
      window.localStorage.getItem('ekanCalibratedPins') || '{}'
    );

    for (const [key, value] of Object.entries(saved)) {
      calibratedPins.set(key, value);
    }

    console.info(
      'Pin calibration mode enabled. Click a terminal, then enter its electrical name.',
      { savedPins: calibratedPins.size }
    );
  } catch (error) {
    console.warn('Unable to read calibrated pin data.', error);
  }
}

function saveCalibratedPins() {
  const serialized = Object.fromEntries(calibratedPins);
  window.localStorage.setItem(
    'ekanCalibratedPins',
    JSON.stringify(serialized)
  );
}

function restoreCalibratedPins() {
  for (const [key, data] of calibratedPins) {
    const [partId] = key.split(':');
    const part = partMap.get(partId);
    if (!part || !Array.isArray(data.position)) continue;

    data.anchor?.removeFromParent();
    const anchor = new THREE.Object3D();
    anchor.name = `Pin anchor ${key}`;
    anchor.position.fromArray(data.position);
    anchor.userData.electricalName = data.name;
    anchor.userData.sourceMesh = data.meshName;
    part.object.add(anchor);
    part.object.updateMatrixWorld(true);
    data.anchor = anchor;
  }
}

function calibratePin(hit) {
  if (!pinCalibrationEnabled || !hit?.part) return;

  const name = window.prompt(
    `Electrical name for ${hit.part.config.name} terminal:`
  );

  if (!name) return;

  const part = hit.part;
  part.object.updateMatrixWorld(true);
  const localPoint = part.object.worldToLocal(hit.point.clone());
  const key = `${part.id}:${name}`;

  const previous = calibratedPins.get(key);
  previous?.anchor?.removeFromParent();

  calibratedPins.set(key, {
    name,
    meshName: hit.object?.name || 'unknown mesh',
    position: localPoint.toArray()
  });

  saveCalibratedPins();
  restoreCalibratedPins();

  console.info(
    'Calibrated pin anchor saved:',
    key,
    localPoint.toArray()
  );
}

loadCalibratedPins();

function getHit(clientX, clientY) {

  if (!modelReady || !model) return null;

  const rect =
    renderer.domElement.getBoundingClientRect();

  pointer.x =

    (
      (clientX - rect.left) /
      rect.width
    ) * 2 - 1;

  pointer.y =

    -(
      (clientY - rect.top) /
      rect.height
    ) * 2 + 1;

  raycaster.setFromCamera(
    pointer,
    camera
  );

  const hits = raycaster.intersectObject(
    model,
    true
  );

  for (const hit of hits) {

    if (!hit.object.isMesh) continue;

    const id =
      hit.object.userData.ekanPartId;

    const part = partMap.get(id);

    if (!part) continue;

    return {

      part,

      point: hit.point,

      object: hit.object
    };
  }

  return null;
}

// ====================================================
// 22. CLICK-TO-EXPLODE
// ====================================================

let pointerStart = null;

renderer.domElement.addEventListener(

  'pointerdown',

  event => {

    if (event.button !== 0) return;

    pointerStart = {

      x: event.clientX,

      y: event.clientY,

      id: event.pointerId
    };
  }
);

renderer.domElement.addEventListener(

  'pointerup',

  event => {

    if (!pointerStart) return;

    if (
      pointerStart.id !== event.pointerId
    ) return;

    const moved = Math.hypot(

      event.clientX - pointerStart.x,

      event.clientY - pointerStart.y
    );

    pointerStart = null;

    // Ignore orbit dragging.

    if (moved > 6) return;

    const hit = getHit(

      event.clientX,

      event.clientY
    );

    if (!hit) return;

    if (pinCalibrationEnabled) {
      calibratePin(hit);
      return;
    }

    inspectPart(hit.part);
  }
);

renderer.domElement.addEventListener(

  'pointercancel',

  () => {

    pointerStart = null;
  }
);

renderer.domElement.addEventListener(

  'pointermove',

  event => {

    if (event.buttons !== 0) return;

    const hit = getHit(

      event.clientX,

      event.clientY
    );

    renderer.domElement.style.cursor =

      hit ? 'pointer' : 'grab';
  }
);

// ====================================================
// 23. AUTOMATIC ZOOM INSPECTION
// ====================================================

function findInspectionZone() {

  const direction =
    new THREE.Vector3();

  camera.getWorldDirection(direction);

  let nearest = null;

  let bestScore = Infinity;

  for (const [name, zone] of
    Object.entries(sections)) {

    if (!zone.available) continue;

    const toZone =
      zone.center.clone()
        .sub(camera.position);

    const distance = toZone.length();

    if (distance < 0.0001) continue;

    toZone.normalize();

    const alignment =
      direction.dot(toZone);

    // Hysteresis prevents flickering when
    // the camera is near a zone boundary.

    const threshold =

      zone.radius +

      (
        activeInspection === name

          ? modelHeight * 0.045

          : 0
      );

    if (

      distance < threshold &&

      alignment > 0.75
    ) {

      const score =

        distance / threshold +

        (1 - alignment) * 2;

      if (score < bestScore) {

        bestScore = score;

        nearest = name;
      }
    }
  }

  return nearest;
}

// ====================================================
// 24. SHELL TRANSPARENCY
// ====================================================

function setPartOpacity(part, fade) {

  for (const entry of part.materials) {

    const mat = entry.material;

    mat.opacity =

      entry.opacity *

      (1 - fade * 0.94);

    const transparent =

      entry.transparent ||

      fade > 0.01;

    if (mat.transparent !== transparent) {

      mat.transparent = transparent;

      mat.needsUpdate = true;
    }

    mat.depthWrite =

      fade > 0.01

        ? false

        : entry.depthWrite;

    entry.mesh.castShadow =

      fade < 0.1;
  }
}

// ====================================================
// 25. UPDATE ANIMATION STATES
// ====================================================

function updateModel(delta) {

  if (!modelReady) return;

  activeInspection = inspector.amount === 0 ? findInspectionZone() : null;

  for (const [name, zone] of
    Object.entries(sections)) {

    zone.progress = THREE.MathUtils.damp(

      zone.progress,

      zone.target,

      4.2,

      delta
    );

    if (
      Math.abs(
        zone.progress - zone.target
      ) < 0.001 || prefersReducedMotion.matches
    ) {

      zone.progress = zone.target;
    }

    const inspectionTarget =

      activeInspection === name &&

      !selectedPart &&

      zone.progress < 0.08 &&

      zone.target < 0.08

        ? 1

        : 0;

    zone.inspection = THREE.MathUtils.damp(

      zone.inspection,

      inspectionTarget,

      5,

      delta
    );
  }

  // Update the imported Blender objects.

  for (const part of parts) {

    const zone =
      sections[part.config.section];

    const delay = part.config.shell

      ? 0

      : 0.18;

    const progress =

      smoothStep(

        (zone.progress - delay) /

        (1 - delay)
      );

    part.object.position.copy(

      part.originalPosition
    );

    // Move actual imported assembly roots.

    part.object.position.addScaledVector(

      part.offset,

      progress
    );

    // Shells move slightly aside on zoom.

    if (part.config.shell) {

      let fade =
        smoothStep(zone.inspection);

      // The Blender shaft is one continuous
      // object, not several removable shells.

      if (part.id === '01') {

        fade = Math.max(

          fade,

          sections.handle.inspection * 0.85,

          sections.control.inspection,

          sections.lower.inspection,

          sections.power.progress,

          selectedPart?.id === '16' ? 1 : 0
        );

      } else {

        part.object.position.addScaledVector(

          part.offset,

          fade * 0.20
        );
      }

      setPartOpacity(part, fade);
    }

    part.label.visible = selectedPart === part;
    if (part.label.visible) {
      part.label.getWorldPosition(labelPoint).project(camera);
      part.label.element.classList.toggle('label-left', labelPoint.x > 0);
      part.label.element.classList.toggle('label-below', labelPoint.y > 0.66);
      part.label.visible = labelPoint.z >= -1 && labelPoint.z <= 1 &&
        Math.abs(labelPoint.x) < 0.97 && Math.abs(labelPoint.y) < 0.97;
    }
  }

  harness?.update();

  if (laserProjection) {

    laserProjection.visible =

      sections.lower.progress < 0.05 &&

      sections.lower.target < 0.05;
  }
}

// ====================================================
// 26. RESET EVERYTHING
// ====================================================

function frameView(section, amount) {
  if (section === 'all' && amount === 0) {
    cameraGoal = null;
    resetCamera();
    return;
  }

  const bounds = new THREE.Box3();
  const movement = new THREE.Vector3();
  for (const part of parts) {
    if (part.id === '16' || (section !== 'all' && part.config.section !== section)) continue;
    if (section === 'power' && part.id === '01' && selectedPart?.id !== '01') continue;
    const partBounds = part.assembledBounds;
    bounds.union(partBounds);
    movement.fromArray(part.config.offset).multiplyScalar(amount);
    bounds.union(partBounds.clone().translate(movement));
  }
  if (bounds.isEmpty()) return;

  frameBounds(bounds);
}

function frameSelectedPart() {
  if (!selectedPart || selectedPart.id === '16') return;
  const part = selectedPart;
  const delay = part.config.shell ? 0 : 0.18;
  const progress = smoothStep((sections[part.config.section].target - delay) / (1 - delay));
  const movement = new THREE.Vector3(...part.config.offset).multiplyScalar(progress);
  frameBounds(part.assembledBounds.clone().translate(movement));
}

function frameBounds(bounds) {
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const direction = new THREE.Vector3(0.42, 0.12, 1).normalize();
  const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const distance = Math.max(
    size.y / tangent,
    (size.x + size.z * 0.42) / (tangent * camera.aspect)
  ) * 0.64 + size.z * 0.5;
  cameraGoal = {
    center,
    position: center.clone().addScaledVector(direction, Math.max(distance, 0.45))
  };
}

function setView(section, amount, { frame = true, keepSelection = false } = {}) {
  if (!modelReady || hardwarePreviewRequest) return;
  if (!keepSelection && section !== inspector.section &&
      section !== 'all' && selectedPart?.config.section !== section) selectedPart = null;
  for (const [name, zone] of Object.entries(sections)) {
    zone.target = section === 'all' || name === section ? amount : 0;
  }
  inspector.render(section, amount, selectedPart);
  if (frame) frameView(section, amount);
}

function inspectPart(part) {
  if (!part) return;
  const { section } = part.config;
  selectedPart = part;
  const inView = inspector.section === 'all' || inspector.section === section;
  const isOpen = inView && inspector.amount > 0;
  setView(isOpen ? inspector.section : section, isOpen ? inspector.amount : 0.85, {
    frame: !isOpen,
    keepSelection: true
  });
}

function resetAll() {
  selectedPart = null;
  setView('all', 0);
}

window.addEventListener('keydown', event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest?.('input, select, textarea, button')) return;
  if (event.key.toLowerCase() === 'r') resetAll();
  if (event.key.toLowerCase() === 'e') setView('all', inspector.amount > 0 ? 0 : 1);
});

// ====================================================
// 27. RESPONSIVE WINDOW
// ====================================================

function resize() {

  const width = stage.clientWidth;

  const height = stage.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;

  camera.updateProjectionMatrix();

  renderer.setSize(width, height);

  labelRenderer.setSize(width, height);
  if (modelReady && !hardwarePreviewRequest) frameView(inspector.section, inspector.amount);
}

window.addEventListener(
  'resize',
  resize
);

const resizeObserver =
  new ResizeObserver(resize);

resizeObserver.observe(stage);

// ====================================================
// 28. ANIMATION LOOP
// ====================================================

let previousTime = performance.now();

renderer.setAnimationLoop(time => {

  const delta = Math.max(

    0,

    Math.min(

      (time - previousTime) / 1000,

      0.05
    )
  );

  previousTime = time;

  if (cameraGoal) {
    const alpha = prefersReducedMotion.matches ? 1 : 1 - Math.exp(-7 * delta);
    controls.target.lerp(cameraGoal.center, alpha);
    camera.position.lerp(cameraGoal.position, alpha);
    if (camera.position.distanceToSquared(cameraGoal.position) < 0.00001) cameraGoal = null;
  }
  controls.update();

  updateModel(delta);

  renderer.render(scene, camera);

  labelRenderer.render(scene, camera);
});

resize();
