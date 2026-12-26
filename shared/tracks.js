// Flat copper tracks: a ribbon along a line of points, painted by a small
// shader as several lanes with packets of light running along them.

import * as THREE from "../vendor/three.module.min.js";

// A strip of triangles along the points, mitred at each corner.
// uv.x is the distance along the track, uv.y goes from 0 to 1 across it.
export function ribbon(points, width, y) {
  const p = points.map(([x, z]) => new THREE.Vector2(x, z));
  const position = [], uv = [], index = [];
  let along = 0;
  p.forEach((point, i) => {
    const before = i ? point.clone().sub(p[i - 1]).normalize() : null;
    const after = i < p.length - 1 ? p[i + 1].clone().sub(point).normalize() : null;
    const heading = (before && after ? before.clone().add(after) : before ?? after).normalize();
    const side = new THREE.Vector2(-heading.y, heading.x);
    const stretch = before && after ? 1 / Math.max(0.5, heading.dot(after)) : 1;
    if (i) along += point.distanceTo(p[i - 1]);
    for (const s of [-0.5, 0.5]) {
      position.push(point.x + side.x * s * width * stretch, y, point.y + side.y * s * width * stretch);
      uv.push(along, s + 0.5);
    }
    if (i) { const n = i * 2; index.push(n - 2, n - 1, n, n, n - 1, n + 1); }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

const VERTEX = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const FRAGMENT = `
  varying vec2 vUv;
  uniform float lanes, lit, direction, time;
  uniform vec3 colour, idle;
  void main() {
    float across = vUv.y * lanes;
    float fromMiddle = abs(fract(across) - 0.5) * 2.0;
    float soft = max(fwidth(across) * 2.0, 0.02);
    float line = 1.0 - smoothstep(0.5 - soft, 0.5 + soft, fromMiddle);
    float packet = fract(vUv.x * 0.16 - time * direction * 0.9 + floor(across) * 0.37);
    vec3 bright = colour * (0.75 + 2.6 * pow(packet, 7.0));
    gl_FragColor = vec4(mix(idle, bright, lit), line);
    #include <colorspace_fragment>
  }`;

export function track(points, { width, lanes, colour, idle, y, time }) {
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { lanes: { value: lanes }, lit: { value: 0 }, direction: { value: 1 }, time, colour: { value: new THREE.Color(colour) }, idle: { value: new THREE.Color(idle) } },
  });
  return new THREE.Mesh(ribbon(points, width, y), material);
}
