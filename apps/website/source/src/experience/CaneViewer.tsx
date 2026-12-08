import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { loadModelData, ModelData } from './modelData';

let modelPromise: Promise<GLTF> | undefined;
function loadModel() {
  return modelPromise ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/engineering/EKAN-engineering.glb').catch(error => { modelPromise = undefined; throw error; });
}
export interface ViewerHandle { reset: () => void; view: (name: string) => void }
interface Props {
  mode?: 'cane' | 'strap'; explode?: number; cutaway?: boolean; wiring?: boolean;
  selected?: string; highlights?: string[]; tilt?: number; hero?: boolean; theme: string;
  onSelect?: (id: string) => void;
}
export const CaneViewer = forwardRef<ViewerHandle, Props>(function CaneViewer(props, ref) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props); latest.current = props;
  const actions = useRef<{ reset: () => void; view: (name: string) => void }>({ reset() {}, view() {} });
  const [status, setStatus] = useState('Loading the cane…');
  const [failed, setFailed] = useState(false);
  useImperativeHandle(ref, () => ({ reset: () => actions.current.reset(), view: name => actions.current.view(name) }), []);
  useEffect(() => {
    const container = host.current!;
    let disposed = false, frame = 0, model: THREE.Group | undefined, data: ModelData;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' }); }
    catch { setStatus('3D needs WebGL. You can still explore the parts and prices.'); setFailed(true); return; }
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(31, 1, .001, 20);
    camera.position.set(.9, .6, 1.7);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', 'Interactive EKAN cane. Drag to rotate; select parts using the component menu.');
    renderer.domElement.setAttribute('role', 'img');
    const controls = new OrbitControls(camera, renderer.domElement);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    controls.enableDamping = !motion.matches;
    controls.enableZoom = !latest.current.hero;
    controls.enablePan = !latest.current.hero;
    controls.minDistance = .035; controls.maxDistance = 4;
    scene.add(new THREE.HemisphereLight(0xfff6e8, 0x626c80, 2.8));
    for (const [x, y, z, strength] of [[2, 2, 3, 3.2], [-2, 1, -2, 3], [0, 1, -3, 1.5]]) {
      const light = new THREE.DirectionalLight(0xfff3df, strength); light.position.set(x, y, z); scene.add(light);
    }
    const cane = new THREE.Group(), strap = new THREE.Group(); scene.add(cane, strap);
    const parts = new Map<string, THREE.Object3D>();
    const materials: { id: string; mat: THREE.MeshStandardMaterial; emissive: THREE.Color; opacity: number }[] = [];
    let goal: { position: THREE.Vector3; target: THREE.Vector3 } | undefined;
    let previousMode = '', previousSelection = '', previousExplode = -1, amount = 0, ready = false;
    let fitTimer: ReturnType<typeof setTimeout> | undefined;
    const modeMatches = (id: string) => (data.assembly[id].zone === 'strap') === (latest.current.mode === 'strap');
    function fit(ids?: string[], direction = [.55, .12, 1]) {
      if (!ready) return;
      const box = new THREE.Box3();
      for (const [id, part] of parts) if (modeMatches(id) && !id.endsWith('harness') && (!ids || ids.includes(id))) box.expandByObject(part);
      if (box.isEmpty()) return;
      const center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
      const distance = Math.max(size.y, size.x / camera.aspect, size.z) * .5 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (latest.current.hero ? 1.12 : 1.3);
      goal = { target: center, position: center.clone().addScaledVector(new THREE.Vector3(...direction).normalize(), Math.max(distance, .065)) };
      if (motion.matches || previousMode === '') { camera.position.copy(goal.position); controls.target.copy(goal.target); controls.update(); goal = undefined; }
    }
    actions.current = { reset: () => fit(), view: name => fit(undefined, ({ front: [0, .04, 1], side: [1, .04, .001], top: [0, 1, .001] } as Record<string, number[]>)[name] ?? [.55, .12, 1]) };
    const resize = new ResizeObserver(() => {
      const { width, height } = container.getBoundingClientRect();
      camera.aspect = width / Math.max(height, 1); camera.updateProjectionMatrix(); renderer.setSize(width, height);
      if (!latest.current.selected) fit();
    }); resize.observe(container);
    controls.addEventListener('start', () => { goal = undefined; });
    const pointer = new THREE.Vector2(), ray = new THREE.Raycaster(); let down: number[] | undefined;
    const onDown = (e: PointerEvent) => { down = [e.clientX, e.clientY]; };
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || !ready) { down = undefined; return; }
      down = undefined;
      const rect = container.getBoundingClientRect(); pointer.set((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1);
      ray.setFromCamera(pointer, camera);
      for (const hit of ray.intersectObjects([...parts.values()].filter(p => p.visible), true)) {
        let object: THREE.Object3D | null = hit.object;
        while (object && !parts.has(object.userData.componentId)) object = object.parent;
        if (object && !object.userData.componentId.endsWith('harness')) { latest.current.onSelect?.(object.userData.componentId); break; }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);
    const contextLost = (event: Event) => { event.preventDefault(); setStatus('3D paused. Reload the page to reopen the cane.'); setFailed(true); };
    renderer.domElement.addEventListener('webglcontextlost', contextLost);
    Promise.all([loadModel(), loadModelData()]).then(([gltf, loadedData]) => {
      if (disposed) return;
      data = loadedData; model = gltf.scene.clone(true); scene.add(model);
      model.traverse(object => { if (data.assembly[object.userData.componentId] && object.userData.assembledPosition) parts.set(object.userData.componentId, object); });
      for (const [id, part] of parts) {
        (data.assembly[id].zone === 'strap' ? strap : cane).attach(part);
        part.position.fromArray(data.assembly[id].assembledPosition);
        part.traverse(object => {
          if (!(object instanceof THREE.Mesh)) return;
          const original = Array.isArray(object.material) ? object.material : [object.material];
          const cloned = original.map(material => {
            const mat = material.clone() as THREE.MeshStandardMaterial;
            if (/EKAN[_ ]logo/i.test(object.name)) { mat.color.setRGB(.085, .08, .07); mat.roughness=1; mat.metalness=0; mat.emissive?.set(0); }
            materials.push({ id, mat, emissive: mat.emissive?.clone() ?? new THREE.Color(), opacity: mat.opacity }); return mat;
          });
          object.material = Array.isArray(object.material) ? cloned : cloned[0];
        });
      }
      ready = true; setStatus(''); fit();
      container.dataset.ready = 'true'; container.dataset.partCount = String(parts.size);
    }).catch(error => { if (!disposed) { console.error(error); setFailed(true); setStatus('The cane couldn’t load. Reload to try again; part details remain available.'); } });
    let last = 0;
    function animate(time: number) {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const dt = Math.min((time - last) / 1000, .05); last = time;
      if (ready) {
        const p = latest.current, mode = p.mode ?? 'cane', explode = p.explode ?? 0;
        amount = motion.matches ? explode : THREE.MathUtils.damp(amount, explode, 8, dt);
        if (Math.abs(amount - explode) < .0001) amount = explode;
        cane.visible = mode === 'cane'; strap.visible = mode === 'strap';
        cane.rotation.x = THREE.MathUtils.degToRad(p.tilt ?? 0);
        controls.enableZoom = !p.hero; controls.enablePan = !p.hero;
        const highlight = new Set(p.selected ? [p.selected] : p.highlights ?? []);
        for (const [id, part] of parts) {
          const m = data.assembly[id];
          part.position.fromArray(m.assembledPosition).addScaledVector(new THREE.Vector3(...m.explodeOffset), amount * amount * (3 - 2 * amount));
          part.visible = modeMatches(id) && (!id.endsWith('harness') || Boolean(p.wiring && amount < .005));
        }
        for (const { id, mat, emissive, opacity } of materials) {
          mat.emissive?.copy(emissive);
          if (highlight.has(id)) mat.emissive?.setRGB(.38, .19, .055).multiplyScalar(motion.matches ? .8 : .65 + Math.sin(time / 650) * .15);
          const inspectingInternal = Boolean(p.selected && !data.assembly[p.selected]?.shell);
          const transparent = data.assembly[id].shell && (p.cutaway || Boolean(p.highlights?.length) || inspectingInternal);
          const nextOpacity = transparent ? .12 : opacity;
          if (mat.opacity !== nextOpacity) { mat.opacity = nextOpacity; mat.transparent = nextOpacity < 1; mat.depthWrite = !transparent; mat.needsUpdate = true; }
        }
        if (mode !== previousMode) { fit(); previousMode = mode; previousSelection = ''; }
        if (explode !== previousExplode) { clearTimeout(fitTimer); fitTimer = setTimeout(() => fit(latest.current.selected ? [latest.current.selected] : undefined), motion.matches ? 0 : 600); previousExplode = explode; }
        if ((p.selected ?? '') !== previousSelection) { previousSelection = p.selected ?? ''; if (p.selected) fit([p.selected]); else fit(); }
        if (goal) {
          const alpha = motion.matches ? 1 : 1 - Math.exp(-8 * dt);
          camera.position.lerp(goal.position, alpha); controls.target.lerp(goal.target, alpha);
          if (camera.position.distanceTo(goal.position) < .00001) goal = undefined;
        }
        container.dataset.mode = mode; container.dataset.explode = String(amount.toFixed(2));
      }
      controls.update(); renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(animate);
    return () => {
      disposed = true; cancelAnimationFrame(frame); clearTimeout(fitTimer); resize.disconnect(); controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onDown); renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      materials.forEach(({ mat }) => mat.dispose()); renderer.dispose(); renderer.domElement.remove(); scene.clear();
    };
  }, []);
  return <div className={`cane-stage ${props.hero ? 'cane-stage--hero' : ''}`}>
    <div className="cane-canvas" ref={host} />
    {status && <div className={`model-status ${failed ? 'model-status--error' : ''}`} role="status">{!failed && <span className="loading-ring" />}{status}</div>}
    {!status && <span className="orbit-hint">Drag to rotate{!props.hero && ' · Scroll to zoom'}</span>}
  </div>;
});
