// Draws the call stack as a pile of 3D frames, with the tree of calls or the
// Hanoi pegs above it when the program has them. It decides nothing about the
// program: it is given frames of the trace, and moves each call to its place.

import * as THREE from "../vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/addons/RoundedBoxGeometry.js";
import { createStage, discard, Face, still } from "../shared/stage.js";
import { createFloor } from "../shared/floor.js";
import { NAVY, WHITE, YELLOW, CORAL, PALE, waiting, write } from "./look.js";
import { createTree } from "./tree.js";
import { createPegs } from "./pegs.js";

const WIDTH = 9, HEIGHT = 1.15, DEPTH = 3, STEP = 1.27, SCREEN = 3.6;

const { clamp } = THREE.MathUtils;
const ease = (t) => t * t * (3 - 2 * t);

function drawFrame(g, w, h, name, n, note, ink) {
  const y = h / 2 + 3;
  g.fillStyle = ink;
  write(g, name, 24, y, 74, w * 0.4);
  write(g, `n = ${n}`, w * 0.54, y, 74, w * 0.2, "center");
  write(g, note, w - 24, y, 74, w * 0.31, "right");
}

function createCall(call, depth) {
  const group = new THREE.Group();
  const box = new THREE.Mesh(new RoundedBoxGeometry(WIDTH, HEIGHT, DEPTH, 4, 0.14), new THREE.MeshStandardMaterial({ metalness: 0.25, roughness: 0.3, transparent: true, opacity: 0 }));
  const face = new Face(WIDTH - 0.2, HEIGHT - 0.1, drawFrame);
  face.mesh.position.z = DEPTH / 2 + 0.012;
  group.add(box, face.mesh);
  group.position.set(0, (depth + 1) * STEP + 3, 0);
  return { id: call.id, depth, group, box, face, colour: new THREE.Color(YELLOW), goal: new THREE.Color(YELLOW), place: new THREE.Vector3(), tilt: 0, seen: 0, seenGoal: 1 };
}

// The screen that OUTPUT writes to. It shows the newest lines when there are too many.
function drawScreen(g, w, h, lines, rows) {
  g.fillStyle = PALE;
  write(g, "Output", 26, 46, 58, w - 40);
  g.fillStyle = WHITE;
  const list = lines ? lines.split(" ") : [], gap = (h - 100) / rows;
  list.slice(-rows).forEach((line, i) => write(g, line, 26, 100 + gap * (i + 0.5), Math.min(76, gap * 0.82), w - 40));
}

export function createView(host, fixedLevel = null) {
  let set = null, calls = [], leaving = [], token = null, now = 0;
  const base = new THREE.Group(), ball = new THREE.Group();

  // The value that a function hands back.
  const light = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1, 0.5, 4, 0.24), new THREE.MeshBasicMaterial({ color: new THREE.Color(CORAL).multiplyScalar(1.25) }));
  const number = new Face(1.6, 0.9, (g, w, h, text) => { g.fillStyle = NAVY; write(g, text, w / 2, h / 2 + 3, 84, w - 16, "center"); });
  number.mesh.position.z = 0.26;
  ball.add(light, number.mesh);
  ball.visible = false;

  const stage = createStage(host, { background: NAVY, fixedLevel, move });
  const floor = createFloor();
  floor.position.y = -HEIGHT / 2 - 0.02;
  stage.scene.add(floor, base, ball);

  const main = new THREE.Mesh(new RoundedBoxGeometry(WIDTH + 0.8, HEIGHT, DEPTH + 0.8, 4, 0.14), new THREE.MeshStandardMaterial({ color: "#2C3A7A", metalness: 0.2, roughness: 0.5 }));
  const mainFace = new Face(WIDTH + 0.5, HEIGHT - 0.1, (g, w, h, text) => {
    g.fillStyle = PALE;
    write(g, "Main program", 26, h / 2 + 3, 62, w * 0.4);
    g.fillStyle = WHITE;
    write(g, text, w - 26, h / 2 + 3, 70, w * 0.56, "right");
  });
  mainFace.mesh.position.z = DEPTH / 2 + 0.412;
  base.add(main, mainFace.mesh);

  const words = (frame) => {
    frame.stack.forEach((call, i) => {
      const running = i === frame.stack.length - 1;
      calls[i].face.set(call.name, call.n, call.note, running || frame.full ? NAVY : WHITE);
    });
    mainFace.set(frame.main);
  };

  function show(frame, ms) {
    if (token) { words(token.frame); token = null; ball.visible = false; }
    const smooth = ms > 0 && !still.matches;
    while (calls.length && calls.at(-1).id !== frame.stack[calls.length - 1]?.id) {
      const gone = calls.pop();
      gone.seenGoal = 0;
      gone.place.x += 5;
      leaving.push(gone);
    }
    frame.stack.slice(calls.length).forEach((call) => {
      const made = createCall(call, calls.length);
      calls.push(made);
      stage.scene.add(made.group);
    });
    calls.forEach((c, i) => {
      // A stack that has overflowed leans over, more at the top than at the bottom.
      const lean = frame.full ? (i / 11) ** 2 : 0;
      c.place.set(lean * 3.2, (i + 1) * STEP - lean * 1.4, 0);
      c.tilt = -lean * 0.32;
      c.goal.copy(frame.full ? new THREE.Color(CORAL) : i === calls.length - 1 ? new THREE.Color(YELLOW) : waiting(i));
      c.light = i === calls.length - 1 || frame.full ? 0.3 : 0.06;
    });
    if (set.screen) set.screen.set(frame.output.join(" "), set.rows);
    if (smooth && frame.passed !== null) {
      // The words underneath change when the value arrives.
      const y = (calls.length + 1) * STEP;
      number.set(frame.passed);
      token = { frame, began: now, length: Math.min(0.9, (ms / 1000) * 0.8), from: y, to: y - STEP };
      ball.visible = true;
      calls.forEach((c, i) => { if (i < calls.length - 1) c.face.set(frame.stack[i].name, frame.stack[i].n, frame.stack[i].note, WHITE); });
    } else words(frame);
    set.above?.show(frame, smooth ? ms : 0);
    stage.wake();
  }

  function move(seconds, dt) {
    now = seconds;
    let busy = false;
    const k = still.matches ? 1 : 1 - Math.exp(-9 * dt);
    for (const c of [...calls, ...leaving]) {
      const { group, box, face } = c;
      group.position.lerp(c.place, k);
      group.rotation.z += (c.tilt - group.rotation.z) * k;
      c.seen += (c.seenGoal - c.seen) * k;
      c.colour.lerp(c.goal, k);
      box.material.color.copy(c.colour);
      box.material.emissive.copy(c.colour).multiplyScalar(c.light ?? 0.1);
      box.material.opacity = face.mesh.material.opacity = c.seen;
      if (group.position.distanceTo(c.place) > 0.004 || Math.abs(c.seenGoal - c.seen) > 0.01) busy = true;
    }
    leaving = leaving.filter((c) => {
      if (c.seen > 0.02) return true;
      discard(c.group);
      return false;
    });
    if (set?.above?.move(seconds, dt)) busy = true;
    if (token) {
      const t = clamp((seconds - token.began) / token.length, 0, 1);
      ball.position.set(WIDTH / 2 - 1.2, token.from + (token.to - token.from) * ease(t), DEPTH / 2 + 0.9 + Math.sin(t * Math.PI) * 0.6);
      if (t === 1) { const { frame } = token; token = null; ball.visible = false; words(frame); }
      busy = true;
    }
    return busy;
  }

  return {
    // deepest: the most frames there will be. rows: lines of output, or 0 for no screen.
    // last: the final frame, when the tree of calls or the pegs are to be shown.
    load({ deepest, rows, limit, last }) {
      [...calls, ...leaving].forEach((c) => discard(c.group));
      calls = [];
      leaving = [];
      token = null;
      ball.visible = false;
      if (set) discard(set.group);
      const group = new THREE.Group();
      let top = (Math.max(deepest, 4) + 0.6) * STEP;
      set = { group, rows };
      if (rows) {
        const height = Math.min(Math.max(rows, 4) * 0.8 + 1.1, top + HEIGHT / 2);
        const panel = new THREE.Mesh(new RoundedBoxGeometry(SCREEN, height, 0.4, 4, 0.14), new THREE.MeshStandardMaterial({ color: "#10172F", metalness: 0.3, roughness: 0.4 }));
        const screen = new Face(SCREEN - 0.3, height - 0.2, drawScreen);
        screen.mesh.position.z = 0.212;
        panel.add(screen.mesh);
        panel.position.set(WIDTH / 2 + 1.1 + SCREEN / 2, height / 2 - HEIGHT / 2, 0.6);
        group.add(panel);
        set.screen = screen;
      }
      if (limit) {
        const line = new THREE.Mesh(new THREE.BoxGeometry(WIDTH + 0.8, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: new THREE.Color(CORAL).multiplyScalar(1.3) }));
        line.position.set(0, (limit + 0.56) * STEP, DEPTH / 2);
        const label = new Face(5, 0.9, (g, w, h, text) => { g.fillStyle = WHITE; write(g, text, 4, h / 2, 70, w - 8); });
        label.set("The stack is full here");
        label.mesh.position.set(-WIDTH / 2 + 2.1, (limit + 0.56) * STEP + 0.6, DEPTH / 2);
        group.add(line, label.mesh);
      }
      let right = rows ? WIDTH / 2 + 1.1 + SCREEN : WIDTH / 2 + 0.4;
      if (last) {
        const above = (set.above = last.pegs ? createPegs(last.pegs) : createTree(last.made));
        above.group.position.y = (deepest + 0.9) * STEP + 0.4;
        group.add(above.group);
        top = above.group.position.y + above.height - 1.2;
        right = Math.max(right, above.width / 2);
      }
      stage.scene.add(group);
      stage.look(new THREE.Box3(new THREE.Vector3(last ? -right : -WIDTH / 2 - 0.4, -HEIGHT / 2 - 0.3, -DEPTH / 2), new THREE.Vector3(right, top + (limit ? 2.6 : 1.7), DEPTH / 2 + 0.4)), { turn: -0.2, elevation: 0.2 });
    },
    show,
  };
}
