import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { STRUCTURES, chain, filled, runAll } from "../structures/structures.js";

const last = (list) => list.at(-1);
const { stack, linear, circular, list, tree } = STRUCTURES;
const text = (cells) => cells.map((c) => c?.text ?? "");

test("stack: the last item in is the first out, and Pop leaves the array alone", () => {
  const frames = runAll(stack, [["push", "A"], ["push", "B"], ["pop"], ["pop"], ["pop"]]);
  assert.deepEqual(frames.filter((f, i) => f.result !== null && f.op !== frames[i + 1]?.op).map((f) => f.result), ["B", "A", ""]);
  assert.equal(last(frames).state.top, -1);
  assert.deepEqual(text(last(frames).state.cells).slice(0, 2), ["A", "B"]);
});

test("a linear queue is full with space at the front; a circular queue uses it again", () => {
  const work = [..."ABCDEF"].map((v) => ["enqueue", v]).concat([["dequeue"], ["dequeue"], ["enqueue", "G"]]);
  assert.deepEqual(last(runAll(linear, work)).output, ["Queue full"]);
  const { state } = last(runAll(circular, work));
  assert.deepEqual(text(state.cells), ["G", "B", "C", "D", "E", "F"]);
  assert.deepEqual([state.head, state.tail, state.count], [2, 1, 5]);
});

test("linked list: every node is in the list or the free list, and only once", () => {
  for (const { state, op } of runAll(list, list.script, filled(list)).filter((f, i, all) => f.op !== all[i + 1]?.op)) {
    const nodes = [...chain(state.nodes, state.start), ...chain(state.nodes, state.free)];
    assert.deepEqual(nodes.sort(), [0, 1, 2, 3, 4, 5], `after operation ${op}`);
  }
  assert.deepEqual(last(runAll(list, list.script, filled(list))).output, [40, 24, 8, 31]);
});

test("binary tree: in order is sorted order, whatever order the numbers went in", () => {
  const sorted = last(runAll(tree, tree.script, filled(tree))).output;
  assert.deepEqual(sorted, [14, 27, 38, 45, 50, 63, 72]);
  assert.deepEqual(last(runAll(tree, [...[9, 7, 5, 3, 1].map((v) => ["insert", v]), ["output"]])).output, [1, 3, 5, 7, 9]);
});

// A repeatable stream of random operations on each structure, including full and empty ones.
function random(structure, seed, length) {
  const next = (n) => (seed = (seed * 48271) % 2147483647) % n;
  const ids = Object.keys(structure.operations);
  return Array.from({ length }, () => {
    const id = ids[next(ids.length)], { takes } = structure.operations[id];
    return takes ? [id, structure.values === "letters" ? "ABCDEFGHIJ"[next(10)] : next(12) + 1] : [id];
  });
}
const work = Object.entries(STRUCTURES).map(([id, s]) => [id, s, Array.from({ length: 40 }, (_, i) => random(s, i * 977 + 11, i % 2 ? 30 : 12))]);

test("every key a frame lights is a line of that operation's code, and every keyed line is used", () => {
  for (const [id, s, runs] of work) {
    const used = {};
    for (const run of runs) for (const f of runAll(s, run)) if (f.op >= 0) for (const key of f.keys) (used[run[f.op][0]] ??= new Set()).add(key);
    for (const [op, { code }] of Object.entries(s.operations)) assert.deepEqual([...used[op]].sort(), [...new Set(["main", ...code.map((r) => r.key).filter(Boolean)])].sort(), `${id} ${op}`);
  }
});

// The Python shown on the page is run for real on the same operations, and must leave the same arrays, pointers, output and results.
test("the Python on the page does the same as the animation", () => {
  const lines = (rows) => rows.filter((r) => r.python !== undefined && r.python !== null).map((r) => r.python).join("\n");
  const cases = work.flatMap(([, s, runs]) => runs.map((run) => ({
    setup: [lines(s.setup), ...Object.values(s.operations).map((o) => lines(o.code))].join("\n"),
    calls: run.map(([id, value]) => s.operations[id].call.python(value)),
  })));
  const program = `import contextlib, io, json, sys
def look(names):
    out = {k: v for k, v in names.items() if isinstance(v, int) and (k.endswith("Pointer") or k == "NumberItems")}
    for k in ("Stack", "Queue", "List", "Tree"):
        if k in names: out["array"] = [[getattr(x, f) for f in ("Data", "Pointer", "Left", "Right") if hasattr(x, f)] if hasattr(x, "Data") else x for x in names[k]]
    return out
results = []
for case in json.load(sys.stdin):
    names, seen = {}, []
    exec(case["setup"], names)
    for call in case["calls"]:
        screen, target = io.StringIO(), call.split(" = ")[0] if " = " in call else None
        with contextlib.redirect_stdout(screen): exec(call, names)
        seen.append([look(names), screen.getvalue().split("\\n")[:-1], names[target] if target else None])
    results.append(seen)
print(json.dumps(results))`;
  const got = JSON.parse(execFileSync("python3", ["-c", program], { input: JSON.stringify(cases), maxBuffer: 1e8 }));
  let n = 0;
  for (const [id, s, runs] of work) for (const run of runs) {
    const ends = runAll(s, run).filter((f, i, all) => f.op >= 0 && f.op !== all[i + 1]?.op), python = got[n++];
    ends.forEach(({ state, output, result }, i) => {
      const { array, ...pointers } = python[i][0], where = `${id}: ${JSON.stringify(run.slice(0, i + 1))}`;
      const mine = state.cells ? text(state.cells) : state.nodes.map((x) => [x.data ?? 0, ...("pointer" in x ? [x.pointer] : [x.left, x.right])]);
      assert.deepEqual(array, mine, where);
      assert.deepEqual(pointers, Object.fromEntries(s.pointers(state, {}).filter(([, v]) => v !== undefined)), where);
      assert.deepEqual(python[i][1], output.map(String), where);
      assert.deepEqual(python[i][2], result, where);
    });
  }
});
