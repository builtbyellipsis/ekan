import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EKAN_PARTS, PartId } from '../data/ekanBriefData';
import { loadEkanGlbClone } from '../lib/ekanGlbCache';

export interface ExplodedCaneHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
}

interface ExplodedCane3DProps {
  explode: number; // 0..1
  xrayShells: boolean;
  selectedPart: PartId;
  highlightedParts: PartId[];
  onSelectPart: (partId: PartId) => void;
}

interface ComponentMeta {
  shell: boolean;
  offset: [number, number, number];
}

const COMPONENT_META: Record<string, ComponentMeta> = {
  '01': { shell: true, offset: [-0.75, 0, -0.3] },
  '02': { shell: false, offset: [0, -0.45, 0.4] },
  '03': { shell: true, offset: [0, 0.65, -0.3] },
  '04': { shell: false, offset: [0.5, 0.4, 0.55] },
  '05': { shell: false, offset: [-0.55, 0.55, 0.6] },
  '06': { shell: true, offset: [-0.8, 0, -0.2] },
  '07': { shell: true, offset: [-1.25, 0.15, 0.6] },
  '08': { shell: false, offset: [0.65, 0.25, 0.8] },
  '09': { shell: false, offset: [1.25, -0.05, 0.6] },
  '10': { shell: false, offset: [0.75, -0.45, 0.65] },
  '11': { shell: true, offset: [-0.9, 0.2, 0.5] },
  '12': { shell: false, offset: [0.65, 0.1, 0.8] },
  '13': { shell: false, offset: [0.85, 0.15, 0.75] },
  '14': { shell: false, offset: [1.1, -0.1, 0.6] },
  '15': { shell: false, offset: [-0.8, -0.2, 0.6] },
  '16': { shell: false, offset: [0.95, 0, -0.5] },
};

const NAME_ALIASES: Record<string, string[]> = {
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
  '16': ['cableharness'],
};

function normalizeName(name: string): string {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function findAssemblyId(object: THREE.Object3D): string | null {
  const rawName = String(object.userData?.component_name || object.name || '');
  const numbered = rawName.match(/^(0[1-9]|1[0-6])(?:[\s_.-]|[a-z])/i);
  if (numbered && COMPONENT_META[numbered[1]]) {
    return numbered[1];
  }
  const norm = normalizeName(rawName);
  for (const [id, aliases] of Object.entries(NAME_ALIASES)) {
    if (aliases.includes(norm)) return id;
  }
  return null;
}

function worldOffsetToLocal(object: THREE.Object3D, offset: [number, number, number]): THREE.Vector3 {
  const vec = new THREE.Vector3(...offset);
  if (!object.parent) return vec;
  object.parent.updateWorldMatrix(true, false);
  const origin = object.parent.worldToLocal(new THREE.Vector3(0, 0, 0));
  const end = object.parent.worldToLocal(vec);
  return end.sub(origin);
}

interface RegisteredMaterial {
  material: THREE.MeshStandardMaterial;
  origOpacity: number;
  origTransparent: boolean;
  origDepthWrite: boolean;
  origEmissive: THREE.Color;
  origEmissiveIntensity: number;
}

interface RegisteredPart {
  id: string;
  object: THREE.Object3D;
  shell: boolean;
  originalPosition: THREE.Vector3;
  offset: THREE.Vector3;
  materials: RegisteredMaterial[];
}

export const ExplodedCane3D = React.forwardRef<ExplodedCaneHandle, ExplodedCane3DProps>(
  ({ explode, xrayShells, selectedPart, highlightedParts, onSelectPart }, ref) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [loadPct, setLoadPct] = useState(0);
    const [loaded, setLoaded] = useState(false);
    const [webglFailed, setWebglFailed] = useState(false);
    const [forceFallback, setForceFallback] = useState(false);

    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const modelBoundsRef = useRef<THREE.Box3 | null>(null);
    const partsMapRef = useRef<Map<string, RegisteredPart>>(new Map());
    const wearableMeshRef = useRef<THREE.Mesh | null>(null);

    const stateRef = useRef({
      explode,
      xrayShells,
      selectedPart,
      highlightedParts,
      onSelectPart,
    });
    stateRef.current = { explode, xrayShells, selectedPart, highlightedParts, onSelectPart };

    const frameCamera = (cam: THREE.PerspectiveCamera, ctrl: OrbitControls, bounds: THREE.Box3) => {
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const halfFov = THREE.MathUtils.degToRad(cam.fov / 2);
      const aspect = cam.aspect || 1;
      const vDist = size.y / (2 * Math.tan(halfFov));
      const hDist = size.x / (2 * Math.tan(halfFov) * aspect);
      const dist = Math.max(vDist, hDist) * 1.32;
      const dir = new THREE.Vector3(0.45, 0.12, 1).normalize();
      ctrl.target.copy(center);
      cam.position.copy(center).addScaledVector(dir, dist);
      cam.near = Math.max(size.y * 0.0005, 0.001);
      cam.far = Math.max(size.y * 40, 50);
      cam.updateProjectionMatrix();
      ctrl.update();
    };

    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        const cam = cameraRef.current;
        const ctrl = controlsRef.current;
        if (!cam || !ctrl) return;
        const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
        dir.multiplyScalar(0.8);
        if (dir.length() > 0.25) cam.position.copy(ctrl.target).add(dir);
      },
      zoomOut: () => {
        const cam = cameraRef.current;
        const ctrl = controlsRef.current;
        if (!cam || !ctrl) return;
        const dir = new THREE.Vector3().subVectors(cam.position, ctrl.target);
        dir.multiplyScalar(1.25);
        if (dir.length() < 25) cam.position.copy(ctrl.target).add(dir);
      },
      resetView: () => {
        const cam = cameraRef.current;
        const ctrl = controlsRef.current;
        const bounds = modelBoundsRef.current;
        if (cam && ctrl && bounds) {
          frameCamera(cam, ctrl, bounds);
        }
      },
    }));

    // Update X-ray shells & selected/highlighted emissive accents
    useEffect(() => {
      const selectedMeta = EKAN_PARTS.find((p) => p.id === selectedPart);
      const primaryGlbId = selectedMeta?.glbAssemblyId;
      const highlightedGlbIds = new Set(
        highlightedParts
          .map((pid) => EKAN_PARTS.find((p) => p.id === pid)?.glbAssemblyId)
          .filter((x): x is string => Boolean(x))
      );

      partsMapRef.current.forEach((part, glbId) => {
        const isPrimary = glbId === primaryGlbId;
        const isHighlighted = highlightedGlbIds.has(glbId);

        for (const rec of part.materials) {
          const mat = rec.material;
          if (isPrimary) {
            mat.emissive.set('#e2b478');
            mat.emissiveIntensity = 0.65;
          } else if (isHighlighted) {
            mat.emissive.set('#5eead4');
            mat.emissiveIntensity = 0.45;
          } else {
            mat.emissive.copy(rec.origEmissive);
            mat.emissiveIntensity = rec.origEmissiveIntensity;
          }

          if (xrayShells && part.shell && !isPrimary && !isHighlighted) {
            mat.transparent = true;
            mat.opacity = 0.2;
            mat.depthWrite = false;
          } else {
            mat.transparent = rec.origTransparent;
            mat.opacity = rec.origOpacity;
            mat.depthWrite = rec.origDepthWrite;
          }
          mat.needsUpdate = true;
        }
      });

      if (wearableMeshRef.current) {
        const wMat = wearableMeshRef.current.material as THREE.MeshPhysicalMaterial;
        const isWearSelected = selectedPart === 'wearable_sensor';
        const isWearHi = highlightedParts.includes('wearable_sensor');
        if (isWearSelected) {
          wMat.emissive.set('#e2b478');
          wMat.emissiveIntensity = 0.65;
        } else if (isWearHi) {
          wMat.emissive.set('#5eead4');
          wMat.emissiveIntensity = 0.45;
        } else {
          wMat.emissive.set('#0c2f2c');
          wMat.emissiveIntensity = 0.2;
        }
      }
    }, [selectedPart, highlightedParts, xrayShells, loaded]);

    useEffect(() => {
      const container = containerRef.current;
      if (!container || forceFallback) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglFailed(true);
        return;
      }

      const w = container.clientWidth || 640;
      const h = container.clientHeight || 480;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.28;
      renderer.shadowMap.enabled = true;
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, w / h, 0.01, 200);
      camera.position.set(4, 3, 7);
      cameraRef.current = camera;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.075;
      controls.enableZoom = false; // Keep page scroll smooth; use +/- buttons
      controls.rotateSpeed = 0.7;
      controlsRef.current = controls;

      // Studio lighting matching EKAN.glb + Ice-Teal rim
      scene.add(new THREE.HemisphereLight(0xf3efe7, 0x3b4452, 2.3));
      const key = new THREE.DirectionalLight(0xffffff, 3.2);
      key.position.set(5, 8, 6);
      key.castShadow = true;
      scene.add(key);

      const fill = new THREE.DirectionalLight(0xdce6ff, 2.0);
      fill.position.set(-5, 4, 4);
      scene.add(fill);

      const rim = new THREE.DirectionalLight(0x5eead4, 1.8);
      rim.position.set(2, 5, -5);
      scene.add(rim);

      const rootContainer = new THREE.Group();
      scene.add(rootContainer);

      let wearableMesh: THREE.Mesh | null = null;
      let wearableBaseX = 1.0;
      let glbModel: THREE.Object3D | null = null;
      let disposed = false;

      loadEkanGlbClone((pct) => {
        if (!disposed) setLoadPct(pct);
      })
        .then((glbModel) => {
          if (disposed) return;
          rootContainer.add(glbModel);
          glbModel.updateMatrixWorld(true);

          const fullBounds = new THREE.Box3().setFromObject(glbModel);
          modelBoundsRef.current = fullBounds;
          const size = fullBounds.getSize(new THREE.Vector3());
          const center = fullBounds.getCenter(new THREE.Vector3());
          const modelHeight = Math.max(size.y, 1.0);

          // Collect assembly candidates (prefer parent groups over leaf meshes)
          const candidates: { id: string; object: THREE.Object3D }[] = [];
          glbModel.traverse((obj) => {
            const id = findAssemblyId(obj);
            if (id) candidates.push({ id, object: obj });
          });
          candidates.sort(
            (a, b) =>
              ((a.object as THREE.Mesh).isMesh ? 1 : 0) -
              ((b.object as THREE.Mesh).isMesh ? 1 : 0)
          );

          const map = new Map<string, RegisteredPart>();
          for (const { id, object } of candidates) {
            if (map.has(id)) continue;
            const meta = COMPONENT_META[id];
            const materials: RegisteredMaterial[] = [];

            object.traverse((child) => {
              const mesh = child as THREE.Mesh;
              if (!mesh.isMesh) return;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              mesh.userData.ekanPartId = id;

              if (Array.isArray(mesh.material)) {
                mesh.material = mesh.material.map((m) => m.clone());
              } else if (mesh.material) {
                mesh.material = mesh.material.clone();
              }

              const list = Array.isArray(mesh.material)
                ? mesh.material
                : [mesh.material];
              for (const m of list) {
                const std = m as THREE.MeshStandardMaterial;
                if (!std) continue;
                materials.push({
                  material: std,
                  origOpacity: std.opacity ?? 1,
                  origTransparent: Boolean(std.transparent),
                  origDepthWrite: std.depthWrite ?? true,
                  origEmissive: std.emissive ? std.emissive.clone() : new THREE.Color(0),
                  origEmissiveIntensity: std.emissiveIntensity ?? 0,
                });
              }
            });

            map.set(id, {
              id,
              object,
              shell: meta.shell,
              originalPosition: object.position.clone(),
              offset: worldOffsetToLocal(object, meta.offset),
              materials,
            });
          }
          partsMapRef.current = map;

          // Separate Wearable BLE IMU clip floating cleanly beside the cane
          const wGeom = new THREE.BoxGeometry(
            modelHeight * 0.055,
            modelHeight * 0.075,
            modelHeight * 0.025
          );
          const wMat = new THREE.MeshPhysicalMaterial({
            color: '#5eead4',
            metalness: 0.35,
            roughness: 0.32,
          });
          wearableMesh = new THREE.Mesh(wGeom, wMat);
          wearableBaseX = center.x + modelHeight * 0.26;
          wearableMesh.position.set(wearableBaseX, center.y + modelHeight * 0.14, center.z);
          wearableMesh.userData.ekanPartId = 'wearable_sensor';
          rootContainer.add(wearableMesh);
          wearableMeshRef.current = wearableMesh;

          // Subtle studio floor ring beneath ferrule
          const floorY = fullBounds.min.y - 0.015;
          const ringGeom = new THREE.RingGeometry(modelHeight * 0.08, modelHeight * 0.088, 64);
          ringGeom.rotateX(-Math.PI / 2);
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0xe2b478,
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide,
          });
          const ring = new THREE.Mesh(ringGeom, ringMat);
          ring.position.set(center.x, floorY, center.z);
          rootContainer.add(ring);

          frameCamera(camera, controls, fullBounds);
          setLoaded(true);
        })
        .catch(() => {
          if (!disposed) setWebglFailed(true);
        });

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downPos = { x: 0, y: 0 };

      const onPointerDown = (e: PointerEvent) => {
        downPos = { x: e.clientX, y: e.clientY };
      };

      const onPointerUp = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObject(rootContainer, true);
        for (const hit of hits) {
          const eid = hit.object.userData?.ekanPartId as string | undefined;
          if (!eid) continue;
          if (eid === 'wearable_sensor') {
            stateRef.current.onSelectPart('wearable_sensor');
            return;
          }
          const matchedPart = EKAN_PARTS.find((p) => p.glbAssemblyId === eid);
          if (matchedPart) {
            stateRef.current.onSelectPart(matchedPart.id);
            return;
          }
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      const resizeObs = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nw = Math.max(1, entry.contentRect.width);
        const nh = Math.max(1, entry.contentRect.height);
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      });
      resizeObs.observe(container);

      let rafId = 0;
      const animate = () => {
        rafId = requestAnimationFrame(animate);
        const ex = stateRef.current.explode;
        partsMapRef.current.forEach((part) => {
          const target = part.originalPosition.clone().addScaledVector(part.offset, ex);
          part.object.position.lerp(target, 0.14);
        });
        if (wearableMesh) {
          wearableMesh.position.x = wearableBaseX + ex * 0.25;
        }
        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        resizeObs.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        controls.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [forceFallback]);

    if (webglFailed || forceFallback) {
      return (
        <div className="viewer-canvas-wrap" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <svg
            viewBox="0 0 360 320"
            style={{ width: '100%', height: '86%' }}
            fill="none"
            aria-label="Labeled schematic fallback of the EKAN walking cane assembly"
          >
            <path d="M148 36 C188 32, 206 54, 198 78 C192 98, 166 98, 164 128 L164 286" stroke="#c6cbd4" strokeWidth="12" strokeLinecap="round" />
            <rect x="148" y="108" width="32" height="58" rx="6" fill="#12171d" stroke="#5eead4" strokeWidth="2" />
            <circle cx="164" cy="186" r="8" fill="#e2b478" />
            <line x1="176" y1="54" x2="255" y2="54" stroke="#e2b478" strokeWidth="1.5" />
            <text x="260" y="57" fill="#f3efe7" fontSize="9" fontFamily="monospace">03 Grip + 04/05</text>
            <line x1="180" y1="136" x2="255" y2="136" stroke="#5eead4" strokeWidth="1.5" />
            <text x="260" y="139" fill="#f3efe7" fontSize="9" fontFamily="monospace">06 Control + 08 ESP32</text>
            <line x1="172" y1="186" x2="255" y2="186" stroke="#e2b478" strokeWidth="1.5" />
            <text x="260" y="189" fill="#f3efe7" fontSize="9" fontFamily="monospace">13 ToF + 15 Laser</text>
            <line x1="170" y1="286" x2="255" y2="286" stroke="#c6cbd4" strokeWidth="1.5" />
            <text x="260" y="289" fill="#f3efe7" fontSize="9" fontFamily="monospace">02 Ferrule Tip</text>
          </svg>
          <button
            type="button"
            className="btn-secondary-dark"
            style={{ position: 'absolute', bottom: '0.75rem', right: '0.75rem', padding: '0.38rem 0.8rem', fontSize: '0.72rem' }}
            onClick={() => {
              setWebglFailed(false);
              setForceFallback(false);
            }}
          >
            Switch to 3D
          </button>
        </div>
      );
    }

    return (
      <div
        ref={containerRef}
        className="viewer-canvas-wrap"
        style={{ cursor: 'grab' }}
        aria-label="Interactive exploded 3D EKAN.glb cane model and wearable motion sensor"
      >
        {!loaded && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <span className="mono-tag">Loading EKAN.glb · {loadPct}%</span>
          </div>
        )}
        <button
          type="button"
          className="btn-secondary-dark"
          style={{
            position: 'absolute',
            top: '0.75rem',
            right: '0.75rem',
            padding: '0.32rem 0.7rem',
            fontSize: '0.68rem',
            zIndex: 4,
          }}
          onClick={() => setForceFallback(true)}
        >
          Labeled Schematic Fallback
        </button>
      </div>
    );
  }
);
