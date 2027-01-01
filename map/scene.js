// Draws the map: a plate for each section, a pillar for each topic, and arcs to the topics before and after.

import * as THREE from "../vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/addons/RoundedBoxGeometry.js";
import { createStage, discard, Face, FONT, still } from "../shared/stage.js";
import { createFloor } from "../shared/floor.js";
import { NAVY, PALE, TEAL, CORAL, YELLOW, WHITE, IDLE } from "../shared/pieces.js";
import { around, PILLAR, PLATE } from "./layout.js";

const TITLE = '"Perpetua", "Perpetua MT", "Spectral", Georgia, serif';
export const COLOUR = { 1: PALE, 2: "#B9C6EE", 3: TEAL, 4: CORAL, now: YELLOW };
const FROM = { map: { turn: 0, elevation: 0.8 }, section: { turn: 0, elevation: 1.02 } };
const TALL = 2; // pillars stand this much taller on the whole map, where there is no writing to hide

// Split text into lines no wider than width.
function wrap(g, text, width) {
  const lines = [];
  for (const word of text.split(" ")) {
    const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && g.measureText(longer).width <= width) lines[lines.length - 1] = longer; else lines.push(word);
  }
  return lines;
}

// Text as large as fits, over as many lines as it needs.
function fit(g, text, [x, y, w, h], { size, weight = "700", font = FONT, align = "center" }) {
  let lines;
  do {
    g.font = `${weight} ${size}px ${font}`;
    lines = wrap(g, text, w);
  } while ((lines.length * size * 1.12 > h || lines.some((line) => g.measureText(line).width > w)) && (size -= 1) > 10);
  g.textAlign = align;
  g.textBaseline = "middle";
  lines.forEach((line, i) => g.fillText(line, align === "left" ? x : x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * size * 1.12));
}

const topFace = (g, w, h, text, ink) => { g.fillStyle = ink; fit(g, text, [10, 10, w - 20, h - 20], { size: 34 }); };
function plateFace(g, w, h, number, name) {
  g.fillStyle = WHITE;
  g.font = `600 ${h * 0.98}px ${TITLE}`;
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillText(number, 8, h / 2 + 4);
  const left = 26 + g.measureText(number).width;
  fit(g, name, [left, 0, w - left - 6, h], { size: 74, weight: "600", font: TITLE, align: "left" });
}
function signFace(g, w, h, text) {
  g.font = `700 64px ${FONT}`;
  const wide = Math.min(w, g.measureText(text).width + 56);
  g.fillStyle = WHITE;
  g.beginPath();
  g.moveTo((w - wide) / 2, 0); g.lineTo((w + wide) / 2, 0); g.lineTo((w + wide) / 2, h); g.lineTo((w - wide) / 2, h);
  g.fill();
  g.fillStyle = NAVY;
  fit(g, text, [(w - wide) / 2 + 14, 0, wide - 28, h], { size: 64 });
}
const flat = (face, x, y, z) => { face.mesh.rotation.x = -Math.PI / 2; face.mesh.position.set(x, y, z); return face.mesh; };

// plan: what layout() made. topics: Map of id to { name }. tapped is called with a section number or a topic id.
export function createMap(host, { plan, topics, colour, tapped, level = null }) {
  const pillars = new Map();
  let arcs = null, signs = [], chosen = null, grown = still.matches ? 1 : 0, drawn = 1, tall = TALL, goal = TALL;

  const stage = createStage(host, {
    background: NAVY, fixedLevel: level,
    move(seconds, dt) {
      let moving = false;
      if (grown < 1) { grown = Math.min(1, grown + dt / 1.3); moving = true; }
      if (tall !== goal) {
        const step = (still.matches ? 9 : dt / 0.8) * (TALL - 1);
        tall = tall < goal ? Math.min(goal, tall + step) : Math.max(goal, tall - step);
        moving = true;
      }
      for (const p of pillars.values()) {
        const t = Math.min(1, Math.max(0, grown * 1.6 - p.late)), up = 1 - (1 - t) ** 3;
        p.group.scale.y = Math.max(0.01, up) * tall;
      }
      if (arcs && drawn < 1) {
        drawn = Math.min(1, drawn + dt / 0.7);
        for (const { line, head } of arcs.userData.all) {
          line.geometry.setDrawRange(0, Math.floor((line.geometry.index.count * drawn) / 3) * 3);
          head.visible = drawn === 1;
        }
        moving = true;
      }
      return moving;
    },
    pick(ray) {
      const hit = ray.intersectObjects(solid, false)[0]?.object.userData;
      if (!hit) return;
      tapped(hit.topic ?? hit.section, hit.section);
    },
  });
  const solid = [], shape = new RoundedBoxGeometry(PLATE.w, 0.35, PLATE.d, 3, 0.14);
  const floor = createFloor();
  floor.position.y = -0.6;
  stage.scene.add(floor);

  for (const section of plan) {
    const plate = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color: IDLE, metalness: 0.2, roughness: 0.45 }));
    plate.position.set(section.x, -0.18, section.z);
    plate.userData = { section: section.n };
    const name = new Face(PLATE.w - 0.5, 1.25, plateFace);
    Object.assign(section, { face: name, plate });
    stage.scene.add(plate, flat(name, section.x, 0.01, section.z + PLATE.d / 2 - 0.85));
    solid.push(plate);
    for (const pillar of section.pillars) {
      const own = colour(pillar.id, section.n), group = new THREE.Group();
      const material = new THREE.MeshStandardMaterial({ color: own, metalness: 0.15, roughness: 0.38, emissive: own, emissiveIntensity: 0.06 });
      const box = new THREE.Mesh(new RoundedBoxGeometry(PILLAR, pillar.h, PILLAR, 3, 0.1), material);
      box.position.y = pillar.h / 2;
      box.userData = { section: section.n, topic: pillar.id };
      const top = new Face(PILLAR - 0.06, PILLAR - 0.06, topFace);
      group.add(box, flat(top, 0, pillar.h + 0.012, 0));
      group.position.set(pillar.x, 0, pillar.z);
      stage.scene.add(group);
      solid.push(box);
      pillars.set(pillar.id, { ...pillar, section: section.n, group, material, own, top, late: ((pillar.x + 20) / 40) * 0.5 });
    }
  }
  const dark = (own) => own === TEAL;
  function write() { // once the fonts have loaded
    for (const s of plan) s.face.set(s.n, s.name);
    for (const [id, p] of pillars) p.top.set(topics.get(id).name, dark(p.own) && id !== chosen ? WHITE : NAVY);
    stage.wake();
  }

  // An arrow from one pillar to another. It leaves and lands at the back of the top, clear of the writing.
  function arc(from, to) {
    const side = Math.abs(from.x - to.x) < 0.5 ? PILLAR * 0.42 : 0; // one behind the other: go round the side
    const end = (p) => new THREE.Vector3(p.x + side, p.h + 0.08, p.z - PILLAR * 0.36), a = end(from), b = end(to), far = a.distanceTo(b);
    const middle = a.clone().lerp(b, 0.5).setY(Math.max(a.y, b.y) + 0.9 + far * 0.28).add(new THREE.Vector3(side, 0, 0)), thick = 0.045 + far * 0.004;
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALE).multiplyScalar(1.5) });
    const head = new THREE.Mesh(new THREE.ConeGeometry(thick * 3.2, thick * 8, 20), material), down = b.clone().sub(middle).normalize();
    const neck = b.clone().addScaledVector(down, -thick * 7);
    head.position.copy(b).addScaledVector(down, -thick * 4);
    head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), down);
    const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, middle, neck), 48, thick, 10), material);
    return { line, head };
  }

  const box = ([left, right, back, front], top) => new THREE.Box3(new THREE.Vector3(left, 0, back), new THREE.Vector3(right, top, front));

  // Show the whole map, one section, or one topic with the topics before and after it.
  function show({ section = null, topic = null, before = [], after = [] }, seconds = 1.1) {
    if (arcs) discard(arcs);
    signs.forEach((s) => { s.mesh.removeFromParent(); s.dispose(); });
    arcs = null; signs = []; chosen = topic;
    const near = new Set([topic, ...before, ...after]);
    for (const [id, p] of pillars) {
      const lit = topic ? near.has(id) : !section || p.section === section;
      const own = id === topic ? WHITE : p.own;
      p.material.color.set(own);
      p.material.emissive.set(own);
      p.material.emissiveIntensity = id === topic ? 0.55 : lit ? 0.06 : 0;
      p.material.color.multiplyScalar(lit || p.section === section ? 1 : 0.45);
      p.top.mesh.visible = p.section === section;
    }
    goal = section ? 1 : TALL;
    for (const s of plan) { // the other sections step back
      s.face.mesh.visible = !section || s.n === section;
      s.plate.material.color.set(IDLE).multiplyScalar(s.face.mesh.visible ? 1 : 0.5);
    }
    write();
    if (topic) {
      const at = pillars.get(topic);
      arcs = new THREE.Group();
      const all = [...before.map((id) => arc(pillars.get(id), at)), ...after.map((id) => arc(at, pillars.get(id)))];
      for (const { line, head } of all) arcs.add(line, head);
      arcs.userData = { all };
      stage.scene.add(arcs);
      drawn = still.matches ? 1 : 0;
    }
    if (!section) return stage.look(box(around(plan, { w: PLATE.w + 0.6, d: PLATE.d + 0.4 }), 1.5), FROM.map, seconds);
    const home = plan.find((s) => s.n === section), far = [...before, ...after].map((id) => pillars.get(id)).filter((p) => p.section !== section);
    const [l, r, b, f] = around([home], { w: PLATE.w + 0.5, d: PLATE.d + 0.3 });
    const whole = far.length ? around(far.map((p) => plan.find((s) => s.n === p.section)), { w: PLATE.w + 1, d: PLATE.d }) : [l, r, b, f];
    const view = [Math.min(l, whole[0]), Math.max(r, whole[1]), Math.min(b, whole[2]), Math.max(f, whole[3])];
    const size = Math.max((view[1] - view[0]) / 19, (view[3] - view[2]) / 17, 0.7); // signs stay readable from far away
    const stacked = {}; // signs in one section stand on top of each other
    for (const p of far.length ? [...far, pillars.get(topic)] : []) {
      const up = stacked[p.section] = (stacked[p.section] ?? -1) + 1, over = plan.find((s) => s.n === p.section);
      const sign = new Face(7, 0.72, signFace);
      sign.set(topics.get(p.id).name);
      sign.mesh.scale.setScalar(size);
      sign.mesh.rotation.x = -FROM.section.elevation;
      sign.mesh.position.set(over.x, 2.2 + 0.85 * size * up, over.z - PLATE.d / 2 - 0.5 * size * up);
      sign.mesh.material.depthTest = false;
      sign.mesh.renderOrder = 5;
      stage.scene.add(sign.mesh);
      signs.push(sign);
    }
    stage.look(box(view, 1.6), FROM.section, seconds);
  }
  document.fonts?.load(`600 40px "Spectral"`).then(write, () => {});
  return { show };
}
