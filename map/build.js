// Turns a model's parts into one shape with its colours inside, so a model costs the graphics card one drawing.

import * as THREE from "../vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/addons/RoundedBoxGeometry.js";

const UP = new THREE.Vector3(0, 1, 0), BACK = new THREE.Vector3(1, 0, 0);

function shape(p) {
  const [w, h, d] = p.size;
  switch (p.shape) {
    case "box": return p.sharp || Math.min(w, h, d) < 0.05 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.14);
    case "drum": return new THREE.CylinderGeometry(w, w, h, 28);
    case "cone": return new THREE.ConeGeometry(w, h, 28);
    case "ball": return new THREE.SphereGeometry(1, w > 0.08 ? 18 : 8, w > 0.08 ? 12 : 6).scale(w, h, d);
    case "ring": return new THREE.TorusGeometry(w, h, 8, 32, p.half ? Math.PI : Math.PI * 2);
    case "rod": return new THREE.CylinderGeometry(w, w, length(p), 8, 1);
    case "tip": return new THREE.ConeGeometry(w, length(p), 14);
    case "cut": return new THREE.ExtrudeGeometry(new THREE.Shape(p.points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
  }
  throw new Error(`No shape called ${p.shape}`);
}
const along = (p) => new THREE.Vector3(...p.to).sub(new THREE.Vector3(...p.from));
const length = (p) => along(p).length();

// colours: what each of the kit's colour names is on this pillar.
export function build(parts, colours) {
  const position = [], normal = [], color = [];
  for (const p of parts) {
    const g = shape(p), turn = new THREE.Quaternion();
    if (p.from?.length) turn.setFromUnitVectors(UP, along(p).normalize());
    else if (p.turn) turn.setFromEuler(new THREE.Euler(...p.turn));
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p.at), turn, new THREE.Vector3(1, 1, 1)));
    if (p.lean) g.applyMatrix4(new THREE.Matrix4().makeRotationAxis(BACK, -p.lean).setPosition(0, 0.05, 0.4 * Math.sin(p.lean)));
    const loose = g.index ? g.toNonIndexed() : g, c = colours[p.colour];
    for (const v of loose.attributes.position.array) position.push(v);
    for (const v of loose.attributes.normal.array) normal.push(v);
    for (let i = 0; i < loose.attributes.position.count; i++) color.push(c.r, c.g, c.b);
    g.dispose();
  }
  const whole = new THREE.BufferGeometry();
  for (const [name, list] of Object.entries({ position, normal, color })) whole.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  whole.computeBoundingBox();
  return whole;
}
