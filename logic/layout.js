// Where the gates and wires go. A wire is a list of points, from an output to an input.
// Yellow means 1.

import { CIRCUITS } from "./logic.js";
import { box, COLOURS, IDLE, label, NAVY, SOFT, WHITE, YELLOW } from "../shared/pieces.js";

const RED = "#C24B3A";
// inputs and outputs: [x, y, what it is called, NOT]. gates: [x, y]. wires: [signal, points]. dots: where a wire divides.
const PLANS = {
  half: {
    inputs: { A: [-6, 3.4, "A"], B: [-6, 1.2, "B"] }, gates: { sum: [0, 3], carry: [0, -0.8] }, outputs: { sum: [5, 3, "Sum"], carry: [5, -0.8, "Carry"] },
    wires: [["A", [-6, 3.4], [-0.8, 3.4]], ["A", [-4, 3.4], [-4, -0.4], [-1, -0.4]], ["B", [-6, 1.2], [-3, 1.2], [-3, 2.6], [-0.8, 2.6]], ["B", [-3, 1.2], [-3, -1.2], [-1, -1.2]], ["sum", [0.9, 3], [5, 3]], ["carry", [0.9, -0.8], [5, -0.8]]],
    dots: [["A", -4, 3.4], ["B", -3, 1.2]], box: [-8, -2.4, 7.6, 5],
  },
  full: {
    inputs: { A: [-9, 4.4, "A"], B: [-9, 2.2, "B"], Cin: [-9, -0.4, "Cin"] },
    gates: { x: [-4, 4], sum: [1.6, 3.6], both: [1.6, 0], pair: [1.6, -3], carry: [5.4, -1.5] }, outputs: { sum: [9, 3.6, "Sum"], carry: [9, -1.5, "Cout"] },
    wires: [
      ["A", [-9, 4.4], [-4.8, 4.4]], ["A", [-7.2, 4.4], [-7.2, -2.6], [0.6, -2.6]], ["B", [-9, 2.2], [-6.4, 2.2], [-6.4, 3.6], [-4.8, 3.6]], ["B", [-6.4, 2.2], [-6.4, -3.4], [0.6, -3.4]],
      ["Cin", [-9, -0.4], [0.6, -0.4]], ["Cin", [-0.8, -0.4], [-0.8, 3.2], [0.8, 3.2]], ["x", [-3.1, 4], [0.8, 4]], ["x", [-1.7, 4], [-1.7, 0.4], [0.6, 0.4]],
      ["both", [2.5, 0], [3.6, 0], [3.6, -1.1], [4.7, -1.1]], ["pair", [2.5, -3], [3.6, -3], [3.6, -1.9], [4.7, -1.9]], ["sum", [2.5, 3.6], [9, 3.6]], ["carry", [6.3, -1.5], [9, -1.5]],
    ],
    dots: [["A", -7.2, 4.4], ["B", -6.4, 2.2], ["Cin", -0.8, -0.4], ["x", -1.7, 4]], box: [-11.2, -4.4, 11.4, 5.6],
  },
  latch: {
    gates: { Q: [0, 2.2], notQ: [0, -2.2] }, outputs: { Q: [6, 2.2, "Q"], notQ: [6, -2.2, "Q", true] },
    wires: [
      ["top", [-6, 2.6], [-0.8, 2.6]], ["bottom", [-6, -2.6], [-0.8, -2.6]], ["Q", [1.35, 2.2], [6, 2.2]], ["notQ", [1.35, -2.2], [6, -2.2]],
      ["Q", [2.8, 2.2], [2.8, 0.7], [-2.6, -0.7], [-2.6, -1.8], [-0.8, -1.8]], ["notQ", [2.8, -2.2], [2.8, -0.7], [-2.6, 0.7], [-2.6, 1.8], [-0.8, 1.8]],
    ],
    dots: [["Q", 2.8, 2.2], ["notQ", 2.8, -2.2]], box: [-8, -4, 8.2, 4],
  },
  jk: {
    inputs: { J: [-10, 2.6, "J"], Clock: [-10, 0, "Clock"], K: [-10, -2.6, "K"] }, gates: { set: [-4, 2.6], reset: [-4, -2.6], Q: [2, 2.2], notQ: [2, -2.2] }, outputs: { Q: [9, 2.2, "Q"], notQ: [9, -2.2, "Q", true] },
    wires: [
      ["J", [-10, 2.6], [-5, 2.6]], ["K", [-10, -2.6], [-5, -2.6]], ["Clock", [-10, 0], [-7.4, 0], [-7.4, 2.1], [-5, 2.1]], ["Clock", [-7.4, 0], [-7.4, -2.1], [-5, -2.1]],
      ["set", [-2.65, 2.6], [1, 2.6]], ["reset", [-2.65, -2.6], [1, -2.6]], ["Q", [3.35, 2.2], [9, 2.2]], ["notQ", [3.35, -2.2], [9, -2.2]],
      ["Q", [4.6, 2.2], [4.6, 0.7], [-0.6, -0.7], [-0.6, -1.8], [1, -1.8]], ["notQ", [4.6, -2.2], [4.6, -0.7], [-0.6, 0.7], [-0.6, 1.8], [1, 1.8]],
      ["Q", [6.6, 2.2], [6.6, -4.6], [-6.4, -4.6], [-6.4, -3.1], [-5, -3.1]], ["notQ", [5.6, -2.2], [5.6, 4.6], [-6.4, 4.6], [-6.4, 3.1], [-5, 3.1]],
    ],
    dots: [["Clock", -7.4, 0], ["Q", 4.6, 2.2], ["notQ", 4.6, -2.2], ["Q", 6.6, 2.2], ["notQ", 5.6, -2.2]], box: [-12.4, -5.2, 11.2, 5.4],
  },
};
const plan = (id) => {
  if (id !== "nor" && id !== "nand") return PLANS[id];
  const [top, bottom] = CIRCUITS[id].inputs, own = { top, bottom };
  return { ...PLANS.latch, inputs: { [top]: [-6, 2.6, top], [bottom]: [-6, -2.6, bottom] }, wires: PLANS.latch.wires.map(([s, ...points]) => [own[s] ?? s, ...points]) };
};

const wireStyle = (v) => (v === undefined ? { colour: "#5768A8", bright: 0.55 } : v ? { colour: YELLOW, bright: 1 } : { colour: "#8797D6", bright: 0.75 });
const bit = (id, x, y, v, extra) => box(id, x, y, 1.4, 1.4, v ?? "", v ? YELLOW : IDLE, { ink: v ? NAVY : WHITE, glow: v ? 0.45 : 0.08, ...extra });

export function circuit(id, frame, bad = false) {
  const { inputs, gates, outputs, wires, dots, box: frameBox } = plan(id), { known } = frame, things = [];
  wires.forEach(([signal, ...points], i) => things.push({ id: `wire${i}`, kind: "wire", points, thick: 0.075, ...wireStyle(known[signal]) }));
  dots.forEach(([signal, x, y], i) => things.push({ id: `dot${i}`, kind: "ball", x, y, z: 0, r: 0.17, text: [""], ink: WHITE, glow: known[signal] ? 0.5 : 0.3, colour: wireStyle(known[signal]).colour }));
  for (const [name, [x, y]] of Object.entries(gates)) {
    const lit = frame.lit === name;
    things.push({ id: `gate${name}`, kind: "gate", x, y, z: 0, gate: CIRCUITS[id].gates[name][0], colour: lit ? COLOURS[0] : COLOURS[1], ink: WHITE, glow: lit ? 0.6 : 0.06 });
  }
  for (const [name, [x, y, text]] of Object.entries(inputs)) things.push(bit(`in:${name}`, x, y, known[name]), label(`${name}label`, x - 1.45, y, text, { w: 1.5, size: text.length > 3 ? 46 : 78, ink: WHITE }));
  for (const [name, [x, y, text, bar]] of Object.entries(outputs)) {
    things.push(bit(`out:${name}`, x, y, known[name], bad ? { colour: RED, ink: WHITE, glow: 0.4 } : {}), label(`${name}out`, x + 1.55, y, text, { w: 1.7, size: 78, ink: WHITE, bar: Boolean(bar) }));
  }
  return { things, box: frameBox, elevation: 0.1 };
}

// Four adders. Bit 0 is on the right, as in a written sum.
export function chain({ known, lit }) {
  const things = [], x = (i) => 8.4 - i * 5.2, end = x(4) + 1.6;
  for (let i = 0; i < 4; i++) {
    const carry = known[`C${i}`], next = i < 3 ? x(i + 1) + 1.7 : end;
    for (const [n, dx] of [["A", -0.9], ["B", 0.9]]) {
      things.push(bit(`in:${n}${i}`, x(i) + dx, 4.2, known[n + i]), label(`${n}${i}label`, x(i) + dx, 5.35, `${n}${i}`, { w: 1.4, size: 64, ink: SOFT }),
        { id: `${n}${i}wire`, kind: "wire", points: [[x(i) + dx, 3.5], [x(i) + dx, 1.1]], thick: 0.075, ...wireStyle(known[n + i]) });
    }
    things.push(box(`adder${i}`, x(i), 0, 3.4, 2.2, i ? "Full adder" : "Half adder", lit === i ? COLOURS[0] : COLOURS[1], { glow: lit === i ? 0.5 : 0.06 }));
    things.push({ id: `carry${i}`, kind: "wire", points: i < 3 ? [[x(i) - 1.7, 0], [next, 0]] : [[x(i) - 1.7, 0], [end, 0], [end, -3.2]], thick: 0.075, ...wireStyle(carry) });
    if (carry !== undefined) things.push(label(`carry${i}label`, i < 3 ? (x(i) - 1.7 + next) / 2 : end + 0.9, 0.65, carry, { size: 78, ink: carry ? YELLOW : SOFT }));
    things.push({ id: `sum${i}wire`, kind: "wire", points: [[x(i), -1.1], [x(i), -3.2]], thick: 0.075, ...wireStyle(known[`S${i}`]) }, bit(`out:S${i}`, x(i), -3.9, known[`S${i}`]), label(`S${i}label`, x(i), -5.1, `S${i}`, { w: 1.4, size: 64, ink: SOFT }));
  }
  things.push(bit("out:C", end, -3.9, known.C3), label("Clabel", end, -5.1, "carry", { w: 2.4, size: 64, ink: SOFT }));
  return { things, box: [end - 1.5, -5.6, x(0) + 2.4, 5.8], elevation: 0.12 };
}
