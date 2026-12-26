// Pages live in secondary storage at the bottom and are copied up into the frames of
// main memory. The requests go past along the top.

import { CROWD, MEMORY, SEGMENTS, rate } from "./paging.js";
import { box, COLOURS, CORAL, glass, IDLE, label, NAVY, PALE, plate, SOFT, WHITE, YELLOW } from "../shared/pieces.js";

const P = 1.5; // the width of a page
const COLOUR = [...COLOURS, "#8C6A5D", "#5B7A3A"], colour = (page) => COLOUR[(page - 1) % COLOUR.length];
const row = (n, gap = 1.9) => (i) => (i - (n - 1) / 2) * gap;

const page = (id, n, x, y, extra) => box(id, x, y, P, P, n, colour(n), { d: 0.5, ...extra });

export function pages(frame, requests) {
  const top = 8.8, ram = 4.9, disk = 0.8, used = [...new Set(requests)].sort((a, b) => a - b), n = frame.frames.length;
  const slot = row(n, 2.4), store = row(used.length), ask = row(requests.length, 1.15), half = Math.max((requests.length * 1.15) / 2, (used.length * 1.9) / 2, 6) + 0.6;
  const things = [
    label("ram", 0, ram + 1.65, "Main memory (RAM)", { w: 9, size: 72, ink: WHITE }), plate("disk", 0, disk - 0.95, used.length * 1.9 + 0.8), label("diskname", 0, disk - 1.7, "Secondary storage", { w: 9, size: 72, ink: WHITE }),
  ];
  requests.forEach((r, i) => {
    const now = i === frame.n - 1 && frame.request !== null, past = frame.history[i];
    things.push(box(`ask${i}`, ask(i), top + (now ? 0.35 : 0), 1, 1, r, now ? YELLOW : past ? (past.fault ? "#7A4B55" : "#1F6B5E") : IDLE, { d: 0.6, ink: now ? NAVY : WHITE, glow: now ? 0.5 : 0.06 }));
  });
  frame.frames.forEach((held, i) => {
    const lit = held !== null && held === frame.request;
    things.push(glass(`frame${i}`, slot(i), ram, 2.1, 2.1, { colour: lit ? YELLOW : "#53669F", opacity: lit ? 0.7 : 0.3, glow: lit ? 0.6 : 0.06 }), label(`frame${i}name`, slot(i), ram - 1.4, `frame ${i + 1}`, { w: 2.2, size: 54 }));
    if (held !== null) things.push(page(`in${held}`, held, slot(i), ram, { z: 0.6, glow: lit ? 0.35 : 0.08, from: { x: store(used.indexOf(held)), y: disk, z: 0.6 } }));
  });
  used.forEach((p, i) => things.push(page(`store${p}`, p, store(i), disk, { opacity: frame.frames.includes(p) ? 0.35 : 1, glow: p === frame.removed ? 0.5 : 0.06 })));
  if (frame.removed) things.push(label("out", store(used.indexOf(frame.removed)), disk + 1.15, "removed", { w: 2.4, size: 54, ink: CORAL }));
  if (frame.request !== null) things.push(label("verdict", -slot(0) + 3.4, ram, frame.hit ? "Hit" : "Page fault", { w: 3.6, size: 80, ink: frame.hit ? PALE : CORAL }));
  return { things, box: [-half, -1.6, half, top + 1], elevation: 0.16 };
}

// Main memory as one long block, drawn to scale, with the segments in their places.
export function segments({ part, number, offset, inside, address }) {
  const long = 20, x = (a) => (a / MEMORY - 0.5) * long, y = 1.4, busy = part !== "start";
  const things = [glass("memory", 0, y, long, 2.2, { d: 1.6, opacity: 0.35 }), label("memoryname", 0, -2.2, "Main memory (RAM)", { w: 9, size: 84, ink: WHITE }), label("first", x(0), -0.35, 0, { size: 60 }), label("last", x(MEMORY), -0.35, MEMORY, { size: 60, w: 1.4 })];
  SEGMENTS.forEach(({ base, size }, i) => {
    const mine = busy && i === number, seen = mine && part !== "name", w = (size / MEMORY) * long;
    things.push(box(`segment${i}`, x(base + size / 2), y, w, 2, i, COLOURS[i], { d: 1.4, glow: mine ? 0.35 : 0.08, opacity: busy && !mine ? 0.55 : 1 }));
    things.push(label(`base${i}`, x(base), -0.35, base, { size: seen ? 74 : 60, w: 1.2, ink: seen ? YELLOW : SOFT }));
  });
  if (busy) things.push(box("logical", -3.4, 8, 6, 1.6, `( ${number} , ${offset} )`, "#0B7564", { glow: part === "name" ? 0.4 : 0.1 }), label("logicalname", -3.4, 9.4, "Logical address", { w: 6, size: 72, ink: WHITE }));
  const { base } = SEGMENTS[number], to = x(base + Math.min(offset, MEMORY - base)), bad = part === "check" && !inside;
  if (part === "check" || part === "end") things.push(
    { id: "way", kind: "link", from: [x(base), 4.5], to: [to, 4.5], bend: 0, colour: bad ? CORAL : YELLOW, bright: 1, tip: Math.abs(to - x(base)) > 0.5 },
    label("offset", (x(base) + to) / 2, 5.2, `+ ${offset}`, { w: 3, size: 72, ink: bad ? CORAL : YELLOW }));
  if (address !== null) things.push({ id: "here", kind: "arrow", x: to, y: 2.7, z: 0.4, angle: 270, text: "", colour: YELLOW }, box("physical", 5.2, 8, 3.6, 1.6, address, YELLOW, { ink: NAVY, glow: 0.45 }), label("physicalname", 5.2, 9.4, "Physical address", { w: 6, size: 72, ink: WHITE }));
  if (bad) things.push(box("physical", 5.2, 8, 3.6, 1.6, "refused", CORAL, { glow: 0.45 }));
  return { things, box: [-long / 2 - 0.6, -2.8, long / 2 + 0.6, 10], elevation: 0.2 };
}

// Six frames on the left. On the right, a bar for each number of processes shows how many requests were page faults.
export function crowd(frame) {
  const things = [label("ram", -6, 7.2, "Main memory (RAM)", { w: 8, size: 72, ink: WHITE }), plate("disk", -6, -0.1, 7), label("diskname", -6, -0.85, "Secondary storage", { w: 8, size: 72, ink: WHITE })];
  const place = (i) => [-6 + ((i % 3) - 1) * 2.3, 5.4 - Math.floor(i / 3) * 2.3];
  frame.frames.forEach((held, i) => {
    const [x, y] = place(i), lit = held !== null && held === frame.request;
    things.push(glass(`frame${i}`, x, y, 2.1, 2.1, lit ? { colour: YELLOW, opacity: 0.7, glow: 0.6 } : { opacity: 0.3 }));
    if (held !== null) { const p = Math.floor((held - 1) / CROWD.pages); things.push(box(`in${held}`, x, y, P, P, `P${p + 1}`, COLOURS[p], { z: 0.6, d: 0.5, glow: lit ? 0.35 : 0.08, from: { x: -6, y: 0.8, z: 0.6 } })); }
  });
  for (let p = 1; p <= frame.processes * CROWD.pages; p++) if (!frame.frames.includes(p)) things.push(box(`store${p}`, -6 + (p - 5) * 0.76, 0.5, 0.7, 0.7, "", COLOURS[Math.floor((p - 1) / CROWD.pages)], { style: undefined, d: 0.4 }));
  things.push(label("faults", 5.8, 7.2, "Requests that were page faults", { w: 9.6, size: 66, ink: WHITE }), plate("floor", 5.8, -0.1, 9.4), label("bars", 5.8, -1.6, "processes running", { w: 7, size: 60 }));
  frame.sets.forEach((set, i) => {
    const x = 5.8 + row(CROWD.most, 2.6)(i), share = rate(set), high = (share / 100) * 5, count = 10, on = frame.processes === i + 1;
    // ten blocks, each worth 10%
    for (let k = 0; k < count; k++) if (k < Math.round(share / 10)) things.push(box(`bar${i}-${k}`, x, 0.33 + k * 0.52, 1.5, 0.48, "", share > 50 ? CORAL : "#12A67C", { style: undefined, d: 1.2, glow: on ? 0.3 : 0.08 }));
    things.push(label(`bar${i}name`, x, -0.85, i + 1, { size: 72, ink: on ? YELLOW : SOFT }));
    if (set.requests) things.push(label(`bar${i}rate`, x, high + 0.75, `${share}%`, { w: 2, size: 66, ink: WHITE }));
  });
  return { things, box: [-10, -2, 11, 7.8], elevation: 0.14 };
}
