import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { loadEkanGlbClone } from '../lib/ekanGlbCache';

interface GlbPreviewCanvasProps {
  variant: 'overview' | 'milestone';
  height?: string;
}

const EXPLODE_OFFSETS: Record<string, [number, number, number]> = {
  '01': [-0.55, 0, -0.2],
  '02': [0, -0.35, 0.3],
  '03': [0, 0.45, -0.2],
  '04': [0.4, 0.3, 0.4],
  '05': [-0.45, 0.4, 0.45],
  '06': [-0.6, 0, -0.15],
  '07': [-0.95, 0.12, 0.45],
  '08': [0.5, 0.2, 0.6],
  '09': [0.9, -0.05, 0.45],
  '10': [0.55, -0.35, 0.5],
  '11': [-0.65, 0.15, 0.38],
  '12': [0.5, 0.08, 0.6],
  '13': [0.65, 0.12, 0.55],
  '14': [0.8, -0.08, 0.45],
  '15': [-0.6, -0.15, 0.45],
};

function getAssemblyId(name: string): string | null {
  const m = String(name || '').match(/^(0[1-9]|1[0-6])(?:[\s_.-]|[a-z])/i);
  return m ? m[1] : null;
}

export const GlbPreviewCanvas: React.FC<GlbPreviewCanvasProps> = ({
  variant,
  height = 'min(66vh, 590px)',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [pct, setPct] = useState(0);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const w = container.clientWidth || 520;
    const h = container.clientHeight || 480;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.01, 120);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enableZoom = false; // Keep vertical scroll smooth
    controls.enablePan = false;
    controls.rotateSpeed = 0.65;

    // Side lighting so grip, shaft & electronics enclosure stand out
    scene.add(new THREE.HemisphereLight(0xf3efe7, 0x2c3440, 2.1));

    const sideKey = new THREE.DirectionalLight(0xfff7ea, 3.4);
    sideKey.position.set(6, 7, 4);
    sideKey.castShadow = true;
    scene.add(sideKey);

    const sideFill = new THREE.DirectionalLight(0xcbe4ff, 1.8);
    sideFill.position.set(-6, 4, 3);
    scene.add(sideFill);

    const rim = new THREE.DirectionalLight(
      variant === 'overview' ? 0xe2b478 : 0x5eead4,
      1.65
    );
    rim.position.set(1.5, 4.5, -6);
    scene.add(rim);

    const pivot = new THREE.Group();
    scene.add(pivot);

    let disposed = false;
    let userInteracting = false;

    const onStart = () => {
      userInteracting = true;
    };
    const onEnd = () => {
      userInteracting = false;
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);

    loadEkanGlbClone((p) => {
      if (!disposed) setPct(p);
    })
      .then((model) => {
        if (disposed) return;
        pivot.add(model);
        model.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(model);
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        const modelHeight = Math.max(size.y, 1.0);

        if (variant === 'milestone') {
          const seen = new Set<string>();
          model.traverse((obj) => {
            const id = getAssemblyId(obj.name);
            if (!id || seen.has(id) || !EXPLODE_OFFSETS[id]) return;
            seen.add(id);
            const [ox, oy, oz] = EXPLODE_OFFSETS[id];
            obj.position.x += ox * 0.55;
            obj.position.y += oy * 0.55;
            obj.position.z += oz * 0.55;
          });
        }

        // Projected stepping line along floor plane for Overview
        if (variant === 'overview') {
          const floorY = bounds.min.y - 0.015;
          const beamGeom = new THREE.PlaneGeometry(modelHeight * 0.62, modelHeight * 0.008);
          beamGeom.rotateX(-Math.PI / 2);
          beamGeom.rotateY(Math.PI / 2);
          const beamMat = new THREE.MeshBasicMaterial({
            color: 0xe2b478,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
          });
          const beam = new THREE.Mesh(beamGeom, beamMat);
          beam.position.set(center.x - modelHeight * 0.14, floorY + 0.005, center.z);
          pivot.add(beam);
        }

        const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
        const aspect = w / Math.max(h, 1);
        const vDist = size.y / (2 * Math.tan(halfFov));
        const hDist = size.x / (2 * Math.tan(halfFov) * aspect);
        const dist = Math.max(vDist, hDist) * (variant === 'milestone' ? 1.48 : 1.32);

        const dir =
          variant === 'overview'
            ? new THREE.Vector3(0.55, 0.12, 0.92).normalize()
            : new THREE.Vector3(0.62, 0.16, 0.85).normalize();

        controls.target.copy(center);
        camera.position.copy(center).addScaledVector(dir, dist);
        camera.near = Math.max(size.y * 0.0005, 0.001);
        camera.far = Math.max(size.y * 40, 50);
        camera.updateProjectionMatrix();
        controls.update();

        setLoaded(true);
      })
      .catch(() => {
        if (!disposed) setWebglError(true);
      });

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

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!reducedMotion && !userInteracting) {
        pivot.rotation.y += dt * (variant === 'overview' ? 0.16 : 0.22);
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant]);

  if (webglError) {
    return (
      <div
        style={{
          width: '100%',
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
        }}
      >
        <svg viewBox="0 0 180 320" style={{ height: '90%', width: 'auto' }} fill="none" aria-label="EKAN walking-cane vector schematic">
          <path d="M74 36 C108 32, 126 52, 120 74 C114 92, 90 92, 88 120 L88 292" stroke="#f3efe7" strokeWidth="10" strokeLinecap="round" />
          <rect x="74" y="104" width="28" height="52" rx="6" fill="#12171d" stroke="#5eead4" strokeWidth="2" />
          <line x1="28" y1="298" x2="152" y2="298" stroke="#e2b478" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      style={{
        position: 'relative',
        width: '100%',
        height,
        cursor: 'grab',
      }}
      aria-label="Interactive 3D EKAN.glb cane render"
      role="img"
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
          <span className="mono-tag">Loading EKAN.glb · {pct}%</span>
        </div>
      )}
    </div>
  );
};
