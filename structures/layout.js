// Says what should be on the stage for a frame, and where. No graphics here:
// shared/things.js moves each thing to its place, and matches things up by id.
//
//   box    { id, kind, x, y, z, w, h, d, style, text: [...], colour, ink, glow, opacity, from }
//   arrow  { id, kind, x, y, z, angle, text, colour }     x, y is the tip; angle 0 points right
//   link   { id, kind, from: [x, y], to: [x, y], bend, colour, bright }
//   label  { id, kind, x, y, z, text }

import { NODES, SIZE, chain } from "./structures.js";

const NAVY = "#1A2241", WHITE = "#ffffff", YELLOW = "#F3C969", CORAL = "#F0806A", PALE = "#82C9BE";
const BLUE = "#3D6BE0", VIOLET = "#7A55DB", TEAL = "#119C83", IDLE = "#2F3D78", LEFT_BEHIND = "#4A5478";
const BRIGHT = ["#7A55DB", "#3D6BE0", "#1287B0", "#119C83", "#4E9A3B", "#B0468F"]; // one after another, to tell items apart

const slot = (i, x, y, w, h, d) => ({ id: `slot${i}`, kind: "box", x, y, z: 0, w, h, d, style: "none", text: [], colour: "#53669F", opacity: 0.3 });
const value = (item, place, size, extra = {}) => ({ id: `item${item.id}`, kind: "box", ...place, ...size, style: "big", text: [item.text], colour: BRIGHT[item.id % BRIGHT.length], ink: WHITE, ...extra });

// Values in a stack or a queue: in it, left behind in the array, arriving or leaving.
function values({ state, now }, inside, at, size, arrive, leave) {
  const things = state.cells.flatMap((item, i) => (item ? [value(item, at(i), size, inside(i) ? {} : { colour: LEFT_BEHIND, opacity: 0.45 })] : []));
  if (now.arriving) things.push(value(now.arriving, arrive, size, { colour: YELLOW, ink: NAVY, glow: 0.3, from: { ...arrive, z: 5 } }));
  if (now.leaving) things.push(value(now.leaving, leave, size, { id: `out${now.leaving.id}`, colour: CORAL, ink: NAVY, glow: 0.25, from: at(now.leaving.from) }));
  return things;
}

function stack(frame) {
  const { state } = frame, up = (i) => i * 1.3, size = { w: 3.4, h: 0.98, d: 1.7 };
  return {
    box: [-7, -2, 7, 8.7], elevation: 0.12,
    things: [
      ...state.cells.flatMap((_, i) => [slot(i, 0, up(i), 4, 1.16, 2.2), { id: `index${i}`, kind: "label", x: 2.6, y: up(i), z: 1, text: i }]),
      ...values(frame, (i) => i <= state.top, (i) => ({ x: 0, y: up(i), z: 0 }), size, { x: 0, y: up(SIZE) + 0.35, z: 0 }, { x: 5.2, y: up(3) + 0.65, z: 0 }),
      { id: "top", kind: "arrow", x: -2.3, y: up(state.top), z: 0.6, angle: 0, text: "TopPointer", colour: YELLOW },
    ],
  };
}

function linear(frame) {
  const { state } = frame, across = (i) => (i - (SIZE - 1) / 2) * 1.95, size = { w: 1.5, h: 1.5, d: 1.5 };
  return {
    box: [-7.4, -3.2, 7.4, 5.4], elevation: 0.2,
    things: [
      ...state.cells.flatMap((_, i) => [slot(i, across(i), 0, 1.78, 1.78, 1.8), { id: `index${i}`, kind: "label", x: across(i), y: -1.35, z: 0.9, text: i }]),
      ...values(frame, (i) => state.head !== -1 && i >= state.head && i < state.tail, (i) => ({ x: across(i), y: 0, z: 0 }), size, { x: across(state.tail), y: 4, z: 0 }, { x: across(0) - 0.6, y: 4, z: 0 }),
      { id: "head", kind: "arrow", x: across(state.head), y: 1.15, z: 0.4, angle: -90, text: "HeadPointer", colour: CORAL },
      { id: "tail", kind: "arrow", x: across(state.tail), y: -1.85, z: 0.4, angle: 90, text: "TailPointer", colour: YELLOW },
    ],
  };
}

function circular(frame) {
  const { state } = frame, size = { w: 1.55, h: 1.55, d: 1.3 };
  const turn = (i) => Math.PI / 2 - (i * 2 * Math.PI) / SIZE, ring = (i, r) => ({ x: Math.cos(turn(i)) * r, y: Math.sin(turn(i)) * r });
  const beside = (i) => { const { x, y } = ring(i, 3.9); return { x: x + Math.sin(turn(i)) * 1.38, y: y - Math.cos(turn(i)) * 1.38 }; }; // clockwise of the box
  const inside = (i) => (i - state.head + SIZE) % SIZE < state.count, degrees = (i) => (turn(i) * 180) / Math.PI;
  return {
    box: [-6.9, -6.3, 6.9, 6.5], elevation: 0.1,
    things: [
      ...state.cells.flatMap((_, i) => [{ ...slot(i, 0, 0, 1.85, 1.85, 1.6), ...ring(i, 3.9) }, { id: `index${i}`, kind: "label", ...beside(i), z: 0.4, text: i }]),
      ...values(frame, inside, (i) => ({ ...ring(i, 3.9), z: 0 }), size, { x: -5.9, y: 5.4, z: 0 }, { x: 5.9, y: -5.3, z: 0 }),
      { id: "head", kind: "arrow", ...ring(state.head, 2.75), z: 0.4, angle: degrees(state.head), text: "Head", colour: CORAL },
      { id: "tail", kind: "arrow", ...ring(state.tail, 5.05), z: 0.4, angle: degrees(state.tail) + 180, text: "Tail", colour: YELLOW },
    ],
  };
}

function list({ state, now }) {
  const { nodes, start, free } = state, across = (i) => (i - (SIZE - 1) / 2) * 2.75, HALF = 0.6, TOP = 0.72;
  const used = chain(nodes, start), unused = chain(nodes, free), things = [];
  const tag = (id, text, y, colour) => things.push({ id, kind: "box", x: -6.1, y, z: 0, w: 4, h: 0.9, d: 0.5, style: "big", text: [text], colour, ink: WHITE });
  tag("start", `StartPointer  ${start}`, 4.9, TEAL);
  tag("free", `FreePointer  ${free}`, -4.6, IDLE);
  if (start !== -1) things.push({ id: "linkstart", kind: "link", from: [-5.4, 4.4], to: [across(start) - HALF, TOP], bend: 0, colour: PALE, bright: 1 });
  if (free !== -1) things.push({ id: "linkfree", kind: "link", from: [-5.4, -4.1], to: [across(free) - HALF, -TOP - 0.55], bend: 0, colour: "#7F8FC4", bright: 0.6 });
  nodes.forEach(({ data, pointer }, i) => {
    const linked = used.includes(i), side = linked ? 1 : -1;
    const [colour, ink] = i === now.current ? [YELLOW, NAVY] : i === now.fresh && !linked ? [TEAL, WHITE] : i === now.previous ? [VIOLET, WHITE] : linked ? [BLUE, WHITE] : [IDLE, "#C3CCEA"];
    things.push({ id: `node${i}`, kind: "box", x: across(i), y: 0, z: 0, w: 2.45, h: 1.3, d: 1.1, style: "pair", text: [data ?? "", pointer], colour, ink, glow: i === now.current ? 0.3 : 0.06 });
    things.push({ id: `index${i}`, kind: "label", x: across(i), y: -1.02, z: 0.6, text: i });
    if (pointer !== -1) {
      const gap = Math.abs(pointer - i), edge = linked ? TOP : TOP + 0.55, lit = linked || unused.includes(i);
      things.push({ id: `link${i}`, kind: "link", from: [across(i) + HALF, side * edge], to: [across(pointer) - HALF, side * edge], bend: side * (1.1 + gap * 0.62), colour: linked ? PALE : "#7F8FC4", bright: linked ? 1 : lit ? 0.6 : 0.3 });
    }
  });
  const mark = (id, i, text, colour) => i >= 0 && things.push({ id, kind: "arrow", x: across(i), y: -1.45, z: 0.9, angle: 90, text, colour });
  mark("current", now.current, "Current", YELLOW);
  mark("previous", now.previous, "Previous", "#B49BF5");
  return { box: [-8.4, -5.2, 8.4, 5.5], elevation: 0.08, things };
}

function tree({ state, now }) {
  const { nodes, root, free } = state, places = new Map(), things = [];
  // Left to right is sorted order, so no two nodes can share a column.
  let column = 0, deepest = 0;
  (function place(i, depth) {
    if (i === -1) return;
    place(nodes[i].left, depth + 1);
    places.set(i, { column: column++, depth });
    deepest = Math.max(deepest, depth);
    place(nodes[i].right, depth + 1);
  })(root, 0);
  const wide = Math.min(2.1, 17 / Math.max(column, 1)), down = Math.min(2.8, 7.6 / Math.max(deepest, 1)), HIGH = 11;
  const at = (i) => ({ x: (places.get(i).column - (column - 1) / 2) * wide, y: HIGH - places.get(i).depth * down, z: 0 });
  const colours = (i) => (i === now.current ? [YELLOW, NAVY] : i === now.fresh ? [TEAL, WHITE] : now.visited?.includes(i) ? [VIOLET, WHITE] : [BLUE, WHITE]);
  const across = (i) => (i - (NODES - 1) / 2) * 2.05;
  nodes.forEach(({ data, left, right }, i) => {
    const empty = i >= free && i !== now.fresh, [colour, ink] = empty ? [IDLE, "#C3CCEA"] : colours(i);
    things.push({ id: `cell${i}`, kind: "box", x: across(i), y: 0, z: 0, w: 1.9, h: 1.55, d: 0.9, style: "node", text: empty ? ["", "", ""] : [data, left, right], colour, ink, glow: i === now.current ? 0.3 : 0.06, opacity: empty ? 0.5 : 1 });
    things.push({ id: `index${i}`, kind: "label", x: across(i), y: -1.15, z: 0.5, text: i });
    if (!places.has(i)) return;
    const place = at(i);
    things.push({ id: `node${i}`, kind: "box", ...place, w: 1.75, h: 1.15, d: 0.7, style: "big", text: [data], colour, ink, glow: i === now.current ? 0.3 : 0.06, from: { x: across(i), y: 0, z: 1 } });
    for (const [side, child] of [["left", left], ["right", right]]) {
      if (!places.has(child)) continue;
      const to = at(child), walked = (now.visited?.includes(i) && (now.visited.includes(child) || child === now.current)) || (now.visited?.at(-1) === i && child === now.current);
      things.push({ id: `${side}${i}`, kind: "link", from: [place.x, place.y - 0.5], to: [to.x, to.y + 0.62], bend: 0, colour: walked ? YELLOW : "#8FA3D9", bright: walked ? 1 : 0.8 });
    }
  });
  return { box: [-9.4, -1.6, 9.4, 12.2], elevation: 0.08, things };
}

export const LAYOUTS = { stack, linear, circular, list, tree };
