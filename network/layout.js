// The nodes in their layers, with a link for every weight. A thick link is a large weight:
// teal if it is positive, coral if it is negative. Below is the graph of the error.

import { TASKS } from "./network.js";
import { CORAL, IDLE, label, NAVY, SOFT, WHITE, YELLOW } from "../shared/pieces.js";

const TEAL = "#3CC7AC";
// From dark blue at 0 to yellow at 1.
const shade = (v) => `#${[[47, 243], [61, 201], [120, 105]].map(([a, b]) => Math.round(a + (b - a) * v).toString(16).padStart(2, "0")).join("")}`;

export function picture(id, frame) {
  const { sizes, names } = TASKS[id], deep = sizes.length > 3, graph = frame.errors.length > 0, things = [];
  const apart = deep ? 4.6 : 6.4, down = deep ? 2.1 : 3, r = deep ? 0.68 : 0.85, middle = graph ? 4.6 : 0;
  const at = (l, n) => [(l - (sizes.length - 1) / 2) * apart, middle + ((sizes[l] - 1) / 2 - n) * down];
  const { stage, values } = frame, largest = 10;

  frame.weights.forEach((layer, l) => layer.forEach((w, to) => w.forEach((weight, from) => {
    const [x1, y1] = at(l, from), [x2, y2] = at(l + 1, to), busy = (stage === "forward" && l === values.length - 2) || stage === "back" || stage === "adjust";
    const id = `${l}-${from}-${to}`, back = stage === "back";
    things.push({ id: `w${id}`, kind: "link", from: [x1, y1], to: [x2, y2], bend: 0, straight: true, tip: false, thick: Number((0.025 + 0.11 * Math.min(1, Math.abs(weight) / largest)).toFixed(3)), colour: back ? YELLOW : weight < 0 ? CORAL : TEAL, bright: busy ? 1 : deep ? 0.5 : 0.75 });
    if (!deep) { // the weight itself, nearer to the node it goes into, where the links are further apart
      const k = l === 0 ? 0.68 : 0.36;
      things.push(label(`n${id}`, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k + 0.34 + Math.abs((y2 - y1) / (x2 - x1)) * 0.3, weight.toFixed(1), { w: 1.3, size: 46, ink: weight < 0 ? CORAL : TEAL }));
    }
  })));
  sizes.forEach((count, l) => {
    for (let n = 0; n < count; n++) {
      const [x, y] = at(l, n), v = values[l]?.[n], known = v !== undefined;
      things.push({ id: `node${l}-${n}`, kind: "ball", x, y, z: 0, r, text: [known ? (l ? v.toFixed(2) : v) : ""], colour: known ? shade(v) : IDLE, ink: known && v > 0.45 ? NAVY : WHITE, glow: known ? 0.12 + v * 0.3 : 0.06 });
      if (!l) things.push(label(`name${n}`, x - r - 0.7, y, names[n], { size: 84, ink: WHITE }));
    }
    const top = middle + ((Math.max(...sizes) - 1) / 2) * down + r + 0.7, hidden = l > 0 && l < sizes.length - 1;
    things.push(label(`layer${l}`, at(l, 0)[0], top, hidden ? (deep ? `Hidden ${l}` : "Hidden layer") : l ? "Output layer" : "Input layer", { w: 5, size: 66, ink: SOFT }));
  });
  if (stage === "compare" || stage === "back") {
    const [x, y] = at(sizes.length - 1, 0);
    things.push(label("wanted", x + 0.2, y - 1.6, `expected ${frame.expected}`, { w: 4, size: 72, ink: YELLOW }));
  }

  const half = ((sizes.length - 1) / 2) * apart + 2.3, high = middle + ((Math.max(...sizes) - 1) / 2) * down + r + 1.3;
  if (!graph) return { things, box: [-half, -high, half, high], elevation: 0.1 };
  const long = TASKS[id].rounds.at(-1), x = (round) => (round / long - 0.5) * 13, y = (error) => -3.6 + error * 6;
  const line = (id, points, colour, bright, thick = 0.05) => things.push({ id, kind: "wire", points, colour, bright, thick });
  line("across", [[x(0), y(0)], [x(long), y(0)]], SOFT, 0.7);
  line("up", [[x(0), y(0)], [x(0), y(0.55)]], SOFT, 0.7);
  things.push(label("zero", x(0) - 0.5, y(0), 0, { size: 54 }), label("some", x(0) - 0.65, y(0.5), "0.5", { size: 54 }), label("error", x(0) + 1.9, y(0.6), "Mean error", { w: 4, size: 60, ink: WHITE }),
    label("rounds", 0, y(0) - 0.65, `Rounds of training, up to ${long}`, { w: 8, size: 60, ink: WHITE }));
  const points = frame.errors.map(([round, error]) => [x(round), y(error)]);
  if (points.length > 1) line("curve", points, YELLOW, 1, 0.09);
  things.push({ id: "tip", kind: "ball", x: points.at(-1)[0], y: points.at(-1)[1], z: 0.1, r: 0.2, text: [""], ink: WHITE, colour: YELLOW, glow: 0.6 });
  return { things, box: [-half, -4.8, half, high + 1.9], elevation: 0.1 };
}
