// Every layout, at every step: each thing has its own id, a place, and something to say.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as rpn from "../rpn/rpn.js";
import * as rpnLayout from "../rpn/layout.js";
import * as pipeline from "../pipeline/pipeline.js";
import { picture as drawPipeline } from "../pipeline/layout.js";
import * as packets from "../packets/packets.js";
import { picture as drawPackets } from "../packets/layout.js";
import * as paging from "../paging/paging.js";
import * as pagingLayout from "../paging/layout.js";
import * as logic from "../logic/logic.js";
import * as logicLayout from "../logic/layout.js";
import * as network from "../network/network.js";
import { picture as drawNetwork } from "../network/layout.js";
import * as media from "../media/media.js";
import * as mediaLayout from "../media/layout.js";

function check(name, frames, draw) {
  test(name, () => {
    frames.forEach((frame, i) => {
      const { things, box } = draw(frame, frames), ids = things.map((t) => t.id), where = `${name}, step ${i}`;
      assert.equal(new Set(ids).size, ids.length, `${where}: ${ids.filter((id, k) => ids.indexOf(id) !== k)} is used twice`);
      for (const t of things) for (const key of ["x", "y", "z", "w", "h", "d", "r", "bright", "opacity"]) if (key in t) assert.ok(Number.isFinite(t[key]) || (key === "z" && t[key] === undefined), `${where}: ${t.id} ${key}`);
      assert.ok(box.every(Number.isFinite), where);
      assert.doesNotMatch(frame.say, /undefined|NaN|null|\[object/, where);
      assert.match(frame.say, /[.?]$/, where);
      assert.ok(Array.isArray(frame.keys), where);
    });
  });
}

for (const [id, run] of [["evaluate", rpn.evaluate], ["infix", rpn.toInfix]]) { const made = run(rpn.EXAMPLES[id]); check(`RPN ${id}`, made.frames, (f) => rpnLayout.stack(made, f, id === "infix")); }
{ const made = rpn.toRpn(rpn.EXAMPLES.rpn); check("RPN rpn", made.frames, (f) => rpnLayout.row(made, f)); }
for (const n of [2, 6]) { check(`${n} without a pipeline`, pipeline.without(n), drawPipeline); check(`${n} with a pipeline`, pipeline.withPipeline(n), drawPipeline); }
check("pipeline stall", pipeline.stall(), drawPipeline);
check("pipeline interrupt", pipeline.interrupt(), (f, all) => drawPipeline(f, all, 5));
for (const id of ["circuit", "packet", "lost", "fail"]) check(`packets ${id}`, packets[id](), drawPackets);
check("paging", paging.paging(paging.LESSON, 2), (f) => pagingLayout.pages(f, paging.LESSON));
for (const [s, o] of [[0, 0], [3, 49], [2, 999]]) check(`segment ${s}, ${o}`, paging.translate(s, o), pagingLayout.segments);
check("thrashing", paging.thrashing(), pagingLayout.crowd);
check("half adder", logic.add("half", { A: 1, B: 0 }), (f) => logicLayout.circuit("half", f));
check("full adder", logic.add("full", { A: 1, B: 0, Cin: 1 }), (f) => logicLayout.circuit("full", f));
check("4-bit adder", logic.chain([1, 1, 1, 1], [1, 0, 0, 0]), logicLayout.chain);
for (const id of ["nor", "nand"]) check(`SR ${id}`, logic.latch(id, { S: 1, R: 1 }, logic.START), (f) => logicLayout.circuit(id, f, true));
check("JK", logic.jk({ J: 1, K: 1 }, logic.START, true), (f) => logicLayout.circuit("jk", f));
check("network learning", network.learning(), (f) => drawNetwork("small", f));
check("network deep", network.using("deep", [1, 0, 1]), (f) => drawNetwork("deep", f));
for (const rate of media.SOUND.rates) for (const depth of media.SOUND.depths) check(`sound ${rate} kHz, ${depth} bits`, media.sound(rate, depth), mediaLayout.sound);
for (const width of media.IMAGE.widths) for (const depth of media.IMAGE.depths) check(`image ${width}, ${depth} bits`, media.image(width, depth), mediaLayout.image);
