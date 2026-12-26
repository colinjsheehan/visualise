// Draws a list of things: boxes, arrows, curved links and labels. They are matched by id
// from one frame to the next, so each one glides to its new place, appears or fades away.

import * as THREE from "../vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/addons/RoundedBoxGeometry.js";
import { createStage, discard, Face, FONT, still } from "./stage.js";
import { createFloor } from "./floor.js";

const NAVY = "#1A2241";

function write(g, text, x, y, size, width, align = "center") {
  do g.font = `700 ${size}px ${FONT}`; while (g.measureText(text).width > width && (size -= 3) > 20);
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillText(text, { left: 4, center: x, right: 2 * x - 4 }[align], y);
}

// What is written on the front of a box.
const STYLES = {
  big(g, w, h, ink, text) {
    g.fillStyle = ink;
    write(g, text, w / 2, h / 2 + 4, Math.min(100, h * 0.72), w - 20);
  },
  // Data on the left, pointer on the right.
  pair(g, w, h, ink, data, pointer) {
    g.fillStyle = ink;
    g.globalAlpha = 0.45;
    g.fillRect(w * 0.56, h * 0.14, 3, h * 0.72);
    g.globalAlpha = 1;
    write(g, data, w * 0.29, h / 2 + 4, 92, w * 0.5);
    write(g, pointer, w * 0.78, h / 2 + 4, 66, w * 0.36);
  },
  // Data above, left and right pointers below.
  node(g, w, h, ink, data, left, right) {
    g.fillStyle = ink;
    write(g, data, w / 2, h * 0.33, 84, w - 20);
    if (data === "") return;
    g.globalAlpha = 0.45;
    g.fillRect(w * 0.1, h * 0.6, w * 0.8, 3);
    g.fillRect(w / 2 - 1, h * 0.6, 3, h * 0.32);
    g.globalAlpha = 1;
    write(g, left, w * 0.28, h * 0.79, 56, w * 0.4);
    write(g, right, w * 0.72, h * 0.79, 56, w * 0.4);
  },
};

// The shapes of the gates, as in the exam, pointing right. Each is about 2 wide and 1.6 tall.
const GATES = {
  AND(s) { s.moveTo(-1, -0.8); s.lineTo(0.1, -0.8); s.absarc(0.1, 0, 0.8, -Math.PI / 2, Math.PI / 2); s.lineTo(-1, 0.8); },
  OR(s) { s.moveTo(-1, -0.8); s.quadraticCurveTo(0.35, -0.85, 0.95, 0); s.quadraticCurveTo(0.35, 0.85, -1, 0.8); s.quadraticCurveTo(-0.5, 0, -1, -0.8); },
  NOT(s) { s.moveTo(-0.8, -0.75); s.lineTo(0.75, 0); s.lineTo(-0.8, 0.75); },
};
const BODY = { AND: "AND", NAND: "AND", OR: "OR", NOR: "OR", XOR: "OR", NOT: "NOT" };

const solid = () => new THREE.MeshStandardMaterial({ metalness: 0.22, roughness: 0.32, transparent: true, opacity: 0 });

function makeBox(thing) {
  const { w, h, d, style } = thing, group = new THREE.Group(), material = solid();
  const box = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, 0.13), material);
  if (style === "none") { material.depthWrite = false; box.renderOrder = -0.5; } // glass, so what is inside shows
  group.add(box);
  const face = STYLES[style] ? new Face(w - 0.1, h - 0.1, STYLES[style]) : null;
  if (face) { face.mesh.position.z = d / 2 + 0.012; group.add(face.mesh); }
  return {
    group, materials: [material],
    dress(t) {
      face?.set(t.ink, ...t.text);
      this.glow = t.glow ?? 0.06;
    },
    fade(opacity) { material.opacity = opacity; if (face) face.mesh.material.opacity = Math.min(1, opacity * 1.3); },
  };
}

function makeArrow(thing) {
  const group = new THREE.Group(), arrow = new THREE.Group(), material = solid(), long = 0.95;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 24), material), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, long - 0.5, 16), material);
  head.position.y = -0.28;
  shaft.position.y = -0.5 - (long - 0.5) / 2;
  arrow.add(head, shaft);
  const wide = 0.42 * thing.text.length + 0.3;
  const face = new Face(wide, 0.8, (g, w, h, text) => { g.fillStyle = "#ffffff"; write(g, text, w / 2, h / 2 + 2, 74, w); });
  face.set(thing.text);
  group.add(arrow, face.mesh);
  return {
    group, materials: [material], glow: 0.35, turned: null,
    dress(t) { this.turn = (t.angle * Math.PI) / 180; },
    move(k) {
      if (this.turned === null) this.turned = this.turn;
      let gap = this.turn - this.turned;
      gap = Math.atan2(Math.sin(gap), Math.cos(gap)); // the short way round
      this.turned += gap * k;
      const x = Math.cos(this.turned), y = Math.sin(this.turned);
      arrow.rotation.z = this.turned - Math.PI / 2;
      face.mesh.position.set(-x * (long + 0.12 + wide * 0.44 * Math.abs(x)), -y * (long + 0.42), 0.1);
      return Math.abs(gap) > 0.005;
    },
    fade(opacity) { material.opacity = face.mesh.material.opacity = opacity; },
  };
}

// bar: true draws a line over the text, which means NOT.
function makeLabel({ w = 0.9, size = 60, align = "center", bar = false }) {
  const group = new THREE.Group(), face = new Face(w, (size / 60) * (bar ? 0.72 : 0.6), (g, wide, high, text, colour) => { g.fillStyle = colour; write(g, text, wide / 2, high / 2 + (bar ? 6 : 2), size, wide, align); if (bar) g.fillRect((wide - g.measureText(text).width) / 2, 2, g.measureText(text).width, 5); });
  group.add(face.mesh);
  return { group, materials: [], dress(t) { face.set(t.text, t.ink ?? "#A9B8E6"); }, fade(opacity) { face.mesh.material.opacity = opacity; } };
}

function makeGate({ gate }) {
  const group = new THREE.Group(), material = solid(), shape = new THREE.Shape();
  GATES[BODY[gate]](shape);
  shape.closePath();
  const deep = { depth: 0.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 20 };
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, deep), material);
  body.position.z = -0.25;
  group.add(body);
  if (gate === "NAND" || gate === "NOR" || gate === "NOT") { // the small circle means NOT
    const dot = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.07, 10, 24), material);
    dot.position.x = gate === "NOT" ? 1 : 1.18;
    group.add(dot);
  }
  if (gate === "XOR") {
    const back = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-1.28, -0.8, 0), new THREE.Vector3(-0.78, 0, 0), new THREE.Vector3(-1.28, 0.8, 0)), 16, 0.07, 8), material);
    group.add(back);
  }
  const face = new Face(1.5, 0.6, (g, w, h, text, ink) => { g.fillStyle = ink; write(g, text, w / 2, h / 2 + 2, 58, w); });
  face.mesh.position.set(gate === "NOT" ? -0.25 : -0.08, 0, 0.32);
  group.add(face.mesh);
  return { group, materials: [material], dress(t) { face.set(gate, t.ink); this.glow = t.glow ?? 0.06; }, fade(opacity) { material.opacity = face.mesh.material.opacity = opacity; } };
}

function makeBall({ r }) {
  const group = new THREE.Group(), material = solid(), face = new Face(r * 1.7, r * 1, STYLES.big);
  group.add(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), material), face.mesh);
  face.mesh.position.z = r + 0.02;
  return { group, materials: [material], dress(t) { face.set(t.ink, ...t.text); this.glow = t.glow ?? 0.06; }, fade(opacity) { material.opacity = face.mesh.material.opacity = opacity; } };
}

// A tube through a list of points: a wire, or a curve if there are many. It does not glide.
function makeWire({ thick = 0.055 }) {
  const group = new THREE.Group(), material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }), tube = new THREE.Mesh(new THREE.BufferGeometry(), material);
  let drawn = "";
  group.add(tube);
  return {
    group, materials: [material], flat: true,
    dress({ points, bright, z = 0 }) {
      this.bright = bright;
      if (points.join() === drawn) return;
      drawn = points.join();
      const path = new THREE.CurvePath(), at = points.map(([x, y]) => new THREE.Vector3(x, y, z));
      at.slice(1).forEach((p, i) => path.add(new THREE.LineCurve3(at[i], p)));
      tube.geometry.dispose();
      tube.geometry = new THREE.TubeGeometry(path, Math.min(400, points.length * 14), thick, 8);
    },
    fade(opacity) { material.opacity = opacity * (this.bright ?? 1); },
  };
}

// Many small blocks side by side, drawn in one go: the pixels of an image. colours has one for each, row by row
// from the top. null leaves a gap.
function makePixels({ columns, rows, size }) {
  const group = new THREE.Group(), count = columns * rows, material = solid();
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(size * 0.94, size * 0.94, 0.5), material, count);
  const place = new THREE.Matrix4(), colour = new THREE.Color();
  group.add(blocks);
  return {
    group, materials: [], glow: 0,
    dress({ colours }) {
      colours.forEach((c, i) => {
        const x = ((i % columns) - (columns - 1) / 2) * size, y = ((rows - 1) / 2 - Math.floor(i / columns)) * size;
        blocks.setMatrixAt(i, c === null ? place.makeScale(0, 0, 0) : place.makeTranslation(x, y, 0));
        blocks.setColorAt(i, colour.set(c ?? "#000000"));
      });
      blocks.instanceMatrix.needsUpdate = blocks.instanceColor.needsUpdate = true;
    },
    fade(opacity) { material.opacity = opacity; },
  };
}

// A curved arrow. Its two ends and its bend glide separately, so it can swing from one node to another.
function makeLink(thing) {
  const group = new THREE.Group(), material = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
  const tube = new THREE.Mesh(new THREE.BufferGeometry(), material), tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 16), material);
  const ends = (t) => [...t.from, ...t.to, t.bend], UP = new THREE.Vector3(0, 1, 0);
  let now = null, goal = ends(thing), thick = thing.thick ?? 0.06, drawn = 0;
  group.add(tube);
  if (thing.tip !== false) group.add(tip);
  return {
    group, materials: [material], flat: true,
    dress(t) { goal = ends(t); this.bright = t.bright; thick = t.thick ?? 0.06; },
    move(k) {
      const far = now ? Math.max(...goal.map((g, i) => Math.abs(g - now[i]))) : 1;
      if (far < 0.004 && thick === drawn) return false;
      drawn = thick;
      now = now ? now.map((n, i) => n + (goal[i] - n) * k) : goal;
      const [x1, y1, x2, y2, bend] = now, a = new THREE.Vector3(x1, y1, 0), b = new THREE.Vector3(x2, y2, 0);
      const up = new THREE.Vector3(0, bend * 1.3, 0), lean = bend ? up : thing.straight ? b.clone().sub(a).multiplyScalar(0.33) : new THREE.Vector3(0, (y2 - y1) * 0.35, 0);
      const curve = new THREE.CubicBezierCurve3(a, a.clone().add(lean), bend ? b.clone().add(up) : b.clone().sub(lean), b);
      const along = curve.getTangent(1);
      tip.position.copy(b).addScaledVector(along, -0.2);
      tip.quaternion.setFromUnitVectors(UP, along);
      tube.geometry.dispose();
      tube.geometry = new THREE.TubeGeometry(curve, 28, thick, 8);
      return true;
    },
    fade(opacity) { material.opacity = opacity * (this.bright ?? 1); },
  };
}

const MAKE = { box: makeBox, arrow: makeArrow, label: makeLabel, link: makeLink, gate: makeGate, ball: makeBall, wire: makeWire, pixels: makePixels };

// tapped(id) is called when someone clicks or taps a thing.
export function createView(host, fixedLevel = null, tapped = null) {
  const things = new Map();
  let leaving = [], framed = null;
  const stage = createStage(host, { background: NAVY, fixedLevel, move, pick: tapped && ((ray) => {
    for (const { object } of ray.intersectObjects([...things.values()].map((m) => m.group))) {
      for (const [id, m] of things) { let o = object; while (o && o !== m.group) o = o.parent; if (o) return tapped(id); }
    }
  }) });
  const floor = createFloor();
  stage.scene.add(floor);

  function add(t) {
    const made = MAKE[t.kind](t), start = t.from && t.kind === "box" ? t.from : t;
    Object.assign(made, { place: new THREE.Vector3(), colour: new THREE.Color(t.colour), goal: new THREE.Color(), seen: 0, seenGoal: 1 });
    if (!made.flat) made.group.position.set(start.x, start.y, start.z);
    stage.scene.add(made.group);
    things.set(t.id, made);
    return made;
  }

  function move(seconds, dt) {
    const k = still.matches ? 1 : 1 - Math.exp(-7.5 * dt);
    let busy = false;
    for (const m of [...things.values(), ...leaving]) {
      if (!m.flat) {
        m.group.position.lerp(m.place, k);
        if (m.group.position.distanceTo(m.place) > 0.004) busy = true;
      }
      if (m.move?.(k)) busy = true;
      m.seen += (m.seenGoal - m.seen) * k;
      m.colour.lerp(m.goal, k);
      for (const material of m.materials) {
        material.color.copy(m.colour);
        material.emissive?.copy(m.colour).multiplyScalar(m.glow ?? 0.06);
      }
      m.fade(m.seen);
      if (Math.abs(m.seenGoal - m.seen) > 0.01 || Math.abs(m.colour.g - m.goal.g) + Math.abs(m.colour.r - m.goal.r) > 0.006) busy = true;
    }
    leaving = leaving.filter((m) => {
      if (m.seen > 0.02) return true;
      discard(m.group);
      return false;
    });
    return busy;
  }

  return {
    clear() {
      [...things.values(), ...leaving].forEach((m) => discard(m.group));
      things.clear();
      leaving = [];
    },
    show({ things: wanted, box: [left, bottom, right, top], elevation }) {
      const ids = new Set(wanted.map((t) => t.id));
      for (const [id, m] of things) {
        if (ids.has(id)) continue;
        m.seenGoal = 0;
        leaving.push(m);
        things.delete(id);
      }
      for (const t of wanted) {
        const m = things.get(t.id) ?? add(t);
        m.dress(t);
        if (!m.flat) m.place.set(t.x, t.y, t.z);
        if (t.colour) m.goal.set(t.colour);
        m.seenGoal = t.opacity ?? 1;
      }
      const frame = [left, bottom, right, top].join();
      if (frame !== framed) {
        framed = frame;
        floor.position.y = bottom - 0.1;
        stage.look(new THREE.Box3(new THREE.Vector3(left, bottom, -1), new THREE.Vector3(right, top, 1)), { turn: -0.16, elevation });
      }
      stage.wake();
    },
  };
}
