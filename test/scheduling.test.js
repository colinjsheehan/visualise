import test from "node:test";
import assert from "node:assert/strict";
import { LESSON, LIMIT, MOVES, ROUTINES, STATES, read, results, schedule, shuffle, ticks, verdict } from "../scheduling/scheduling.js";
import { compare, single, states } from "../scheduling/layout.js";

let seed = 9618;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const ids = Object.keys(ROUTINES), end = (processes, id, slice) => schedule(processes, id, slice).at(-1);
const sets = [LESSON, ...Array.from({ length: 200 }, () => shuffle(random)), [{ arrival: 3, burst: 2 }, { arrival: 9, burst: 1 }, { arrival: 0, burst: 1 }, { arrival: 0, burst: 1 }]];
const timeline = (cells) => cells.reduce((runs, p, t) => { if (runs.at(-1)?.[0] === p) runs.at(-1)[2] = t + 1; else runs.push([p, t, t + 1]); return runs; }, []);

test("the answers in the lessons: completion, turnaround and averages", () => {
  const expected = { fcfs: [[7, 11, 12, 16], 8.75, 4.75], sjf: [[7, 12, 8, 16], 8, 4], srt: [[16, 7, 5, 11], 7, 3], rr: [[15, 14, 10, 16], 11, 7] };
  for (const [id, [done, turnaround, waiting]] of Object.entries(expected)) {
    const last = end(LESSON, id);
    assert.deepEqual(last.done, done, id);
    const r = results(LESSON, last.done);
    assert.deepEqual([r.turnaround, r.waiting], [turnaround, waiting], id);
  }
  const task = [[0, 6], [1, 2], [2, 4], [3, 1]].map(([arrival, burst]) => ({ arrival, burst }));
  assert.deepEqual(end(task, "fcfs").done, [6, 8, 12, 13]);
  assert.deepEqual(end(task, "sjf").done, [6, 9, 13, 7]);
});

test("the round robin and shortest remaining time traces in the lesson, queue by queue", () => {
  const picks = (id) => schedule(LESSON, id).filter((f) => f.keys.includes("pick")).map((f) => [f.time, f.running, f.ready]);
  assert.deepEqual(timeline(end(LESSON, "rr").cells), [[0, 0, 3], [1, 3, 6], [0, 6, 9], [2, 9, 10], [3, 10, 13], [1, 13, 14], [0, 14, 15], [3, 15, 16]]);
  assert.deepEqual(picks("rr"), [[0, 0, []], [3, 1, [0]], [6, 0, [2, 3, 1]], [9, 2, [3, 1, 0]], [10, 3, [1, 0]], [13, 1, [0, 3]], [14, 0, [3]], [15, 3, []]]);
  assert.deepEqual(timeline(end(LESSON, "srt").cells), [[0, 0, 2], [1, 2, 4], [2, 4, 5], [1, 5, 7], [3, 7, 11], [0, 11, 16]]);
});

// A second, much simpler version of each routine: decide afresh at every unit of time.
test("a plain second version of each routine gives the same timelines", () => {
  for (const processes of sets) for (const id of ids) for (const slice of id === "rr" ? [1, 2, 3, 6] : [3]) {
    const left = processes.map((p) => p.burst), cells = [], queue = [];
    let on = null, used = 0;
    for (let t = 0; left.some(Boolean); t++) {
      processes.forEach((p, i) => p.arrival === t && queue.push(i));
      if (id === "rr" && on !== null && left[on] && used === slice) { queue.push(on); on = null; }
      if (id === "srt" && on !== null && left[on]) { queue.push(on); on = null; }
      if (on !== null && !left[on]) on = null;
      if (on === null && queue.length) {
        const best = id === "fcfs" || id === "rr" ? queue[0] : queue.slice().sort((a, b) => left[a] - left[b] || processes[a].arrival - processes[b].arrival || a - b)[0];
        queue.splice(queue.indexOf(best), 1);
        on = best;
        used = 0;
      }
      cells.push(on);
      if (on !== null) { left[on]--; used++; }
    }
    assert.deepEqual(end(processes, id, slice).cells, cells, `${id} ${slice} ${JSON.stringify(processes)}`);
  }
});

test("every process is in one place at a time, and gets exactly its burst time", () => {
  for (const processes of sets) for (const id of ids) for (const f of schedule(processes, id)) {
    const places = [...f.ready, ...f.blocked, ...(f.running === null ? [] : [f.running])];
    assert.equal(new Set(places).size, places.length);
    processes.forEach((p, i) => {
      assert.equal(f.cells.filter((c) => c === i).length + f.left[i], p.burst);
      if (f.done[i] !== null) assert.ok(!places.includes(i));
    });
  }
});

test("only the pre-emptive routines interrupt, and all four finish together", () => {
  for (const processes of sets) {
    const ends = ids.map((id) => end(processes, id));
    ends.forEach((e, i) => { if (!ROUTINES[ids[i]].preemptive) assert.ok(timeline(e.cells).filter(([p]) => p !== null).length === 4); });
    assert.equal(new Set(ends.map((e) => e.time)).size, 1);
    const averages = ends.map((e) => results(processes, e.done).turnaround);
    assert.equal(Math.min(...averages), averages[2]); // shortest remaining time is never beaten
    assert.ok(verdict(processes, ends).includes("shortest remaining time") || new Set(averages).size === 1);
    ids.forEach((id) => { const t = ticks(schedule(processes, id)); assert.deepEqual(t.map((f) => f.time), t.map((_, i) => i)); });
  }
});

test("the states example makes all four moves, and every rule is lit at some point", () => {
  const frames = schedule(STATES.processes, "rr", STATES.slice), used = new Set(frames.flatMap((f) => f.keys));
  MOVES.forEach(([key]) => assert.ok(used.has(key), key));
  assert.ok(frames.some((f) => f.running !== null && f.ready.length && f.blocked.length)); // all three states at once
  for (const id of ids) {
    const lit = new Set(sets.flatMap((s) => schedule(s, id).flatMap((f) => f.keys)));
    ROUTINES[id].rules.forEach(([key]) => assert.ok(lit.has(key), `${id} ${key}`));
  }
});

test("nothing is drawn twice, or outside the picture", () => {
  const check = ({ things, box: [left, bottom, right, top] }) => {
    assert.equal(new Set(things.map((t) => t.id)).size, things.length);
    for (const t of things) if (t.kind === "box") assert.ok(t.x - t.w / 2 >= left && t.x + t.w / 2 <= right && t.y - t.h / 2 >= bottom && t.y + t.h / 2 <= top, `${t.id} ${JSON.stringify(t)}`);
  };
  for (const processes of sets.slice(0, 40)) {
    for (const id of ids) { const frames = schedule(processes, id); frames.forEach((f) => check(single(processes, f, frames.at(-1).time))); }
    const runs = ids.map((id) => ticks(schedule(processes, id)));
    runs[0].forEach((_, i) => check(compare(processes, runs.map((r) => r[i]), runs[0].at(-1).time)));
  }
  const frames = schedule(STATES.processes, "rr", STATES.slice);
  frames.forEach((f) => check(states(STATES.processes, f, frames.at(-1).time)));
});

test("numbers typed in the table", () => {
  assert.deepEqual(read(LESSON.map((p) => [String(p.arrival), String(p.burst)])), LESSON);
  const bad = (change, words) => assert.throws(() => read(LESSON.map((p, i) => (i ? [String(p.arrival), String(p.burst)] : change))), words);
  bad(["", "3"], /P1: the arrival/);
  bad(["10", "3"], /arrival/);
  bad(["0", "0"], /burst time must be from 1/);
  bad(["0", "2.5"], /burst/);
  assert.throws(() => read(Array(4).fill(["0", "7"])), /add up to 24/);
  sets.slice(1, -1).forEach((s) => assert.ok(s.reduce((n, p) => n + p.burst, 0) <= LIMIT.total));
});
