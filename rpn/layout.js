// Where everything goes. The expression is a tape along the top. Each value drops from
// its place on the tape onto the stack, and two values and an operator meet on the bench.

import { isOperator } from "./rpn.js";
import { box, COLOURS, CORAL, glass, IDLE, label, NAVY, PALE, plate, WHITE, YELLOW } from "../shared/pieces.js";

const SIZE = 1.5, PITCH = 1.75, STEP = 1.45, BLUE = COLOURS[1], PURPLE = COLOURS[0], GREEN = COLOURS[2];

export function stack({ all }, frame, symbols) {
  const wide = symbols ? 6.4 : SIZE, n = all.length, tallest = Math.max(...heights(all));
  const half = Math.max((n * PITCH) / 2, symbols ? 11.6 : 7) + 0.4, tape = Math.max(tallest * STEP + 2.6, 6.6);
  const pile = symbols ? -half + 4 : -3.2, bench = symbols ? half - 7.4 : 3.4, apart = symbols ? 4.35 : 2;
  const tile = (item, x, y, colour, extra) => box(`${item.id}${item.text.length > 3 ? "w" : ""}`, x, y, item.text.length > 3 ? wide : SIZE, 1.3, item.text, colour, extra);
  const things = [plate("base", pile, 0, wide + 1.2), label("basename", pile, -0.75, "Stack", { w: 4, size: 84, ink: WHITE })];
  all.forEach((text, i) => {
    const x = (i - (n - 1) / 2) * PITCH, now = i === frame.read - 1;
    things.push(glass(`slot${i}`, x, tape, SIZE + 0.1, 1.4, now ? { colour: YELLOW, opacity: 0.75, glow: 0.5 } : {}));
    if (i >= frame.read) things.push(tile({ id: `t${i}`, text }, x, tape, isOperator(text) ? PURPLE : BLUE));
    else things.push(label(`used${i}`, x, tape + 0.02, text, { size: 84, ink: now ? NAVY : "#8C9BD0" }));
  });
  frame.stack.forEach((item, i) => things.push(tile(item, pile, 0.85 + i * STEP, item.id[0] === "r" ? GREEN : BLUE, i === frame.stack.length - 1 && frame.keys.includes("apply") ? { glow: 0.35, from: { x: bench, y: 2.6, z: 0 } } : { from: { x: bench, y: 2.6, z: 0 } })));
  if (frame.work) {
    const { left, operator, right } = frame.work, y = 2.6, high = { glow: 0.3 };
    things.push(tile(left, bench - apart, y, CORAL, high), tile(operator, bench, y, PURPLE, high), tile(right, bench + apart, y, CORAL, high),
      label("second", bench - apart, y - 1.25, "popped 2nd", { w: 4, size: 58 }), label("first", bench + apart, y - 1.25, "popped 1st", { w: 4, size: 58 }));
  }
  return { things, box: [-half, -1.3, half, tape + 1], elevation: 0.14 };
}

const heights = (all) => { let h = 0; return all.map((t) => (h += isOperator(t) ? -1 : 1)); };

export function row({ frames }, frame) {
  const longest = Math.max(...frames.map((f) => f.row.length)), half = (longest * PITCH) / 2 + 0.5, n = frame.row.length;
  const colours = { operand: BLUE, operator: PURPLE, bracket: IDLE };
  const things = [plate("base", 0, 0, half * 2 - 0.6)];
  frame.row.forEach((t, i) => {
    const up = t.id === frame.lifted, own = frame.lifted && t.of === frame.lifted, x = (i - (n - 1) / 2) * PITCH;
    things.push(box(t.id, x, up ? 3.3 : 0.95, SIZE, 1.4, t.text, own ? YELLOW : colours[t.type], { ink: own ? NAVY : t.type === "bracket" ? PALE : WHITE, glow: own || up ? 0.35 : 0.06, from: { x, y: 3, z: 2 } }));
  });
  return { things, box: [-half, -1, half, 4.6], elevation: 0.2 };
}
