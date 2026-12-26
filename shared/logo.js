// The college logo, unaltered, pinned to the top right corner of the picture.
// Without the picture file nothing shows and the page still works.

import * as THREE from "../vendor/three.module.min.js";

const SHAPE = 916 / 1024; // the height of the picture for a width of 1

// Add the logo to the camera, so it always faces straight out and never moves.
export function createLogo(ready) {
  const material = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false });
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(1, SHAPE), material);
  logo.visible = false;
  logo.renderOrder = 10;
  new THREE.TextureLoader().load(new URL("../brand/epsom-logo.png", import.meta.url).href, (map) => {
    map.colorSpace = THREE.SRGBColorSpace;
    material.map = map;
    material.needsUpdate = logo.visible = true;
    ready();
  }, undefined, () => {});
  // The same size on every page, in a picture this many pixels wide and high.
  logo.place = (camera, wide, high) => {
    const away = 10, pixel = (2 * away * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / high;
    const width = wide < 500 ? 64 : 88, height = width * SHAPE;
    logo.scale.setScalar(width * pixel);
    logo.position.set((wide / 2 - 18 - width / 2) * pixel, (high / 2 - 14 - height / 2) * pixel, -away);
  };
  return logo;
}
