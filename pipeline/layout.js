// The five stages stand in a row at the top, and the instructions move along them.
// Below is the table from the exam: a row for each stage and a column for each clock cycle.

import { STAGES } from "./pipeline.js";
import { box, COLOURS, CORAL, glass, IDLE, label, plate, SOFT, WHITE, YELLOW } from "../shared/pieces.js";

const CELL = 1.2, CUBE = 1.02;

export function picture(frame, frames, handlerAt = null) {
  const n = frame.at.length, columns = Math.max(...frames.at(-1).cells.map((c) => c.column)) + 1, shown = Math.max(columns, 9);
  const half = Math.max((columns * CELL) / 2 + 1.4, 7.6), scale = Math.max(1, columns / 15), top = 6 * CELL + 2.2 * scale;
  const x = (column) => (column + 0.5 - columns / 2) * CELL + 0.6, y = (stage) => (4 - stage) * CELL;
  const gap = (half * 2 - 1) / 6.6, size = 1.5 * scale, stand = (s) => (s - 2 + 0.55) * gap, wait = stand(0) - gap * 1.05;
  const name = { size: 70 }, things = [];

  STAGES.forEach(([short], s) => {
    const busy = frame.at.includes(s);
    things.push(plate(`stage${s}`, stand(s), top, gap * 0.86, busy ? YELLOW : IDLE), label(`stage${s}name`, stand(s), top - 0.75 * scale, short, { w: 3, size: Math.round(76 * scale), ink: WHITE }));
    things.push(label(`row${s}`, x(-1), y(s), short, name));
    for (let c = 0; c < columns; c++) if (c !== handlerAt) things.push(glass(`cell${s}-${c}`, x(c), y(s), CELL - 0.06, CELL - 0.06));
  });
  for (let c = 0; c < columns; c++) if (c !== handlerAt) things.push(label(`cycle${c}`, x(c), y(5) + 0.15, handlerAt !== null && c > handlerAt ? c : c + 1, name));

  // The instructions still to come wait on the left, the next one nearest the stages.
  const fresh = frame.at.flatMap((s, i) => (s === null && !frame.cells.some((c) => c.i === i && !c.lost) && !frame.lost.includes(i) ? [i] : []));
  const cube = (i, cx, cy, extra) => box(`i${i}`, cx, cy, size, size, i + 1, COLOURS[i], { d: size, ...extra });
  fresh.forEach((i, k) => things.push(cube(i, wait - (k % 2) * 0, top + size * (0.55 + k * 1.04), { opacity: 0.85 })));
  frame.at.forEach((s, i) => { if (s !== null) things.push(cube(i, stand(s), top + size * 0.62, { glow: 0.3 })); });
  frame.lost.forEach((i) => things.push(cube(i, stand(4 - i), top + size * 1.75, { colour: CORAL, glow: 0.5, opacity: 0.8 })));

  for (const c of frame.cells) {
    things.push(box(`c${c.i}-${c.stage}-${c.column}`, x(c.column), y(c.stage), CUBE, CUBE, c.lost ? "×" : c.i + 1, c.lost ? "#8A4A45" : COLOURS[c.i], { opacity: c.waits ? 0.45 : c.lost ? 0.7 : 1, from: { x: stand(c.stage), y: top + size * 0.6, z: 0 } }));
  }
  if (handlerAt !== null) things.push(box("handler", x(handlerAt), y(2), CELL - 0.1, CELL * 5 - 0.1, "", frame.handler ? YELLOW : IDLE, { style: undefined, glow: frame.handler ? 0.6 : 0.06, opacity: frame.handler || frame.cells.some((c) => c.column > handlerAt) ? 1 : 0.35 }),
    label("handlername", x(handlerAt), y(5) + 0.15, "handler", { w: 1.5, size: 44, ink: frame.handler ? YELLOW : SOFT }));
  return { things, box: [-half - (fresh.length || frame.cycle < n ? 0.6 : 0.6), -1.9, half + 0.6, top + size * Math.max(2.4, Math.min(n, 5) * 1.04 + 0.1)], elevation: 0.12 };
}
