
import * as THREE from 'three';


import { OrbitControls }
  from 'three/addons/controls/OrbitControls.js';

import { GLTFLoader }
  from 'three/addons/loaders/GLTFLoader.js';
  import { loadHardware } from './hardware.js';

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

  .ekan-label {
    position: relative;
    max-width: 190px;
    padding: 8px 12px;
    background: rgba(15, 19, 24, 0.91);
    border: 1px solid #708497;
    border-left: 2px solid #b9d9ef;
    border-radius: 5px;
    color: #ffffff;
    pointer-events: none;
  }

  .ekan-label::before {
    content: '';
    position: absolute;
    left: -20px;
    top: 50%;
    width: 19px;
    height: 1px;
    background: #9caeba;
  }

  .ekan-label strong {
    display: block;
    font-size: 11px;
    font-weight: 600;
    line-height: 1.4;
  }

  .ekan-label small {
    display: none;
    margin-top: 5px;
    font-size: 10px;
    line-height: 1.5;
    color: #b7c2ce;
  }

  .ekan-label.close-up small {
    display: block;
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
const hardwareInstallationStatus = new Map();

let model = null;

let modelReady = false;

let activeInspection = null;

let modelHeight = 4.2;

let fullModelBounds = null;

// ====================================================
// 08. BLENDER COMPONENT MAPPING
// ====================================================

// These IDs correspond to the assembly names
// in your Blender Python script.
//
// The original mesh geometry is NOT replaced.

const componentConfig = {

  '01': {
    name: 'Aluminum shaft',
    section: 'power',
    shell: true,
    label: false,
    offset: [-0.75, 0, -0.3],
    description: 'Hollow aluminum structural tube.'
  },

  '02': {
    name: 'Rubber ferrule',
    section: 'lower',
    shell: false,
    label: true,
    offset: [0, -0.45, 0.4],
    description: 'Anti-slip ground-contact support.'
  },

  '03': {
    name: 'Ergonomic grip',
    section: 'handle',
    shell: true,
    label: false,
    offset: [0, 0.65, -0.3],
    description: 'Textured impact-resistant handle.'
  },

  '04': {
    name: 'FSR-402 pressure sensor',
    section: 'handle',
    shell: false,
    label: true,
    offset: [0.5, 0.4, 0.55],
    description:
      'Detects changes in grip force and provides pressure data to the ESP32.'
  },

  '05': {
    name: '10mm haptic motor',
    section: 'handle',
    shell: false,
    label: true,
    offset: [-0.55, 0.55, 0.6],
    description:
      'Produces tactile vibration cues when commanded by the controller.'
  },

  '06': {
    name: 'Control enclosure',
    section: 'control',
    shell: true,
    label: false,
    offset: [-0.8, 0, -0.2],
    description: 'Protective electronics enclosure.'
  },

  '07': {
    name: 'Removable control cover',
    section: 'control',
    shell: true,
    label: false,
    offset: [-1.25, 0.15, 0.6],
    description: 'Removable enclosure faceplate.'
  },

  '08': {
    name: 'ESP32 development board',
    section: 'control',
    shell: false,
    label: true,
    offset: [0.65, 0.25, 0.8],
    description:
      'Processes sensor measurements and coordinates BLE communication and actuator control.'
  },

  '09': {
    name: 'TP4056 charging module',
    section: 'control',
    shell: false,
    label: true,
    offset: [1.25, -0.05, 0.6],
    description:
      'Single-cell lithium-ion charging circuit.'
  },

  '10': {
    name: 'MT3608 boost converter',
    section: 'control',
    shell: false,
    label: true,
    offset: [0.75, -0.45, 0.65],
    description:
      'Raises battery voltage for compatible downstream electronics.'
  },

  '11': {
    name: 'Battery insulation sleeve',
    section: 'power',
    shell: true,
    label: false,
    offset: [-0.9, 0.2, 0.5],
    description:
      'Separates the battery from the conductive metal shaft.'
  },

  '12': {
    name: '18650 Li-ion battery',
    section: 'power',
    shell: false,
    label: true,
    offset: [0.65, 0.1, 0.8],
    description:
      'Rechargeable 3.7V power source inside the aluminum tube.'
  },

  '13': {
    name: 'VL53L0X distance sensor',
    section: 'lower',
    shell: false,
    label: true,
    offset: [0.85, 0.15, 0.75],
    description:
      'Optical time-of-flight ranging for nearby surfaces and obstacles.'
  },

  '14': {
    name: 'MPU-6050 motion sensor',
    section: 'lower',
    shell: false,
    label: true,
    offset: [1.1, -0.1, 0.6],
    description:
      'Measures acceleration and angular velocity for gait analysis.'
  },

  '15': {
    name: 'Green line laser',
    section: 'lower',
    shell: false,
    label: true,
    offset: [-0.8, -0.2, 0.6],
    description:
      'Projects a visual stepping cue as part of the assistive mobility concept.'
  },

  '16': {
    name: 'Internal wiring harness',
    section: 'power',
    shell: false,
    label: true,
    stationary: true,
    offset: [0.95, 0, -0.5],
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

  if (!part.config.label) return;

  const element = document.createElement('div');

  element.className = 'ekan-label';

  const name = document.createElement('strong');

  name.textContent = part.config.name;

  const description =
    document.createElement('small');

  description.textContent =
    part.config.description;

  element.append(name, description);

  const label = new CSS2DObject(element);

  const center = getCenter(part.object);

  center.x += 0.13;

  center.y += 0.04;

  part.object.worldToLocal(center);

  label.position.copy(center);

  label.center.set(0, 0.5);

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

async function replaceHardware(
  id,
  filename,
  rotation = [0, 0, 0]
) {

  // Find the existing component.
  const part = partMap.get(id);

  if (!part) {
    throw new Error(
      'Assembly not found: ' + id
    );
  }

  // Load the realistic STEP model.
  const hardware = await loadHardware(filename);

  const importedBounds = new THREE.Box3().setFromObject(hardware);
  const importedMeshes = [];
  hardware.traverse(object => {
    if (object.isMesh) importedMeshes.push(object);
  });

  if (importedBounds.isEmpty() || importedMeshes.length === 0) {
    throw new Error(`CAD import contains no visible meshes: ${filename}`);
  }

  const root = part.object;

  root.updateWorldMatrix(true, true);

  // Measure the existing component.
  const oldBounds = new THREE.Box3()
    .setFromObject(root);

  const oldCenter = oldBounds.getCenter(
    new THREE.Vector3()
  );

  const oldSize = oldBounds.getSize(
    new THREE.Vector3()
  );

  // Set the orientation of the new component.
  hardware.rotation.set(...rotation);

  hardware.updateMatrixWorld(true);

  const newBounds = new THREE.Box3()
    .setFromObject(hardware);

  const newSize = newBounds.getSize(
    new THREE.Vector3()
  );

  const oldMax = Math.max(
    oldSize.x,
    oldSize.y,
    oldSize.z
  );

  const newMax = Math.max(
    newSize.x,
    newSize.y,
    newSize.z
  );

  if (oldMax <= 0 || newMax <= 0) {
    throw new Error(
      'Invalid component dimensions: ' + filename
    );
  }

  // Do not stretch or shrink CAD to the old simplified envelope.
  // The actual imported dimensions are retained for interference reporting.

  // Align the realistic model with
  // the existing component position.
  const scaledCenter = new THREE.Box3()
    .setFromObject(hardware)
    .getCenter(new THREE.Vector3());

  hardware.position.add(
    oldCenter.clone().sub(scaledCenter)
  );

  hardware.updateMatrixWorld(true);

  // Remove the simplified model.
  // Preserve the existing floating label.
  for (const child of [...root.children]) {

    if (child !== part.label) {
      root.remove(child);
    }

  }

  // Attach the new hardware while
  // preserving its world position.
  root.attach(hardware);

  // Preserve the click-to-explode identity.
  hardware.traverse(object => {

    if (object.isMesh) {

      object.userData.ekanPartId = id;

      object.castShadow = true;
      object.receiveShadow = true;

    }

  });

  // Preserve X-ray functionality.
  part.materials = prepareMaterials(root);

  root.updateWorldMatrix(true, true);

  part.originalCenter = getCenter(root);
  part.hardwareSource = filename;
  part.hardwareDiagnostics = hardware.userData.stepDiagnostics;
  const exceedsEnvelope = [
    newSize.x > oldSize.x * 1.05,
    newSize.y > oldSize.y * 1.05,
    newSize.z > oldSize.z * 1.05
  ].some(Boolean);
  const placementStatus = exceedsEnvelope
    ? 'CAD imported but placement needs correction'
    : 'Actual CAD model successfully installed';
  part.hardwareDiagnostics.placementStatus = placementStatus;
  hardwareInstallationStatus.set(id, {
    status: placementStatus,
    filename,
    diagnostics: hardware.userData.stepDiagnostics,
    originalEnvelopeMeters: oldSize.toArray(),
    importedDimensionsMeters: newSize.toArray()
  });

  console.log(
    'Hardware replaced successfully:',
    filename
  );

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
  const filenames = request === 'all'
    ? hardwarePreviewFiles
    : [decodeURIComponent(request)];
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

    // Detach the original cable harness into its own stationary scene group.
    const harnessPart = partMap.get('16');
    if (harnessPart) {
      stationaryWiring.attach(harnessPart.object);
      harnessPart.originalPosition.copy(harnessPart.object.position);
    }

    // Replace the simplified electronics with the supplied STEP assets.
    // Missing/optional CAD never prevents the original cane from loading.
    const hardwareAssets = [
      ['04', null, 'CAD asset missing'],
      ['05', 'Microdrive Haptic Motor (1).STEP', null],
      ['08', 'ESP32-C3 supermini v5 (1).step', null],
      ['09', null, 'CAD asset missing'],
      ['10', null, 'CAD asset missing'],
      ['12', null, 'No verified 18650 CAD asset; Powerbank is not substituted'],
      ['13', 'TOF Sensor VL53L5CX (1).step', null],
      ['14', 'GY-521_MPU6050 Accelerometer (1).step', null],
      ['15', 'Line Laser (1).step', null]
    ];

    for (const [id, filename, unavailableReason] of hardwareAssets) {
      if (!filename) {
        hardwareInstallationStatus.set(id, {
          status: `${unavailableReason}; Original simplified fallback still being displayed`,
          filename: null
        });
        console.warn(`Hardware ${id}: ${unavailableReason}`);
        continue;
      }

      try {
        await replaceHardware(id, filename);
      } catch (error) {
        hardwareInstallationStatus.set(id, {
          status: 'CAD import failed',
          filename,
          error: error.message
        });
        console.error(`Hardware ${id}: CAD import failed`, error);
      }
    }

    for (const id of Object.keys(componentConfig)) {
      if (!hardwareInstallationStatus.has(id)) {
        hardwareInstallationStatus.set(id, {
          status: 'Original mechanical GLB assembly preserved',
          filename: null
        });
      }
    }

    console.table(
      Object.fromEntries(
        [...hardwareInstallationStatus].map(([id, report]) => [
          id,
          { component: componentConfig[id].name, ...report }
        ])
      )
    );

    // STEP replacement changes the exact bounds and pin locations.
    calculateInspectionZones();

    restoreCalibratedPins();
    createVerifiedWires();

    createStudioFloor();

    createSignalConnections();

    createLaserProjection();

    resetCamera();

    modelReady = true;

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
// 19. STATIONARY PHYSICAL WIRING
// ====================================================

// No synthetic wires are generated until terminal anchors and a source
// schematic are available. The GLB's own cable harness remains part of the
// original assembly and is kept stationary during explode/assemble motion.
const stationaryWiring = new THREE.Group();
stationaryWiring.name = 'Stationary physical wiring';
scene.add(stationaryWiring);

const unresolvedConnections = [
  'FSR-402 terminals to ESP32 header pins',
  'MPU-6050 header pins to ESP32',
  'VL53L0X pins to ESP32',
  'TP4056 terminals to battery and MT3608',
  'MT3608 input/output terminals',
  'vibration motor leads to ESP32',
  'green line laser terminals',
  'battery positive/negative contacts',
  'transistor, resistor and diode terminals'
];

/*
function addSignalConnection(
  startId,
  endId,
  color,
  zones
) {

  // Deprecated: conceptual signal overlays are intentionally disabled.
  // Physical wiring must use verified terminal anchors, never part centers.
  return;

  const start = partMap.get(startId);

  const end = partMap.get(endId);

  if (!start || !end) return;

  const group = new THREE.Group();

  scene.add(group);

  const signalMaterial =
    new THREE.MeshBasicMaterial({

      color,

      transparent: true,

      opacity: 0.45
    });

  const line = new THREE.Mesh(
    new THREE.BufferGeometry(),
    signalMaterial
  );

  group.add(line);

  const particleMaterial =
    new THREE.MeshBasicMaterial({
      color
    });

  const particles = [];

  for (let i = 0; i < 5; i++) {

    const particle = new THREE.Mesh(

      new THREE.SphereGeometry(
        modelHeight * 0.0018,
        12,
        8
      ),

      particleMaterial
    );

    particles.push(particle);

    group.add(particle);
  }

  group.visible = false;

  const connection = {
    group,
    line,
    curve: null,
    startId,
    endId,
    startPin: pinHints[startId] || [0, 0, 1],
    endPin: pinHints[endId] || [0, 0, -1],
    particles,
    zones
  };
  connections.push(connection);
  updateConnectionGeometry(connection);
}
*/

function createSignalConnections() {

  console.warn(
    'Static wiring unresolved: exact terminal anchors and the circuit schematic are not present in the supplied assets.',
    unresolvedConnections
  );
  return;

  /*

  // FSR → ESP32

  addSignalConnection(

    '04',
    '08',

    '#ffcf5c',

    ['handle', 'control']
  );

  // ESP32 → motor

  addSignalConnection(

    '08',
    '05',

    '#55ffad',

    ['handle', 'control']
  );

  // Battery → boost converter

  addSignalConnection(

    '12',
    '10',

    '#ff5b5b',

    ['power', 'control']
  );

  // Charger → battery

  addSignalConnection(

    '09',
    '12',

    '#ff7777',

    ['power', 'control']
  );

  // Boost converter → controller

  addSignalConnection(

    '10',
    '08',

    '#ff5555',

    ['control']
  );

  // Motion sensor → controller

  addSignalConnection(

    '14',
    '08',

    '#57bfff',

    ['lower', 'power', 'control']
  );

  // Distance sensor → controller

  addSignalConnection(

    '13',
    '08',

    '#57bfff',

    ['lower', 'control']
  );

  // Controller → laser

  addSignalConnection(

    '08',
    '15',

    '#55ffad',

    ['lower', 'control']
  );
  */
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

const verifiedWireSpecs = [];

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

function createVerifiedWires() {
  if (!verifiedWireSpecs.length) {
    console.warn(
      'No physical wires generated: verifiedWireSpecs is empty because no source schematic and no complete calibrated connection list are present.'
    );
    return;
  }

  for (const spec of verifiedWireSpecs) {
    const start = calibratedPins.get(`${spec.start.part}:${spec.start.name}`);
    const end = calibratedPins.get(`${spec.end.part}:${spec.end.name}`);

    if (!start?.anchor || !end?.anchor) {
      console.warn('Unresolved physical wire anchors:', spec);
      continue;
    }

    const startPoint = start.anchor.getWorldPosition(new THREE.Vector3());
    const endPoint = end.anchor.getWorldPosition(new THREE.Vector3());
    const route = (spec.route || []).map(point => new THREE.Vector3(...point));
    const curve = new THREE.CatmullRomCurve3([
      startPoint,
      ...route,
      endPoint
    ]);
    const material = new THREE.MeshStandardMaterial({
      color: spec.color || '#20252a',
      roughness: 0.65,
      metalness: 0.05
    });
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, spec.radius || 0.0025, 8, false),
      material
    );
    wire.name = `Physical wire ${spec.start.name} to ${spec.end.name}`;
    stationaryWiring.add(wire);

    const startDistance = startPoint.distanceTo(curve.getPoint(0));
    const endDistance = endPoint.distanceTo(curve.getPoint(1));
    if (startDistance > 0.005 || endDistance > 0.005) {
      console.warn('Wire endpoint validation failed:', {
        wire: wire.name,
        startDistance,
        endDistance
      });
    }
  }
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

    let section = part.config.section;

    // The main tube runs through multiple
    // assemblies. Use the actual click height
    // to identify which section was clicked.

    if (
      id === '01' ||
      id === '16'
    ) {

      let closest = Infinity;

      for (const [name, zone] of
        Object.entries(sections)) {

        if (!zone.available) continue;

        const distance = Math.abs(

          zone.center.y -

          hit.point.y
        );

        if (distance < closest) {

          closest = distance;

          section = name;
        }
      }
    }

    return {

      part,

      section,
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

    const zone = sections[hit.section];

    if (!zone) return;

    // Clicking once explodes the section.
    // Clicking again reassembles it.

    zone.target =

      zone.target > 0.5

        ? 0

        : 1;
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

function updateModel(delta, time) {

  if (!modelReady) return;

  activeInspection = findInspectionZone();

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
      ) < 0.001
    ) {

      zone.progress = zone.target;
    }

    const inspectionTarget =

      activeInspection === name &&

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

    if (part.config.stationary) {
      part.object.position.copy(part.originalPosition);
      continue;
    }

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

          sections.power.progress
        );

      } else {

        part.object.position.addScaledVector(

          part.offset,

          fade * 0.20
        );
      }

      setPartOpacity(part, fade);
    }

    // Reveal labels only during inspection.

    if (part.label) {

      part.label.visible =

        zone.inspection > 0.62 ||

        progress > 0.8;

      const center =
        getCenter(part.object);

      const distance =
        camera.position.distanceTo(center);

      part.label.element.classList.toggle(

        'close-up',

        distance < modelHeight * 0.4
      );
    }
  }

  if (laserProjection) {

    laserProjection.visible =

      sections.lower.progress < 0.05 &&

      sections.lower.target < 0.05;
  }
}

// ====================================================
// 26. RESET EVERYTHING
// ====================================================

function resetAll() {

  for (const zone of
    Object.values(sections)) {

    zone.target = 0;
  }

  resetCamera();
}

// R = reset
// E = explode or assemble the entire model

window.addEventListener(

  'keydown',

  event => {

    const key = event.key.toLowerCase();

    if (key === 'r') {

      resetAll();
    }

    if (key === 'e') {

      const expanded =

        Object.values(sections).some(

          zone => zone.target > 0.5
        );

      for (const zone of
        Object.values(sections)) {

        zone.target = expanded ? 0 : 1;
      }

      resetCamera();
    }
  }
);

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

  const seconds = time / 1000;

  controls.update();

  updateModel(delta, seconds);

  renderer.render(scene, camera);

  labelRenderer.render(scene, camera);
});

resize();
