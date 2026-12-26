// The network: computers at the ends, routers between them. Packets wait in a pile
// beside A, move from node to node, and pile up again beside B.

import { DATA, LINKS, NODES } from "./packets.js";
import { box, COLOURS, CORAL, glass, IDLE, label, PALE, SOFT, WHITE, YELLOW } from "../shared/pieces.js";

const HIGH = 1.12, pile = (i) => 4.95 + (3 - i) * HIGH;

export function picture(frame) {
  const things = [], { held, broken, busy, call, packets } = frame;
  const calls = { "C-R3": 1, "R3-R5": 1, "R5-D": 1 };
  for (const id of LINKS) {
    const [a, b] = id.split("-").map((n) => NODES[n]), wire = (key, colour, bright, thick) => things.push({ id: key + id, kind: "wire", points: [a, b], colour, bright, thick });
    if (id === broken) {
      const cut = (from, to, k) => ({ id: `cut${k}`, kind: "wire", points: [from, [from[0] + (to[0] - from[0]) * 0.36, from[1] + (to[1] - from[1]) * 0.36]], colour: CORAL, bright: 1, thick: 0.09 });
      things.push(cut(a, b, 1), cut(b, a, 2), label("cut", (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, "×", { size: 110, w: 1.5, ink: CORAL }));
    } else if (held.includes(id)) wire("held", YELLOW, 1, 0.13);
    else if (id === busy) wire("busy", CORAL, 1, 0.13);
    else if (call === "through" && calls[id]) wire("call", PALE, 1, 0.1);
    else wire("link", "#6C7DC0", 0.75, 0.06);
  }
  if (busy) things.push(label("busy", 0, 6.55, "busy", { w: 3, size: 66, ink: CORAL }));
  if (held.length) things.push(label("held", 0, 0.55, "reserved", { w: 4, size: 66, ink: YELLOW }));

  for (const [id, [x, y]] of Object.entries(NODES)) {
    const router = id[0] === "R", side = id === "C" || id === "D", waits = id === "C" && call === "blocked";
    things.push(router ? { id, kind: "ball", x, y, z: 0, r: 0.85, text: [id], colour: IDLE, ink: WHITE, glow: 0.12 }
      : box(id, x, y, 1.7, 1.7, id, waits ? CORAL : side ? (call === "through" ? "#0B7564" : IDLE) : "#0B7564", { glow: waits ? 0.4 : 0.1 }));
  }
  if (call) things.push(label("call", 0, -3.4, call === "blocked" ? "C has to wait" : "C to D", { w: 6, size: 66, ink: call === "blocked" ? CORAL : PALE }));

  DATA.forEach((_, i) => things.push(glass(`place${i}`, NODES.B[0], pile(i), 2.3, HIGH - 0.06)));
  const here = {}; // how many packets are at each router, so that they don't cover each other
  for (const p of packets) {
    if (p.state === "gone") continue;
    let [x, y] = NODES[p.at], z = 1.1;
    if (p.state === "waiting") y = pile(p.n - 1);
    else if (p.state === "arrived") y = pile(p.order);
    else { here[p.at] = (here[p.at] ?? 0) + 1; y += here[p.at] * HIGH + 0.25; }
    if (p.state === "waiting" || p.state === "arrived") z = 0;
    const hurt = p.state === "lost";
    things.push(box(`p${p.numbered ? "n" : "c"}${p.n}`, x, y, p.numbered ? 2.2 : 1.5, 1, p.data, hurt ? CORAL : COLOURS[p.n - 1], { z, d: 0.8, glow: p.state === "moving" ? 0.3 : hurt ? 0.5 : 0.08, opacity: hurt ? 0.7 : 1, ...(p.numbered && { style: "pair", text: [p.data, p.n] }), from: { x: NODES.A[0], y: pile(p.n - 1), z: 0 } }));
  }
  things.push(label("sends", NODES.A[0], 1.65, "sender", { w: 3, size: 60, ink: SOFT }), label("gets", NODES.B[0], 1.65, "receiver", { w: 3, size: 60, ink: SOFT }));
  return { things, box: [-11, -4.5, 11, 9], elevation: 0.12 };
}
