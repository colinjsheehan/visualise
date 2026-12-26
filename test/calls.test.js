import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { LIMIT, PROGRAMS } from "../calls/calls.js";

const last = (list) => list.at(-1);
const all = Object.entries(PROGRAMS).flatMap(([id, p]) => p.choices.map((n) => [id, n, p.run(n)]));

test("Factorial(4): five frames at the base case, then 1, 1, 2, 6, 24 come back", () => {
  const frames = PROGRAMS.factorial.run(4);
  assert.equal(Math.max(...frames.map((f) => f.stack.length)), 5);
  assert.deepEqual(frames.filter((f) => f.passed !== null).map((f) => f.passed), [1, 1, 2, 6, 24]);
  const deepest = frames.find((f) => f.stack.length === 5);
  assert.deepEqual(deepest.stack.map((c) => [c.n, c.note]), [[4, "4 * ?"], [3, "3 * ?"], [2, "2 * ?"], [1, "1 * ?"], [0, ""]]);
  assert.equal(last(frames).main, "Answer = 24");
});

test("Countdown outputs on the way down, ToBinary on the way back up", () => {
  assert.deepEqual(last(PROGRAMS.countdown.run(3)).output, [3, 2, 1, "Done"]);
  const down = PROGRAMS.countdown.run(3), up = PROGRAMS.binary.run(13);
  const deepest = (frames) => frames.findIndex((f) => f.stack.length === Math.max(...frames.map((g) => g.stack.length)));
  assert.equal(down[deepest(down)].output.length, 3);
  assert.equal(up[deepest(up)].output.length, 0);
  for (const n of PROGRAMS.binary.choices) assert.equal(last(PROGRAMS.binary.run(n)).output.join(""), n.toString(2));
});

test("the stack changes by one frame at a time, last on first off, and every call keeps its own n", () => {
  for (const [id, n, frames] of all) {
    const own = new Map();
    frames.forEach((f, i) => {
      if (i) assert.ok(Math.abs(f.stack.length - frames[i - 1].stack.length) <= 1, `${id} ${n}`);
      const before = i ? frames[i - 1].stack.map((c) => c.id) : [], now = f.stack.map((c) => c.id), shared = Math.min(before.length, now.length);
      assert.deepEqual(now.slice(0, shared), before.slice(0, shared));
      for (const c of f.stack) { if (!own.has(c.id)) own.set(c.id, c.n); assert.equal(c.n, own.get(c.id)); }
    });
    if (id !== "endless") assert.equal(last(frames).stack.length, 0);
    assert.equal(own.size, last(frames).calls);
  }
});

test("Fib gives the Fibonacci numbers, and repeats work to do it", () => {
  const { choices, run } = PROGRAMS.fibonacci;
  assert.deepEqual(choices.map((n) => last(run(n)).main), [0, 1, 1, 2, 3, 5].map((v) => `Answer = ${v}`));
  const end = last(run(5));
  assert.equal(end.calls, 15);
  assert.equal(end.made.filter((c) => c.name === "Fib(2)").length, 3);
  assert.ok(end.made.every((c) => c.value !== null));
  assert.equal(Math.max(...run(5).map((f) => f.stack.length)), 5); // the stack holds one path of the tree, never all of it
  for (const f of run(5)) f.stack.forEach((c, i) => assert.equal(f.made.find((m) => m.id === c.id).parent, f.stack[i - 1]?.id));
});

test("Hanoi moves every disc to C, one at a time, never onto a smaller one", () => {
  for (const n of PROGRAMS.hanoi.choices) {
    const frames = PROGRAMS.hanoi.run(n), end = last(frames);
    assert.deepEqual(end.pegs, { A: [], B: [], C: Array.from({ length: n }, (_, i) => n - i) });
    assert.equal(end.output.length, 2 ** n - 1);
    for (const { pegs } of frames) for (const discs of Object.values(pegs)) assert.deepEqual(discs, [...discs].sort((a, b) => b - a));
  }
});

test("without a base case the stack fills up", () => {
  const end = last(PROGRAMS.endless.run(3));
  assert.ok(end.full);
  assert.equal(end.stack.length, LIMIT);
  assert.ok(end.output.includes(-1));
});

test("every key a frame lights is a line of code, and every keyed line is used", () => {
  for (const [id, p] of Object.entries(PROGRAMS)) {
    const known = new Set(["main", ...p.code.map((r) => r.key).filter(Boolean)]);
    const used = new Set(all.filter(([other]) => other === id).flatMap(([, , frames]) => frames.flatMap((f) => f.keys)));
    assert.deepEqual([...used].sort(), [...known].sort(), id);
  }
});

// The Python shown on the page is run for real, and must agree with the animation.
test("the Python on the page gives the same answers", () => {
  const cases = all.map(([id, n]) => ({ endless: id === "endless", source: PROGRAMS[id].code.filter((r) => r.python).map((r) => r.python).join("\n") + "\n" + PROGRAMS[id].main.python(n) }));
  const program = `import contextlib, io, json, sys
out = []
for case in json.load(sys.stdin):
    screen, names, overflow = io.StringIO(), {}, False
    with contextlib.redirect_stdout(screen):
        try: exec(case["source"], names)
        except RecursionError: overflow = True
    out.append([screen.getvalue().split("\\n")[:-1][:${LIMIT} if case["endless"] else None], names.get("Answer"), overflow])
print(json.dumps(out))`;
  const got = JSON.parse(execFileSync("python3", ["-c", program], { input: JSON.stringify(cases) }));
  all.forEach(([id, , frames], i) => {
    const end = last(frames);
    assert.deepEqual(end.output.map(String), got[i][0], all[i][0]);
    if (["factorial", "fibonacci"].includes(id)) assert.equal(end.main, `Answer = ${got[i][1]}`);
    assert.equal(got[i][2], end.full);
  });
});
