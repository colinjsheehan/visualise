// Draws a graph as a 3D map. It decides nothing about the search: it is given
// frames, and shows what each one says about every node and road.

import * as THREE from "../vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/addons/RoundedBoxGeometry.js";
import { createStage, discard, Face, FONT, still } from "../shared/stage.js";
import { createFloor } from "../shared/floor.js";
import { createLogo } from "../shared/logo.js";
import { track } from "../shared/tracks.js";

const NAVY = "#1A2241", WHITE = "#ffffff", YELLOW = "#F3C969", CORAL = "#F0806A", TEAL = "#1FB595", PALE = "#82C9BE", BLUE = "#4E7BF0", QUIET = "#53609B";
// What each colour means: not reached, has a distance, visited, being worked on now, on the final route.
const COLOUR = { quiet: QUIET, open: BLUE, visited: TEAL, current: YELLOW, path: CORAL };
const RAMP = ["#8A5BE6", "#3D74E8", "#0FA3C4", "#14B384", "#9BE8B4"].map((c) => new THREE.Color(c));

const { clamp } = THREE.MathUtils;
const ease = (t) => t * t * (3 - 2 * t);
const rampColour = (t) => {
  const at = clamp(t, 0, 1) * (RAMP.length - 1), i = Math.min(RAMP.length - 2, Math.floor(at));
  return RAMP[i].clone().lerp(RAMP[i + 1], at - i);
};

function drawText(g, w, h, text, colour, size) {
  do g.font = `700 ${size}px ${FONT}`; while (g.measureText(text).width > w - 12 && (size -= 4) > 16);
  g.fillStyle = colour;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2 + size * 0.04);
}
// Text in a rounded label that always faces the reader.
function drawPill(g, w, h, text, fill, ink) {
  g.font = `700 80px ${FONT}`;
  const width = Math.min(w - 4, g.measureText(text).width + 56), r = h / 2 - 3, x = (w - width) / 2;
  g.fillStyle = fill;
  g.beginPath(); // roundRect is missing on older iPads
  g.arc(x + r, h / 2, r, Math.PI / 2, -Math.PI / 2);
  g.arc(x + width - r, h / 2, r, -Math.PI / 2, Math.PI / 2);
  g.fill();
  drawText(g, w, h, text, ink, 80);
}
function pill(width, height, order, draw = drawPill) {
  const face = new Face(width, height, draw);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: face.texture, depthTest: false, depthWrite: false }));
  sprite.scale.set(width, height, 1);
  sprite.renderOrder = order;
  return { sprite, set: (...what) => face.set(...what) };
}

function slab(width, depth, title, time) {
  const group = new THREE.Group(), tall = 0.8;
  const block = new THREE.Mesh(new RoundedBoxGeometry(width, tall, depth, 3, 0.2), new THREE.MeshStandardMaterial({ color: "#28356F", roughness: 0.55, metalness: 0.1 }));
  block.position.y = -tall / 2;
  const [x, z] = [width / 2 - 0.35, depth / 2 - 0.35];
  group.add(block, track([[-x + 1, -z], [x, -z], [x, z], [-x, z], [-x, -z + 1], [-x + 1, -z]], { width: 0.1, lanes: 1, colour: PALE, idle: PALE, y: 0.015, time }));
  if (title) {
    const label = pill(10, 1.5, 6, (g, w, h, text) => drawText(g, w, h, text, WHITE, 130));
    label.set(title);
    label.sprite.position.set(0, -tall - 0.1, depth / 2 + 0.9);
    group.add(label.sprite);
  }
  return group;
}

// ---- Nodes joined by roads ----
function createNetwork(graph, { title, astar, time }) {
  const width = 20.8, depth = 2 * Math.max(...graph.nodes.map((n) => Math.abs(n.z))) + 5, group = slab(width, depth, title, time);
  const roads = graph.edges.map(([a, b, weight]) => {
    const [p, q] = [graph.nodes[a], graph.nodes[b]];
    const mesh = track([[p.x, p.z], [q.x, q.z]], { width: 0.5, lanes: 2, colour: PALE, idle: "#7482BE", y: 0.03, time });
    const label = pill(1.3, 0.8, 5);
    label.set(weight, NAVY, "#DDEBFF");
    const [far, near] = p.z < q.z ? [p, q] : [q, p]; // nearer the far end, clear of the label above the near node
    label.sprite.position.set(far.x + (near.x - far.x) * 0.4, 0.45, far.z + (near.z - far.z) * 0.4);
    group.add(mesh, label.sprite);
    return { a, b, mesh };
  });
  const nodes = graph.nodes.map((node) => {
    const holder = new THREE.Group();
    const named = node.name.length > 1, radius = named ? 1.12 : 0.86;
    const puck = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.08, 0.6, 48), new THREE.MeshStandardMaterial({ color: QUIET, roughness: 0.32, metalness: 0.2 }));
    puck.position.y = 0.3;
    const name = new Face(radius * 1.9, radius * 1.3, (g, w, h, text, ink) => drawText(g, w, h, text, ink, named ? 88 : 116));
    name.mesh.rotation.x = -Math.PI / 2;
    name.mesh.position.set(0, 0.612, 0.05);
    const value = pill(3.4, 0.84, 8);
    value.sprite.position.set(0, 1.62, -0.35);
    holder.add(puck, name.mesh, value.sprite);
    holder.position.set(node.x, 0, node.z);
    group.add(holder);
    return { node, holder, puck, name, value, colour: new THREE.Color(QUIET), goal: new THREE.Color(QUIET), lift: 0, liftGoal: 0, glow: 0, glowGoal: 0 };
  });
  // A ball of light that carries the total along a road.
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(YELLOW).multiplyScalar(1.7) }));
  ball.visible = false;
  group.add(ball);
  let trip = null, now = 0;

  function show(frame, ms) {
    const { current, checking, distance, from, visited, path } = frame;
    const onPath = (a, b) => path && path.some((n, i) => i && ((path[i - 1] === a && n === b) || (path[i - 1] === b && n === a)));
    nodes.forEach((n, i) => {
      const state = path?.includes(i) ? "path" : i === current || i === checking?.[1] ? "current" : visited.includes(i) ? "visited" : distance[i] < Infinity ? "open" : "quiet";
      n.goal.set(COLOUR[state]);
      n.liftGoal = state === "path" || i === current ? 0.55 : 0;
      n.glowGoal = state === "current" || state === "path" ? 0.4 : state === "visited" ? 0.12 : 0.04;
      n.name.set(n.node.name, state === "quiet" || state === "open" ? WHITE : NAVY);
      const known = distance[i] < Infinity, h = n.node.h;
      n.value.set(astar ? (known ? `${distance[i]} + ${h} = ${distance[i] + h}` : `h = ${h}`) : known ? distance[i] : "∞", known ? (state === "current" ? YELLOW : state === "path" ? CORAL : WHITE) : "#35427F", known ? NAVY : "#C9D6F5");
    });
    for (const road of roads) {
      const { uniforms } = road.mesh.material;
      const forwards = (list) => list && list[0] === road.a && list[1] === road.b, back = (list) => list && list[0] === road.b && list[1] === road.a;
      const now = forwards(checking) || back(checking), used = from[road.b] === road.a || from[road.a] === road.b, final = onPath(road.a, road.b);
      uniforms.lit.value = now || final || (used && !path) ? 1 : 0;
      uniforms.colour.value.set(now ? YELLOW : final ? CORAL : PALE);
      uniforms.direction.value = back(checking) || (!now && from[road.a] === road.b) ? -1 : 1;
    }
    trip = checking && ms && !still.matches ? { a: graph.nodes[checking[0]], b: graph.nodes[checking[1]], began: now, length: ms / 1000 } : null;
    ball.visible = !!trip;
  }

  function move(seconds, dt) {
    now = seconds;
    let busy = false;
    const k = still.matches ? 1 : 1 - Math.exp(-11 * dt);
    for (const n of nodes) {
      n.colour.lerp(n.goal, k);
      n.lift += (n.liftGoal - n.lift) * k;
      n.glow += (n.glowGoal - n.glow) * k;
      n.holder.position.y = n.lift;
      n.puck.material.color.copy(n.colour);
      n.puck.material.emissive.copy(n.colour).multiplyScalar(n.glow);
      if (Math.abs(n.liftGoal - n.lift) > 0.002 || Math.abs(n.glowGoal - n.glow) > 0.004) busy = true;
    }
    if (trip) {
      const t = ease(clamp((seconds - trip.began) / trip.length, 0, 1));
      ball.position.set(trip.a.x + (trip.b.x - trip.a.x) * t, 0.75, trip.a.z + (trip.b.z - trip.a.z) * t);
      if (seconds - trip.began >= trip.length) { trip = null; ball.visible = false; }
      busy = true;
    }
    return busy;
  }
  return { group, show, move, width, depth, tall: 2.6, squares: null };
}

// ---- A city of squares ----
function createCity(graph, { title, time }) {
  const width = 26.4, depth = 14.4, group = slab(width, depth, title, time);
  const n = graph.nodes.length, helper = new THREE.Object3D();
  const squares = new THREE.InstancedMesh(new RoundedBoxGeometry(0.93, 1, 0.93, 2, 0.08), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.15 }), n);
  squares.frustumCulled = false;
  const height = new Float32Array(n).fill(0.1), heightGoal = new Float32Array(n);
  const colour = graph.nodes.map(() => new THREE.Color("#35427F")), goal = graph.nodes.map(() => new THREE.Color());
  group.add(squares);
  const flags = [[graph.start, "Start"], [graph.goal, "Goal"]].map(([i, text]) => {
    const flag = pill(3, 1.15, 8);
    flag.set(text, WHITE, NAVY);
    flag.sprite.position.set(graph.nodes[i].x, 2, graph.nodes[i].z);
    group.add(flag.sprite);
    return { ...flag, i };
  });
  // The furthest any route can reach sets the scale of the colours, so both cities use the same one.
  const furthest = 34;

  function show(frame) {
    const visited = new Set(frame.visited), path = new Set(frame.path);
    graph.nodes.forEach((_, i) => {
      const d = frame.distance[i];
      if (graph.walls.has(i)) { heightGoal[i] = 1.25; goal[i].set("#1E2857"); }
      else if (path.has(i)) { heightGoal[i] = 1.15; goal[i].set(CORAL).multiplyScalar(1.35); }
      else if (i === frame.current) { heightGoal[i] = 1; goal[i].set(YELLOW).multiplyScalar(1.3); }
      else if (visited.has(i)) { heightGoal[i] = 0.5; goal[i].copy(rampColour(d / furthest)); }
      else if (d < Infinity) { heightGoal[i] = 0.3; goal[i].set("#C9D6F5"); }
      else { heightGoal[i] = 0.12; goal[i].set("#4A589C"); }
      if (i === graph.start || i === graph.goal) { heightGoal[i] = Math.max(heightGoal[i], 0.6); if (!visited.has(i) && !path.has(i)) goal[i].set(WHITE); }
    });
  }
  function move(seconds, dt) {
    const k = still.matches ? 1 : 1 - Math.exp(-9 * dt);
    let busy = false;
    graph.nodes.forEach((node, i) => {
      height[i] += (heightGoal[i] - height[i]) * k;
      colour[i].lerp(goal[i], k);
      if (Math.abs(heightGoal[i] - height[i]) > 0.003) busy = true;
      helper.position.set(node.x, height[i] / 2, node.z);
      helper.scale.set(1, height[i], 1);
      helper.updateMatrix();
      squares.setMatrixAt(i, helper.matrix);
      squares.setColorAt(i, colour[i]);
    });
    squares.instanceMatrix.needsUpdate = true;
    squares.instanceColor.needsUpdate = true;
    return busy;
  }
  move(0, 1);
  return { group, show, move, width, depth, tall: 2.4, squares };
}

// onSquare(i) is called when someone taps square i of the city.
export function createView(host, { fixedLevel = null, onSquare }) {
  const time = { value: 0 };
  let boards = [], restAt = 0;
  const stage = createStage(host, {
    background: NAVY, fixedLevel,
    move(seconds, dt) {
      time.value = seconds;
      const busy = boards.map((b) => b.move(seconds, dt)).some(Boolean);
      return busy || (!still.matches && performance.now() < restAt); // the lights on the roads rest after a while
    },
    pick(ray) {
      const meshes = boards.map((b) => b.squares).filter(Boolean);
      meshes.forEach((m) => m.computeBoundingSphere());
      const [hit] = ray.intersectObjects(meshes);
      if (hit) onSquare(hit.instanceId);
    },
  });
  const wake = () => { restAt = performance.now() + 12000; stage.wake(); };
  const logo = createLogo(4.6, wake), floor = createFloor();
  stage.scene.add(floor, logo);

  return {
    // list: [{ graph, astar, title }], from the back one forwards.
    load(list) {
      boards.forEach((b) => discard(b.group));
      boards = list.map((item) => (item.graph.squares ? createCity : createNetwork)(item.graph, { ...item, time }));
      const [first] = boards, back = first.depth + 4, two = boards.length > 1;
      boards.forEach((b, i) => { b.group.position.set(0, (boards.length - 1 - i) * 2.4, (i - boards.length + 1) * back); stage.scene.add(b.group); });
      const { width, depth, tall } = first, z = -(boards.length - 1) * back - depth / 2, top = (boards.length - 1) * 2.4;
      stage.look(new THREE.Box3(new THREE.Vector3(-width / 2, two ? -2.8 : -1.5, z - (two ? 3 : 4)), new THREE.Vector3(width / 2, top + tall * 0.4, depth / 2)), { turn: two ? 0 : 0.1, elevation: two ? 0.88 : 0.82 });
      floor.position.set(0, -0.85, z / 2);
      logo.position.set(width * 0.32, top + 2.2, z - 3);
      logo.rotation.set(-0.5, -0.12, 0, "YXZ");
      wake();
    },
    show(frames, ms) { boards.forEach((b, i) => b.show(frames[i], ms)); wake(); },
  };
}
