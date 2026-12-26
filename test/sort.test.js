import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { ALGORITHMS, beats } from "../sort/algorithms.js";
import { CHOICES, LESSON, LIMIT, parse } from "../sort/data.js";

const values = (data, frame) => frame.slots.map((i) => (i === null ? null : data[i]));
const last = (list) => list.at(-1);
let seed = 9618;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const lists = [LESSON, [5, 5], [2, 1], [7, 7, 3, 7, 1], ...Array.from({ length: 300 }, () => Array.from({ length: 2 + Math.floor(random() * (LIMIT - 1)) }, () => 1 + Math.floor(random() * 30)))];
const order = (list) => list.slice().sort((a, b) => a - b);

test("the lesson's worked answers", () => {
  const { linear, binary, bubble, insertion } = ALGORITHMS;
  assert.equal(last(linear.run(LESSON, 8)).result, 3);
  assert.equal(last(linear.run(LESSON, 10)).result, -1);
  const sorted = order(LESSON);
  assert.equal(last(binary.run(sorted, 25)).result, 4);
  const missing = binary.run(sorted, 10);
  assert.equal(last(missing).result, -1);
  assert.equal(last(missing).comparisons, 3);
  assert.deepEqual(missing.filter((f) => f.keys.includes("3")).map((f) => [f.vars.First, f.vars.Last, f.vars.Mid]), [[0, 5, 2], [0, 1, 0], [1, 1, 1]]);
  const passes = bubble.run(LESSON).filter((f) => f.keys.includes("next")).map((f) => values(LESSON, f));
  assert.deepEqual(passes.slice(0, 3), [[3, 19, 8, 25, 12, 31], [3, 8, 19, 12, 25, 31], [3, 8, 12, 19, 25, 31]]);
  const inserted = insertion.run(LESSON).filter((f) => f.keys.includes("6")).map((f) => values(LESSON, f));
  assert.deepEqual(inserted, [[3, 19, 25, 8, 31, 12], [3, 19, 25, 8, 31, 12], [3, 8, 19, 25, 31, 12], [3, 8, 19, 25, 31, 12], [3, 8, 12, 19, 25, 31]]);
});

test("comparisons match the counts taught: bubble always 15 for 6 items, insertion 5 to 15", () => {
  const count = (id, data) => last(ALGORITHMS[id].run(data)).comparisons;
  for (const data of [LESSON, order(LESSON), order(LESSON).reverse()]) assert.equal(count("bubble", data), 15);
  assert.equal(count("insertion", order(LESSON)), 5);
  assert.equal(count("insertion", order(LESSON).reverse()), 15);
});

test("no frame loses or repeats an item", () => {
  for (const data of lists) for (const id of ["bubble", "insertion"]) for (const f of ALGORITHMS[id].run(data)) {
    const seen = [...f.slots, f.held].filter((i) => i !== null).sort((a, b) => a - b);
    assert.deepEqual(seen, data.map((_, i) => i));
  }
});

test("every key a frame lights is a line of pseudocode, and every keyed line is used", () => {
  for (const [id, a] of Object.entries(ALGORITHMS)) {
    const known = new Set(a.code.map((r) => r.key).filter(Boolean)), used = new Set();
    for (const list of lists.slice(0, 60)) for (const item of a.search ? [list[0], 99, 1] : [0]) for (const f of a.run(a.sorted ? order(list) : list, item)) f.keys.forEach((k) => used.add(k));
    assert.deepEqual([...used].sort(), [...known].sort(), id);
  }
});

test("in the race both sorts make one comparison on each beat", () => {
  for (const data of lists) for (const id of ["bubble", "insertion"]) {
    const frames = ALGORITHMS[id].run(data), b = beats(frames);
    assert.deepEqual(b.map((f) => f.comparisons), b.map((_, i) => i + 1));
    assert.deepEqual(values(data, last(b)), order(data));
  }
});

// The Python shown on the page is run for real, and must agree with the animation.
test("the Python on the page gives the same answers", () => {
  const source = Object.values(ALGORITHMS).map((a) => a.code.filter((r) => r.python).map((r) => r.python).join("\n")).join("\n\n");
  const items = lists.map((l, i) => (i % 3 ? l[i % l.length] : 40));
  const program = `import json, sys
${source}
out = []
for (values, item) in json.load(sys.stdin):
    NumberItems = len(values)
    row = []
    Data = values[:]; row.append(LinearSearch(item))
    Data = sorted(values); row.append(BinarySearch(item))
    Data = values[:]; BubbleSort(); row.append(Data)
    Data = values[:]; InsertionSort(); row.append(Data)
    out.append(row)
print(json.dumps(out))`;
  const got = JSON.parse(execFileSync("python3", ["-c", program], { input: JSON.stringify(lists.map((l, i) => [l, items[i]])) }));
  lists.forEach((l, i) => {
    const sorted = order(l);
    assert.deepEqual([last(ALGORITHMS.linear.run(l, items[i])).result, last(ALGORITHMS.binary.run(sorted, items[i])).result,
      ...["bubble", "insertion"].map((id) => values(l, last(ALGORITHMS[id].run(l))))], got[i]);
    assert.deepEqual(got[i][2], sorted);
  });
});

test("the data choices and the number box", () => {
  for (const c of Object.values(CHOICES)) { const d = c.make(random); assert.ok(d.length <= LIMIT); assert.equal(new Set(d).size, d.length); assert.deepEqual(parse(d.join(", ")), d); }
  assert.throws(() => parse("3, x"), /"x" is not/);
  assert.throws(() => parse("100, 2"), /1 to 99/);
  assert.throws(() => parse("4"), /between 2/);
});
