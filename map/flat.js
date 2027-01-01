// The same map without 3D, for any device: a flat plan with the same places, colours and arrows.
// It takes the same plan as createMap and has the same show().

import { around, PILLAR, PLATE, height } from "./layout.js";
import { COLOUR, BEFORE, AFTER } from "./colours.js";
import { NAVY } from "../shared/pieces.js";

const UNIT = 40, FULL = height(1, 1); // pixels for one unit of the plan, and the tallest pillar

function put(parent, tag, className, { x, z, w, d }, text = "") {
  const made = document.createElement(tag);
  made.className = className;
  made.textContent = text;
  Object.assign(made.style, { left: `${(x - w / 2) * UNIT}px`, top: `${(z - d / 2) * UNIT}px`, width: `${w * UNIT}px`, height: `${d * UNIT}px` });
  parent.append(made);
  return made;
}

export function createFlat(host, { plan, papers, topics, colour, ready, tapped }) {
  const world = document.createElement("div"), tiles = new Map();
  world.className = "world";
  host.append(world);
  for (const paper of papers) {
    const own = plan.filter((p) => paper.sections.some((s) => s.n === p.n)), [left, right, back, front] = around(own, PLATE), onRight = left > 0;
    paper.flat = put(world, "div", `paper${onRight ? " right" : ""}`, { x: onRight ? right + 1.3 : left - 1.3, z: (back + front) / 2, w: 1.8, d: front - back }, paper.name);
    paper.flat.style.setProperty("--own", COLOUR[Math.max(...paper.sections[0].papers)]);
  }
  for (const s of plan) {
    s.flat = put(world, "a", "plate", { x: s.x, z: s.z, ...PLATE });
    s.flat.href = `#${s.n}`;
    s.flat.append(Object.assign(document.createElement("b"), { textContent: s.n }), s.name);
    for (const p of s.pillars) {
      const tile = put(world, "a", `tile${ready(p.id) ? " ready" : ""}`, { x: p.x, z: p.z, w: PILLAR.w * p.size, d: PILLAR.d * p.size });
      tile.href = `#${p.id}`;
      tile.append(Object.assign(document.createElement("span"), { textContent: topics.get(p.id).name }));
      tile.style.setProperty("--own", colour(p.id, s.n));
      tile.addEventListener("click", (e) => { e.preventDefault(); tapped(p.id, s.n, tile.classList.contains("near")); });
      tiles.set(p.id, { ...p, tile, section: s.n });
    }
  }
  const lines = document.createElementNS("http://www.w3.org/2000/svg", "svg"), edge = around(plan, { w: PLATE.w + 6, d: PLATE.d + 4 });
  const [left, right, back, front] = edge.map((v) => v * UNIT);
  lines.setAttribute("viewBox", `${left} ${back} ${right - left} ${front - back}`);
  Object.assign(lines.style, { left: `${left}px`, top: `${back}px`, width: `${right - left}px`, height: `${front - back}px` });
  world.append(lines);

  // From the edge of one tile to the edge of the other, a little inside each, with a dark outline so that it shows on any colour.
  function arrow(from, to, ink, size) {
    const dx = (to.x - from.x) * UNIT, dz = (to.z - from.z) * UNIT, far = Math.hypot(dx, dz) || 1, ux = dx / far, uz = dz / far;
    const inside = (p) => Math.min((PILLAR.w * p.size * UNIT) / 2 / Math.abs(ux || 1e-9), (PILLAR.d * p.size * UNIT) / 2 / Math.abs(uz || 1e-9)) - 9;
    const a = { x: from.x * UNIT + ux * inside(from), y: from.z * UNIT + uz * inside(from) }, t = { x: to.x * UNIT - ux * inside(to), y: to.z * UNIT - uz * inside(to) };
    const n = { x: t.x - ux * 12 * size, y: t.y - uz * 12 * size }, w = 6 * size, line = 2 * size;
    const d = `M${[[a.x - uz * line, a.y + ux * line], [n.x - uz * line, n.y + ux * line], [n.x - uz * w, n.y + ux * w], [t.x, t.y], [n.x + uz * w, n.y - ux * w], [n.x + uz * line, n.y - ux * line], [a.x + uz * line, a.y - ux * line]].join("L")}Z`;
    lines.insertAdjacentHTML("beforeend", `<path d="${d}" fill="${ink}" stroke="${NAVY}" stroke-width="${4 + size}" stroke-linejoin="round" paint-order="stroke"/>`);
  }

  let view = null;
  function fit() { // as large as fits
    if (!view || !host.clientWidth) return;
    const [l, r, b, f] = view, top = host.clientWidth < 600 ? 84 : 58, scale = Math.min(host.clientWidth / ((r - l) * UNIT), (host.clientHeight - top) / ((f - b) * UNIT));
    world.style.transform = `translate(${host.clientWidth / 2}px,${top + (host.clientHeight - top) / 2}px) scale(${scale}) translate(${(-(l + r) / 2) * UNIT}px,${(-(b + f) / 2) * UNIT}px)`;
  }
  new ResizeObserver(fit).observe(host);

  function show({ section = null, topic = null, before = [], after = [], heights = null, on = () => true }) {
    world.classList.toggle("inside", Boolean(section));
    for (const s of plan) s.flat.classList.toggle("dim", section ? s.n !== section : !on(s.n));
    for (const paper of papers) paper.flat.hidden = Boolean(section) || !paper.sections.some((s) => on(s.n));
    const near = new Set([...before, ...after]);
    for (const [id, t] of tiles) {
      t.tile.style.setProperty("--full", `${((heights ? heights(id) : t.h) / FULL) * 100}%`);
      t.tile.classList.toggle("dim", topic ? id !== topic && !near.has(id) : section ? t.section !== section : !on(t.section));
      t.tile.classList.toggle("named", t.section === section || near.has(id));
      t.tile.classList.toggle("near", near.has(id));
      t.tile.toggleAttribute("aria-current", id === topic);
    }
    const shown = section ? plan.filter((s) => s.n === section || [...near].some((id) => tiles.get(id).section === s.n)) : plan;
    view = around(shown, { w: PLATE.w + (section ? 0.6 : 5), d: PLATE.d + 0.6 });
    lines.replaceChildren();
    const size = Math.max(1, (view[1] - view[0]) / 15); // thick enough from far away
    for (const id of before) arrow(tiles.get(id), tiles.get(topic), BEFORE, size);
    for (const id of after) arrow(tiles.get(topic), tiles.get(id), AFTER, size);
    fit();
  }
  return { show };
}
