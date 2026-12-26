// Colours and lettering shared by the stack, the tree of calls and the pegs.

import * as THREE from "../vendor/three.module.min.js";
import { FONT } from "../shared/stage.js";

export const NAVY = "#1A2241", WHITE = "#ffffff", YELLOW = "#F3C969", CORAL = "#F0806A", PALE = "#82C9BE";

// A waiting call is violet at the bottom of the stack and turns green as the stack gets deeper.
const RAMP = ["#7A55DB", "#3D6BE0", "#1287B0", "#0F8F74"].map((c) => new THREE.Color(c));
export const waiting = (depth) => {
  const at = THREE.MathUtils.clamp(depth / 7, 0, 1) * (RAMP.length - 1), i = Math.min(RAMP.length - 2, Math.floor(at));
  return RAMP[i].clone().lerp(RAMP[i + 1], at - i);
};

// Writes text in one line, smaller if it would not fit.
export function write(g, text, x, y, size, width, align = "left") {
  do g.font = `700 ${size}px ${FONT}`; while (g.measureText(text).width > width && (size -= 3) > 20);
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillText(text, x, y);
}
