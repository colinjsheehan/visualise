// The sound wave with its samples, and the image as a wall of pixels.

import { binary, level, wave } from "./media.js";
import { box, COLOURS, CORAL, IDLE, label, NAVY, PALE, plate, WHITE, YELLOW } from "../shared/pieces.js";

const LONG = 20, HIGH = 8, x = (t) => (t - 0.5) * LONG, y = (a) => a * HIGH;

export function sound({ rate, depth, taken, rebuilt }) {
  const levels = 2 ** depth, things = [], step = LONG / rate, line = (id, points, colour, bright, thick) => things.push({ id, kind: "wire", points, colour, bright, thick, z: id === "wave" ? 0.45 : id === "played" ? 0.6 : -0.6 });
  // A line for each level, unless there are too many to see.
  if (depth <= 4) for (let n = 0; n < levels; n++) {
    line(`level${depth}-${n}`, [[x(0), y(n / (levels - 1))], [x(1), y(n / (levels - 1))]], "#6C7DC0", 0.45, 0.025);
    things.push(label(`name${depth}-${n}`, x(0) - 1.3, y(n / (levels - 1)), binary(n, depth), { w: 1.8, size: depth === 4 ? 38 : 58, z: -0.5 }));
  } else for (const n of [0, 255]) things.push(label(`name8-${n}`, x(0) - 1.3, y(n / 255), binary(n, 8), { w: 2.2, size: 40, z: -0.5 }));
  things.push(plate("base", 0, -0.45, LONG + 0.6), label("time", 0, -1.25, "Time: 1 millisecond", { w: 8, size: 72, ink: WHITE }), label("tall", x(0) - 0.6, HIGH + 1, "Amplitude", { w: 4, size: 66, ink: WHITE }));
  line("wave", Array.from({ length: 121 }, (_, i) => [x(i / 120), y(wave(i / 120))]), YELLOW, rebuilt ? 0.5 : 1, 0.09);
  const stored = Array.from({ length: taken }, (_, i) => level(wave((i + 0.5) / rate), depth) / (levels - 1));
  stored.forEach((a, i) => {
    const tall = Math.max(0.12, y(a)), now = i === taken - 1 && !rebuilt;
    things.push({ id: `bar${rate}-${depth}-${i}`, kind: "box", x: x((i + 0.5) / rate), y: tall / 2 - 0.25, z: 0, w: step * 0.62, h: tall + 0.3, d: Math.min(0.7, step * 0.62), text: [], colour: now ? COLOURS[0] : COLOURS[1], glow: now ? 0.5 : 0.08, opacity: rebuilt ? 0.45 : 1, from: { x: x((i + 0.5) / rate), y: tall / 2 + 3, z: 0 } });
  });
  if (rebuilt) line("played", stored.flatMap((a, i) => [[x(i / rate), y(a)], [x((i + 1) / rate), y(a)]]), CORAL, 1, 0.08);
  if (rebuilt) things.push(label("playedname", 5.6, HIGH + 1, "played back", { w: 4, size: 66, ink: CORAL }), label("realname", 0.8, HIGH + 1, "real wave", { w: 4, size: 66, ink: YELLOW }));
  return { things, box: [-LONG / 2 - 2.6, -1.8, LONG / 2 + 0.6, HIGH + 1.6], elevation: 0.14 };
}

// The colours run from navy through purple, coral and yellow to near white. A pixel's number says how far along.
const RAMP = [[20, 26, 64], [96, 52, 140], [226, 92, 96], [246, 178, 84], [255, 246, 214]];
export function colourOf(n, depth) {
  const t = (n / (2 ** depth - 1)) * (RAMP.length - 1), i = Math.min(RAMP.length - 2, Math.floor(t));
  return `#${RAMP[i].map((a, k) => Math.round(a + (RAMP[i + 1][k] - a) * (t - i)).toString(16).padStart(2, "0")).join("")}`;
}

export function image({ width, depth, pixels, shown, picked }) {
  const WALL = 9.6, size = WALL / width, things = [], colours = pixels.map((n) => colourOf(n, depth)), count = 2 ** depth;
  const spot = (i) => [-4 + ((i % width) - (width - 1) / 2) * size, 4.8 + ((width - 1) / 2 - Math.floor(i / width)) * size];
  things.push(plate("base", -4, -0.45, WALL + 0.6), label("wide", -4, -1.2, `${width} pixels`, { w: 5, size: 72, ink: WHITE }));
  things.push({ id: `wall${width}`, kind: "pixels", x: -4, y: 4.8, z: 0, columns: width, rows: width, size, colours: shown ? colours.map((c, i) => (i === picked ? null : c)) : colours.map(() => IDLE) });
  if (picked !== null) {
    const [px, py] = spot(picked), n = pixels[picked];
    things.push({ id: "line", kind: "wire", points: [[px, py], [3.9, 7.2]], z: 0.45, thick: 0.05, colour: YELLOW, bright: 1 },
      { id: `pixel${picked}`, kind: "box", x: 5, y: 7.2, z: 0.8, w: 2.6, h: 2.6, d: 1, text: [], colour: colourOf(n, depth), glow: 0.3, from: { x: px, y: py, z: 0 } }, box(`code${depth}`, 5, 4.7, Math.max(1.6, depth * 0.62 + 0.8), 1.3, binary(n, depth), YELLOW, { ink: NAVY, d: 0.6, glow: 0.4 }));
  }
  // The colours there are, with the number of each.
  if (shown && count <= 16) {
    const columns = Math.min(4, count);
    for (let n = 0; n < count; n++) things.push(box(`colour${depth}-${n}`, 5.2 + ((n % columns) - (columns - 1) / 2) * 1.56, 2.4 - Math.floor(n / columns) * 0.86, 1.5, 0.8, binary(n, depth), colourOf(n, depth), { d: 0.4, ink: n / (count - 1) > 0.6 ? NAVY : WHITE }));
  } else if (shown) things.push({ id: "palette", kind: "pixels", x: 5.2, y: 1.3, z: 0, columns: 32, rows: 8, size: 0.21, colours: Array.from({ length: count }, (_, i) => colourOf(i, depth)) });
  if (shown) things.push(label("many", 5.2, -1.2, `${count} colours`, { w: 5, size: 72, ink: PALE }));
  return { things, box: [-9.4, -1.7, 9, 10], elevation: 0.12 };
}
