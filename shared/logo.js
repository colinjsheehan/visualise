// The college logo, unaltered, given depth by stacking copies of its outline.
// Without the picture file the group stays empty and the page still works.

import * as THREE from "../vendor/three.module.min.js";

export function createLogo(width, ready) {
  const group = new THREE.Group();
  new THREE.TextureLoader().load(new URL("../brand/epsom-logo.png", import.meta.url).href, (map) => {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const height = (width * map.image.height) / map.image.width, layers = 14, depth = width * 0.06;
    const shape = new THREE.PlaneGeometry(width, height);
    const side = new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial({ map, color: "#7FA9B4", alphaTest: 0.4 }), layers);
    for (let i = 0; i < layers; i++) side.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 0, -(depth * (i + 1)) / layers));
    const front = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    front.position.z = 0.005;
    group.add(side, front);
    ready();
  }, undefined, () => {});
  return group;
}
