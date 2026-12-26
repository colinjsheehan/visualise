import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMIT, interrupt, stall, withPipeline, without } from "../pipeline/pipeline.js";

const numbers = Array.from({ length: LIMIT.most - LIMIT.least + 1 }, (_, i) => LIMIT.least + i);
const all = [...numbers.flatMap((n) => [without(n), withPipeline(n)]), stall(), interrupt()];
const columns = (frames) => frames.at(-1).cells.filter((c) => !c.lost);

test("3 instructions take 15 cycles without a pipeline and 7 with one, and 6 take 30 and 10", () => {
  assert.deepEqual([3, 6].map((n) => [without(n).at(-1).cycle, withPipeline(n).at(-1).cycle]), [[15, 7], [30, 10]]);
});
test("no stage holds two instructions in one cycle", () => {
  for (const frames of all) for (const f of frames) {
    const places = f.cells.map((c) => `${c.stage}/${c.column}`);
    assert.equal(new Set(places).size, places.length);
    const busy = f.at.filter((s) => s !== null);
    assert.equal(new Set(busy).size, busy.length);
  }
});
test("every instruction goes through all five stages in order and is counted once", () => {
  for (const frames of all) {
    const { at, finished } = frames.at(-1);
    assert.equal(finished, at.length);
    at.forEach((_, i) => assert.deepEqual(columns(frames).filter((c) => c.i === i && !c.waits).sort((a, b) => a.column - b.column).slice(-5).map((c) => c.stage), [0, 1, 2, 3, 4])); // the last five, because an interrupt can make it start again
  }
});
test("in the stall, the operand is fetched only after the write back, and it costs two cycles", () => {
  const cells = columns(stall()), when = (i, stage) => cells.find((c) => c.i === i && c.stage === stage && !c.waits).column;
  assert.ok(when(1, 2) > when(0, 4));
  assert.equal(stall().at(-1).cycle, withPipeline(3).at(-1).cycle + 2);
  assert.deepEqual(cells.filter((c) => c.waits).map((c) => [c.i, c.stage, c.column + 1]), [[1, 1, 4], [2, 0, 4], [1, 1, 5], [2, 0, 5]]);
});
test("an interrupt discards all but the instruction at write back, then starts again from the next one", () => {
  const frames = interrupt(), lost = frames.find((f) => f.lost.length);
  assert.deepEqual(lost.lost, [1, 2, 3, 4]);
  assert.equal(lost.at[0], 4);
  const after = frames[frames.findIndex((f) => f.handler) + 1];
  assert.deepEqual(after.at, [null, 0, null, null, null]);
});
