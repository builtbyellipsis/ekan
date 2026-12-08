import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

let glbScenePromise: Promise<THREE.Group> | null = null;

/**
 * Fetches and parses /models/EKAN.glb once, returning a fresh cloned THREE.Group
 * for each 3D viewport so multiple sections share one network fetch.
 */
export function loadEkanGlbClone(
  onProgress?: (pct: number) => void
): Promise<THREE.Group> {
  if (!glbScenePromise) {
    glbScenePromise = new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      loader.load(
        '/models/EKAN.glb',
        (gltf) => {
          resolve(gltf.scene);
        },
        (evt) => {
          if (onProgress && evt.total > 0) {
            onProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
          }
        },
        (err) => {
          glbScenePromise = null;
          reject(err);
        }
      );
    });
  }

  return glbScenePromise.then((scene) => scene.clone(true));
}
