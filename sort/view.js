// Draws an array as a row of 3D bars. It decides nothing about searching or
// sorting: it is given frames, and slides every bar to where the frame says it is.

import * as THREE from "../vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/addons/RoundedBoxGeometry.js";
import { createStage, discard, Face, FONT, still } from "../shared/stage.js";
import { createLogo } from "../shared/logo.js";
import { track } from "../shared/tracks.js";

const NAVY = "#1A2241", YELLOW = "#F3C969", CORAL = "#F0806A", PALE = "#82C9BE";
// Small numbers are violet and large ones green, so sorted data shows as one smooth sweep of colour.
const RAMP = ["#8A5BE6", "#3D74E8", "#0FA3C4", "#14B384", "#9BE8B4"].map((c) => new THREE.Color(c));
const GAP = 1.36, WIDTH = 1.14, DEPTH = 1.14, LANE = 0.86;

const ease = (t) => t * t * (3 - 2 * t);
const { clamp } = THREE.MathUtils;
const rampColour = (t) => {
  const at = clamp(t, 0, 1) * (RAMP.length - 1), i = Math.min(RAMP.length - 2, Math.floor(at));
  return RAMP[i].clone().lerp(RAMP[i + 1], at - i);
};

const words = (size, colour) => (g, w, h, text) => {
  g.font = `700 ${size}px ${FONT}`;
  g.fillStyle = colour;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2 + size * 0.04, w - 8);
};

// A label with a point on top, for First, Mid, Last, Index and Position.
function drawPointer(g, w, h, text, colour) {
  g.font = `700 74px ${FONT}`;
  const width = Math.min(w - 4, g.measureText(text).width + 44), r = 16, x = (w - width) / 2, top = 20, bottom = h - 3;
  g.fillStyle = colour;
  g.beginPath(); // roundRect is missing on older iPads
  g.moveTo(w / 2, 0);
  g.lineTo(w / 2 + 20, top);
  g.arcTo(x + width, top, x + width, bottom, r);
  g.arcTo(x + width, bottom, x, bottom, r);
  g.arcTo(x, bottom, x, top, r);
  g.arcTo(x, top, w / 2, top, r);
  g.lineTo(w / 2 - 20, top);
  g.fill();
  g.fillStyle = NAVY;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, (top + bottom) / 2 + 4, width - 16);
}

// One array on its own stand. "tall" is the height of its tallest bar.
function createRow(data, { tall, pointers, title, target, time }) {
  const group = new THREE.Group();
  const n = data.length, most = Math.max(...data, target ?? 0);
  const x = (index) => (index - (n - 1) / 2) * GAP;
  const height = (value) => 1.05 + (value / most) * (tall - 1.05);
  const halfWidth = (n / 2) * GAP + 1.5, front = 1.15;
  const lanes = title ? 1 : pointers.length, standHeight = 0.95 + lanes * LANE;

  // The stand: a dark block with a glossy top, and a thin line of light around the edge.
  const block = new THREE.Mesh(new THREE.PlaneGeometry(halfWidth * 2, standHeight), new THREE.MeshStandardMaterial({ color: "#2C3A7A", roughness: 0.6, envMapIntensity: 0 }));
  block.position.set(0, -standHeight / 2, front);
  const sides = [-1, 1].map((s) => {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(front * 2, standHeight), block.material);
    side.rotation.y = (s * Math.PI) / 2;
    side.position.set(s * halfWidth, -standHeight / 2, 0);
    return side;
  });
  const under = new THREE.Mesh(new THREE.PlaneGeometry(halfWidth * 2, front * 2), new THREE.MeshBasicMaterial({ color: "#141B38" }));
  under.rotation.x = -Math.PI / 2;
  under.position.y = -standHeight + 0.01;
  const glass = new THREE.Mesh(under.geometry.clone(), new THREE.MeshStandardMaterial({ color: "#24316A", metalness: 0.4, roughness: 0.25, transparent: true, opacity: 0.62 }));
  glass.rotation.x = -Math.PI / 2;
  const [l, r, f] = [halfWidth - 0.08, halfWidth - 0.08, front - 0.08];
  const edge = track([[-l + 0.4, -f], [r, -f], [r, f], [-l, f], [-l, -f + 0.4], [-l + 0.4, -f]], { width: 0.1, lanes: 1, colour: PALE, idle: PALE, y: 0.02, time });
  group.add(block, ...sides, under, glass, edge);

  const label = (face, px, py) => { face.mesh.position.set(px, py, front + 0.02); group.add(face.mesh); return face; };
  for (let i = 0; i < n; i++) label(new Face(1.2, 0.7, words(66, "#C6E3DE")), x(i), -0.47).set(i);
  if (title) label(new Face(5.4, 0.9, words(82, "#ffffff")), 0, -1.3).set(title);
  const markers = pointers.map((name, i) => {
    const face = label(new Face(2.7, 0.8, drawPointer), x(0), -0.95 - LANE * (i + 0.45));
    face.set(name, name === "Mid" ? YELLOW : PALE);
    face.mesh.visible = false;
    return { name, mesh: face.mesh, x: x(0), goal: x(0) };
  });

  // A line at the height of the item being looked for: it meets the top of a bar only when they are equal.
  if (target !== undefined) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(halfWidth * 2, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: new THREE.Color(YELLOW).multiplyScalar(1.25), transparent: true, opacity: 0.85 }));
    line.position.set(0, height(target), front - 0.4);
    const tag = new Face(1.5, 1, (g, w, h, text) => {
      g.fillStyle = YELLOW;
      g.beginPath();
      g.arc(h / 2, h / 2, h / 2 - 3, Math.PI / 2, -Math.PI / 2);
      g.arc(w - h / 2, h / 2, h / 2 - 3, -Math.PI / 2, Math.PI / 2);
      g.fill();
      words(92, NAVY)(g, w, h, text);
    });
    tag.set(target);
    tag.mesh.position.set(-halfWidth + 0.35, height(target), front - 0.3);
    tag.mesh.renderOrder = 2;
    group.add(line, tag.mesh);
  }

  const bars = data.map((value, item) => {
    const h = height(value), base = rampColour((value - Math.min(...data)) / Math.max(1, most - Math.min(...data)));
    const holder = new THREE.Group();
    const box = new THREE.Mesh(new RoundedBoxGeometry(WIDTH, h, DEPTH, 4, 0.14), new THREE.MeshStandardMaterial({ color: base, metalness: 0.25, roughness: 0.3 }));
    box.position.y = h / 2;
    const number = new Face(1.1, 0.9, (g, w, hh, text, ink) => words(92, ink)(g, w, hh, text));
    number.mesh.position.set(0, 0.56, DEPTH / 2 + 0.012);
    holder.add(box, number.mesh);
    // The same bar upside down under the glass looks like a reflection.
    const deep = Math.min(h, standHeight - 0.05);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(WIDTH - 0.06, deep, DEPTH - 0.06), new THREE.MeshBasicMaterial({ color: base, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 })); // the offset stops its edges showing through the stand
    mirror.position.y = -deep / 2;
    // Light on the glass under a bar that has reached its place.
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(GAP - 0.04, front * 2 - 0.3), new THREE.MeshBasicMaterial({ color: PALE, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.012;
    group.add(holder, mirror, pad);
    return { holder, box, number, mirror, pad, base, h, colour: base.clone(), glow: 0, padGlow: 0, from: new THREE.Vector3(), to: new THREE.Vector3(x(item), 0, 0), orbit: 0, hop: 0 };
  });
  group.traverse((o) => (o.frustumCulled = false));

  let began = 0, length = 0, born = null, party = null, now = 0, last = null;

  const place = (bar) => {
    const t = length ? ease(clamp((now - began) / length, 0, 1)) : 1;
    bar.holder.position.lerpVectors(bar.from, bar.to, t);
    bar.holder.position.z += bar.orbit * Math.sin(Math.PI * t);
  };

  function show(frame, ms) {
    const before = last;
    last = frame;
    for (const bar of bars) { place(bar); bar.from.copy(bar.holder.position); bar.orbit = 0; }
    const gap = frame.slots.indexOf(null);
    frame.slots.forEach((item, index) => { if (item !== null) bars[item].to.set(x(index), 0, 0); });
    if (frame.held !== null) bars[frame.held].to.set(x(gap), tall + 0.35, 0);
    // In a swap one bar goes round the front and the other round the back.
    if (before && frame.move.length === 2) {
      const moved = frame.move.map((index) => bars[frame.slots[index]]);
      if (moved.some((bar) => bar.from.distanceTo(bar.to) > 0.1)) { moved[0].orbit = -1.5; moved[1].orbit = 1.5; }
    }
    began = now;
    length = still.matches ? 0 : ms / 1000;

    const out = (index) => frame.range && (index < frame.range[0] || index > frame.range[1]);
    const lit = (list, index) => list.includes(index);
    bars.forEach((bar, item) => {
      const index = item === frame.held ? gap : frame.slots.indexOf(item);
      const held = item === frame.held, found = frame.result !== null && lit(frame.done, index);
      const colour = found ? PALE : held || lit(frame.move, index) ? CORAL : lit(frame.compare, index) ? YELLOW : null;
      bar.goal = colour ? new THREE.Color(colour) : out(index) ? new THREE.Color("#2E3B70") : bar.base;
      bar.glowGoal = found ? 0.95 : colour ? 0.42 : 0.06;
      bar.padGoal = !held && lit(frame.done, index) ? 0.5 : 0;
      const dark = colour || bar.base.g > 0.42; // navy numbers on the light bars
      bar.number.set(data[item], out(index) && !colour ? "#9FB0D6" : dark ? NAVY : "#ffffff");
    });
    for (const m of markers) {
      const value = frame.vars[m.name];
      const appear = value !== undefined && !m.mesh.visible;
      m.mesh.visible = value !== undefined;
      if (value !== undefined) m.goal = x(value);
      if (appear) m.x = m.goal;
    }
    party = frame.keys.includes("end") && !still.matches ? now : null;
  }

  function move(seconds, dt) {
    now = seconds;
    born ??= seconds;
    let busy = seconds - began < length;
    const follow = still.matches ? 1 : 1 - Math.exp(-14 * dt);
    bars.forEach((bar) => {
      place(bar);
      const order = (bar.to.x + halfWidth) / (halfWidth * 2);
      // Bars grow out of the stand at the start, and a wave runs along them when a sort finishes.
      const age = still.matches ? 9 : seconds - born - order * 0.6;
      const grow = age <= 0 ? 0.001 : Math.min(1, 1 - Math.exp(-6 * age) * Math.cos(9 * age));
      if (age < 1.2) busy = true;
      bar.holder.scale.y = age < 1.2 ? Math.max(0.001, grow) : 1;
      bar.number.mesh.visible = age > 0.12;
      const wave = party === null ? 0 : (seconds - party - order * 0.9) / 0.45;
      const hop = wave > 0 && wave < 1 ? Math.sin(Math.PI * wave) : 0;
      if (party !== null && wave < 1) busy = true;
      bar.holder.position.y += hop * 0.9;
      bar.colour.lerp(bar.goal, follow);
      bar.glow += (bar.glowGoal - bar.glow) * follow;
      bar.padGlow += (bar.padGoal - bar.padGlow) * follow;
      if (Math.abs(bar.glowGoal - bar.glow) > 0.004 || Math.abs(bar.padGoal - bar.padGlow) > 0.004) busy = true;
      bar.box.material.color.copy(bar.colour);
      bar.box.material.emissive.copy(bar.colour).multiplyScalar(bar.glow + hop * 0.9);
      bar.mirror.material.color.copy(bar.colour).multiplyScalar(0.75);
      const p = bar.holder.position;
      bar.mirror.position.x = bar.pad.position.x = p.x;
      bar.mirror.position.z = p.z;
      bar.mirror.visible = p.y < 0.6 && age > 0.2;
      bar.pad.material.opacity = bar.padGlow;
    });
    for (const m of markers) {
      m.x += (m.goal - m.x) * follow;
      if (Math.abs(m.goal - m.x) > 0.005) busy = true;
      m.mesh.position.x = m.x;
    }
    return busy;
  }
  return { group, show, move, halfWidth, standHeight, front };
}

export function createView(host, fixedLevel = null) {
  const time = { value: 0 };
  let rows = [], restAt = 0;
  const stage = createStage(host, {
    background: NAVY, fixedLevel,
    move(seconds, dt) {
      time.value = seconds;
      const busy = rows.map((row) => row.move(seconds, dt)).some(Boolean);
      return busy || (!still.matches && performance.now() < restAt); // the light on the edge rests after a while
    },
  });
  const wake = () => { restAt = performance.now() + 12000; stage.wake(); };

  // A floor that fades into the background, and the logo standing behind.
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
  stage.scene.add(floor);
  const logo = createLogo(4.4, wake);
  stage.scene.add(logo);

  return {
    // rows: [{ data, pointers, title, target }], from the top one down.
    load(list) {
      rows.forEach((row) => discard(row.group));
      const race = list.length > 1, tall = race ? 3.3 : 5.4;
      const lifts = list.some((r) => r.lifts);
      rows = list.map((r) => createRow(r.data, { ...r, tall, time }));
      const [first] = rows, step = tall * 2 + first.standHeight + 0.8;
      rows.forEach((row, i) => {
        row.group.position.set(0, (rows.length - 1 - i) * step, (i - rows.length + 1) * 2.6);
        stage.scene.add(row.group);
      });
      floor.position.y = -first.standHeight - 0.02;
      const top = (rows.length - 1) * step + tall * (lifts && !race ? 2 : 1) + 0.5;
      const box = new THREE.Box3(new THREE.Vector3(-first.halfWidth, -first.standHeight - 0.1, -first.front), new THREE.Vector3(first.halfWidth, top + (race ? 2.6 : 0.9), first.front));
      logo.position.set(first.halfWidth * 0.62, top + (race ? 1.5 : lifts ? -1.2 : 1.6), -7);
      logo.scale.setScalar(race ? 0.75 : 1);
      logo.rotation.set(0, -0.3, 0);
      stage.look(box, { turn: 0.16, elevation: 0.24 });
      wake();
    },
    show(frames, ms) { rows.forEach((row, i) => row.show(frames[i], ms)); wake(); },
  };
}
