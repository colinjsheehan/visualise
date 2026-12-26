import { test } from "node:test";
import assert from "node:assert/strict";
import { CIRCUITS, START, add, bits, chain, gate, jk, latch, number, outputs, rows } from "../logic/logic.js";
import { chain as drawChain, circuit } from "../logic/layout.js";

test("half and full adders add", () => {
  for (const id of ["half", "full"]) for (const v of rows(CIRCUITS[id].inputs.length)) {
    const { sum, carry } = add(id, Object.fromEntries(CIRCUITS[id].inputs.map((n, i) => [n, v[i]]))).at(-1).known;
    assert.equal(carry * 2 + sum, v.reduce((a, b) => a + b));
  }
});
test("the 4-bit adder adds every pair of numbers", () => {
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) {
    const { known } = chain(bits(a), bits(b)).at(-1);
    assert.equal(number([known.S0, known.S1, known.S2, known.S3, known.C3]), a + b);
  }
});
const states = [{ Q: 0, notQ: 1 }, { Q: 1, notQ: 0 }];
test("SR with NOR gates: hold, reset, set, not allowed", () => {
  for (const was of states) assert.deepEqual([[0, 0], [0, 1], [1, 0], [1, 1]].map(([S, R]) => outputs(latch("nor", { S, R }, was))), [was, states[0], states[1], { Q: 0, notQ: 0 }]);
});
test("SR with NAND gates: not allowed, set, reset, hold", () => {
  for (const was of states) assert.deepEqual([[0, 0], [0, 1], [1, 0], [1, 1]].map(([S, R]) => outputs(latch("nand", { S, R }, was))), [{ Q: 1, notQ: 1 }, states[1], states[0], was]);
});
test("a flip-flop always settles: both gates agree with their inputs at the end", () => {
  for (const id of ["nor", "nand"]) for (const was of [...states, { Q: 0, notQ: 0 }, { Q: 1, notQ: 1 }]) for (const [S, R] of rows(2)) {
    const { known } = latch(id, { S, R }, was).at(-1);
    for (const [name, [type, from]] of Object.entries(CIRCUITS[id].gates)) assert.equal(known[name], gate(type, ...from.map((f) => known[f])));
  }
});
test("JK: hold, reset, set, toggle, and only on a clock pulse", () => {
  for (const [i, was] of states.entries()) {
    assert.deepEqual([[0, 0], [0, 1], [1, 0], [1, 1]].map(([J, K]) => outputs(jk({ J, K }, was, true))), [was, states[0], states[1], states[1 - i]]);
    assert.deepEqual(outputs(jk({ J: 1, K: 1 }, was, false)), was);
  }
});
test("every wire ends at a gate or an output, and every gate input has a wire", () => {
  for (const [id, { inputs, gates }] of Object.entries(CIRCUITS)) {
    const { things } = circuit(id, { known: Object.fromEntries(inputs.map((n) => [n, 0])), lit: null }), wires = things.filter((t) => t.kind === "wire");
    for (const [name, [, from]] of Object.entries(gates)) {
      const g = things.find((t) => t.id === `gate${name}`);
      const ends = wires.filter((w) => { const [x, y] = w.points.at(-1); return x < g.x && g.x - x <= 1.01 && Math.abs(y - g.y) < 0.6; });
      assert.equal(ends.length, from.length, `${id} ${name}`);
    }
  }
  assert.equal(drawChain(chain(bits(1), bits(1))[0]).things.filter((t) => t.id.startsWith("in:")).length, 8);
  assert.deepEqual(START, states[0]);
});
