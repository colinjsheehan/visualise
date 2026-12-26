// The tree of every call made so far. A lit box is a call that is on the stack
// now; a dark box has finished, and shows the value it returned.

import * as THREE from "../vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/addons/RoundedBoxGeometry.js";
import { Face } from "../shared/stage.js";
import { NAVY, WHITE, YELLOW, waiting, write } from "./look.js";

const ACROSS = 1.75, DOWN = 1.75, WIDTH = 1.55, HEIGHT = 1.05;
const FINISHED = new THREE.Color("#2F3D78");

// Each call without calls of its own takes the next column; a caller sits over the middle of its calls.
function layOut(made) {
  const places = new Map();
  let columns = 0, deepest = 0;
  (function place(call, depth) {
    const under = made.filter((other) => other.parent === call.id).map((other) => place(other, depth + 1));
    const x = under.length ? (under[0].x + under.at(-1).x) / 2 : columns++;
    deepest = Math.max(deepest, depth);
    places.set(call.id, { x, depth });
    return places.get(call.id);
  })(made[0], 0);
  return { places, columns, deepest };
}

function drawCall(g, w, h, name, value, ink) {
  g.fillStyle = ink;
  if (value === "") return write(g, name, w / 2, h / 2 + 3, 62, w - 16, "center");
  write(g, name, w / 2, h * 0.3, 42, w - 16, "center");
  write(g, `= ${value}`, w / 2, h * 0.7, 58, w - 16, "center");
}

export function createTree(made) {
  const { places, columns, deepest } = layOut(made);
  const group = new THREE.Group(), height = deepest * DOWN + HEIGHT;
  const at = ({ x, depth }) => new THREE.Vector3((x - (columns - 1) / 2) * ACROSS, height - HEIGHT / 2 - depth * DOWN, 0);
  const nodes = made.map((call) => {
    const node = new THREE.Group(), place = at(places.get(call.id));
    const box = new THREE.Mesh(new RoundedBoxGeometry(WIDTH, HEIGHT, 0.5, 4, 0.16), new THREE.MeshStandardMaterial({ metalness: 0.25, roughness: 0.3 }));
    const face = new Face(WIDTH - 0.05, HEIGHT - 0.05, drawCall);
    face.mesh.position.z = 0.262;
    node.add(box, face.mesh);
    node.position.copy(place);
    node.scale.setScalar(0.001);
    group.add(node);
    let line = null;
    if (call.parent) {
      const from = at(places.get(call.parent)), gap = place.clone().sub(from);
      line = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, gap.length(), 8), new THREE.MeshBasicMaterial({ color: "#8FA3D9" }));
      line.position.copy(from).addScaledVector(gap, 0.5).setZ(-0.2);
      line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), gap.normalize());
      line.visible = false;
      group.add(line);
    }
    return { id: call.id, node, box, face, line, colour: FINISHED.clone(), goal: FINISHED, size: 0 };
  });
  return {
    group, height, width: columns * ACROSS + 0.3,
    show(frame) {
      nodes.forEach((n) => {
        const call = frame.made.find((c) => c.id === n.id), depth = frame.stack.findIndex((c) => c.id === n.id);
        const running = depth >= 0 && depth === frame.stack.length - 1;
        n.size = call ? 1 : 0;
        if (n.line) n.line.visible = !!call;
        if (!call) return;
        n.goal = depth < 0 ? FINISHED : running ? new THREE.Color(YELLOW) : waiting(depth);
        n.glow = running ? 0.3 : 0.08;
        n.face.set(call.name, call.value ?? "", running ? NAVY : WHITE);
      });
    },
    move(seconds, dt) {
      const k = 1 - Math.exp(-10 * dt);
      let busy = false;
      for (const n of nodes) {
        const size = n.node.scale.x + (n.size - n.node.scale.x) * k;
        n.node.scale.setScalar(Math.max(size, 0.001));
        n.node.visible = size > 0.02;
        n.colour.lerp(n.goal, k);
        n.box.material.color.copy(n.colour);
        n.box.material.emissive.copy(n.colour).multiplyScalar(n.glow ?? 0);
        if (Math.abs(n.size - size) > 0.004 || Math.abs(n.colour.r - n.goal.r) > 0.004) busy = true;
      }
      return busy;
    },
  };
}
