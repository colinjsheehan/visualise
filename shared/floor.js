// A pool of teal light that fades into the background, to stand things on.

import * as THREE from "../vendor/three.module.min.js";

export function createFloor() {
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { colour: { value: new THREE.Color("#0E7F78") } },
    vertexShader: "varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 p; uniform vec3 colour;
      void main() { gl_FragColor = vec4(colour, 0.75 * exp(-dot(p, p) / 420.0));
        #include <colorspace_fragment>
      }`,
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = -1;
  return floor;
}
