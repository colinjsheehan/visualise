import { test } from "node:test";
import assert from "node:assert/strict";
import { CROWD, LESSON, MEMORY, SEGMENTS, paging, read, shuffle, thrashing, translate } from "../paging/paging.js";

const faults = (requests, size) => paging(requests, size).at(-1).faults;

test("the lesson example: 5 faults with 3 frames, 11 with 2", () => {
  assert.equal(LESSON.length, 15);
  assert.deepEqual([3, 2].map((n) => faults(LESSON, n)), [5, 11]);
});
test("first in, first out, checked against a simple version, for 300 random lists", () => {
  for (let k = 0; k < 300; k++) for (const size of [2, 3, 4]) {
    const requests = shuffle(), queue = [];
    let count = 0;
    const { history } = paging(requests, size).at(-1);
    requests.forEach((p, i) => {
      const fault = !queue.includes(p);
      if (fault) { count++; queue.push(p); if (queue.length > size) queue.shift(); }
      assert.equal(history[i].fault, fault);
      assert.deepEqual(history[i].frames.filter((x) => x !== null).sort(), [...queue].sort());
    });
    assert.equal(faults(requests, size), count);
  }
});
test("Belady: with first in first out, more frames can mean more faults", () => {
  const requests = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
  assert.deepEqual([3, 4].map((n) => faults(requests, n)), [9, 10]);
});
test("typed pages are read or explained", () => {
  assert.deepEqual(read("1, 2 3"), [1, 2, 3]);
  assert.deepEqual(read("123"), [1, 2, 3]);
  for (const text of ["", "1", "1 9", "a b", "1".repeat(21)]) assert.throws(() => read(text), /\.$/);
});
test("a logical address becomes base + offset, or is refused", () => {
  assert.equal(translate(3, 20).at(-1).address, 920);
  assert.equal(translate(1, 99).at(-1).address, 499);
  for (const f of translate(3, 50)) assert.equal(f.address, null);
});
test("segments don't overlap and fit in memory", () => {
  SEGMENTS.forEach((s, i) => assert.ok(s.base + s.size <= (SEGMENTS[i + 1]?.base ?? MEMORY)));
});
test("thrashing starts when the pages in use no longer fit", () => {
  const { sets } = thrashing().at(-1);
  sets.forEach((s, i) => {
    const pages = (i + 1) * CROWD.pages;
    assert.equal(s.requests, pages * CROWD.turns);
    if (pages <= CROWD.frames) assert.equal(s.faults, CROWD.pages); // only the new process has to load
    else assert.equal(s.faults > s.requests / 2, true);
  });
});
