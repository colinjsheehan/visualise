// The three pegs and the discs of the Towers of Hanoi.

import * as THREE from "../vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/addons/RoundedBoxGeometry.js";
import { Face, still } from "../shared/stage.js";
import { NAVY, WHITE, write } from "./look.js";

const APART = 4.3, THICK = 0.56, BASE = 0.45;
const COLOURS = ["#F0806A", "#F3C969", "#35B79A", "#3D8BE0", "#8A63E8"]; // smallest disc first
const ease = (t) => t * t * (3 - 2 * t);
const NAMES = ["A", "B", "C"];

export function createPegs(pegs) {
  const count = Object.values(pegs).flat().length, tall = Math.max(count, 3) * THICK + 0.7, group = new THREE.Group();
  const plate = new THREE.Mesh(new RoundedBoxGeometry(APART * 3, BASE, 3.6, 4, 0.12), new THREE.MeshStandardMaterial({ color: "#2C3A7A", metalness: 0.2, roughness: 0.5 }));
  plate.position.y = BASE / 2;
  group.add(plate);
  NAMES.forEach((name, i) => {
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, tall, 20), new THREE.MeshStandardMaterial({ color: "#B9C4E6", metalness: 0.5, roughness: 0.35 }));
    peg.position.set((i - 1) * APART, BASE + tall / 2, 0);
    const label = new Face(0.8, 0.8, (g, w, h, text) => { g.fillStyle = WHITE; write(g, text, w / 2, h / 2 + 2, 84, w, "center"); });
    label.set(name);
    label.mesh.position.set((i - 1) * APART, BASE + tall + 0.5, 0);
    group.add(peg, label.mesh);
  });
  const discs = Array.from({ length: count }, (_, i) => {
    const radius = 0.75 + (i * 1.2) / Math.max(count - 1, 1), disc = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({ color: COLOURS[i], emissive: COLOURS[i], emissiveIntensity: 0.12, metalness: 0.2, roughness: 0.3 });
    disc.add(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, THICK - 0.06, 48), material));
    const number = new Face(0.6, 0.5, (g, w, h, text) => { g.fillStyle = NAVY; write(g, text, w / 2, h / 2 + 2, 60, w, "center"); });
    number.set(i + 1);
    number.mesh.position.z = radius + 0.01;
    disc.add(number.mesh);
    group.add(disc);
    return { disc, from: null, to: new THREE.Vector3(), began: 0, length: 0 };
  });
  const high = BASE + tall + 1.1;
  let now = 0;
  return {
    group, height: high + THICK / 2, width: APART * 3 + 0.2,
    show(frame, ms) {
      NAMES.forEach((name, i) => frame.pegs[name].forEach((n, level) => {
        const d = discs[n - 1], place = new THREE.Vector3((i - 1) * APART, BASE + THICK * (level + 0.5), 0);
        if (place.equals(d.to)) return;
        d.from = ms ? d.to.clone() : null;
        d.to = place;
        if (!ms || still.matches) { d.from = null; d.disc.position.copy(place); }
        d.began = now;
        d.length = Math.min(1.1, ms / 1000);
      }));
    },
    move(seconds) {
      now = seconds;
      let busy = false;
      for (const d of discs) {
        if (!d.from) continue;
        // Up off one peg, across, and down onto the other.
        const t = Math.min(1, (seconds - d.began) / d.length), up = ease(Math.min(1, t / 0.35)), across = ease(Math.min(1, Math.max(0, (t - 0.25) / 0.5))), down = ease(Math.max(0, (t - 0.65) / 0.35));
        d.disc.position.set(d.from.x + (d.to.x - d.from.x) * across, t < 0.65 ? d.from.y + (high - d.from.y) * up : high + (d.to.y - high) * down, 0);
        if (t === 1) d.from = null;
        busy = true;
      }
      return busy;
    },
  };
}
