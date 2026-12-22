import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Preserved reusable loader for royal-car-main/assets/models/hunterz-car.glb.
 * Kept unmounted by default to preserve 100% visual parity with the original site.
 */
export function loadHunterzCar(url = '/assets/models/hunterz-car.glb', onProgress) {
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => resolve(gltf),
      (event) => {
        if (typeof onProgress === 'function' && event.total) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      },
      reject
    );
  });
}
