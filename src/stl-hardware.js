import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';

export async function loadStlHardware(filename) {
  const url = import.meta.env.BASE_URL + 'components/' + encodeURI(filename);
  const geometry = await new STLLoader().loadAsync(url);
  geometry.computeBoundingBox();
  const positions = geometry.getAttribute('position');
  if (!positions?.count || geometry.boundingBox.isEmpty()) {
    geometry.dispose();
    throw new Error(`Empty STL mesh: ${filename}`);
  }

  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: geometry.hasColors ? 0xffffff : 0xaab3bc,
    vertexColors: Boolean(geometry.hasColors),
    roughness: 0.62,
    metalness: 0.13
  }));
  const component = new THREE.Group();
  component.name = filename;
  component.scale.setScalar(0.001);
  component.add(mesh);
  return component;
}
