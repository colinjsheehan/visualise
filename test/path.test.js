import test from "node:test";
import assert from "node:assert/strict";
import { beats, METHOD, neighbours, search } from "../path/search.js";
import { city, MAPS, newCity } from "../path/maps.js";

const last = (list) => list.at(-1);
let seed = 18;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const graph = (names, edges, h = []) => ({ nodes: names.map((name, i) => ({ name, x: i, z: 0, h: h[i] ?? 0 })), edges, start: 0, goal: names.length - 1 });

// A different, much simpler method, to check the answers against.
function shortest({ nodes, edges, start }) {
  const d = nodes.map((_, i) => (i === start ? 0 : Infinity));
  for (let k = 0; k < nodes.length; k++) for (const [a, b, w] of edges) { d[b] = Math.min(d[b], d[a] + w); d[a] = Math.min(d[a], d[b] + w); }
  return d;
}

// Two worked examples, with the answers written out by hand.
test("Dijkstra's algorithm: distances, order visited and route", () => {
  const g = graph(["Start", "A", "B", "C", "D", "End"], [[0, 1, 3], [0, 2, 5], [1, 2, 1], [1, 3, 7], [2, 4, 4], [3, 4, 2], [3, 5, 4], [4, 5, 5]]);
  const end = last(search(g));
  assert.deepEqual(end.distance, [0, 3, 4, 10, 8, 13]);
  assert.deepEqual(end.visited, [0, 1, 2, 4, 3, 5]);
  assert.deepEqual(end.path, [0, 1, 2, 4, 5]);
  assert.deepEqual(end.history[2], [5, 4]);
});

test("A*: the table, row by row, and the path", () => {
  const g = graph(["Begin", "P", "Q", "R", "S", "Goal"], [[0, 1, 2], [0, 2, 4], [1, 2, 1], [1, 3, 5], [2, 4, 3], [3, 4, 2], [3, 5, 3], [4, 5, 6]], [9, 7, 6, 3, 5, 0]);
  const end = last(search(g, { astar: true }));
  assert.deepEqual(end.rows.map((r) => [r.from, r.to, r.g.join(" + "), r.h, r.f, r.replaced]), [
    [0, 0, "0", 9, 9, false], [0, 1, "2", 7, 9, false], [0, 2, "4", 6, 10, true], [1, 2, "2 + 1", 6, 9, false], [1, 3, "2 + 5", 3, 10, false], [2, 4, "2 + 1 + 3", 5, 11, false], [3, 5, "2 + 5 + 3", 0, 10, false],
  ]);
  assert.deepEqual(end.path, [0, 1, 3, 5]);
});

const maps = [MAPS.six.make(), MAPS.fourteen.make(), ...Array.from({ length: 60 }, () => newCity(random))];

test("the heuristic never overestimates, so A* is right to trust it", () => {
  for (const g of maps) {
    const toGoal = shortest({ ...g, start: g.goal });
    g.nodes.forEach((n, i) => assert.ok(n.h <= toGoal[i], n.name));
    for (const [a, b, w] of g.edges) assert.ok(Math.abs(g.nodes[a].h - g.nodes[b].h) <= w, "a visited node never needs a second look");
  }
});

test("both algorithms find the shortest route on every map, and A* never visits more nodes", () => {
  for (const g of maps) {
    const right = shortest(g), all = last(search(g)), d = last(search(g, { stopAtGoal: true })), a = last(search(g, { astar: true }));
    assert.deepEqual(all.distance, right);
    assert.equal(d.distance[g.goal], right[g.goal]);
    assert.equal(a.distance[g.goal], right[g.goal]);
    assert.ok(a.visited.length <= d.visited.length);
    const next = neighbours(g);
    for (const end of [all, d, a]) assert.equal(end.path.slice(1).reduce((sum, n, i) => sum + next[end.path[i]].find(([k]) => k === n)[1], 0), right[g.goal]);
  }
});

test("every step of the method is used and nothing else is lit", () => {
  for (const [id, options] of [["dijkstra", {}], ["astar", { astar: true }]]) {
    const used = new Set(maps.slice(0, 2).flatMap((g) => search(g, options).flatMap((f) => f.step)));
    assert.deepEqual([...used].sort(), METHOD[id].map((_, i) => i + 1));
  }
});

test("on the 14-node map A* visits 6 nodes and Dijkstra's algorithm visits all 14", () => {
  const g = MAPS.fourteen.make();
  assert.equal(last(search(g, { astar: true })).visited.length, 6);
  assert.equal(last(search(g, { stopAtGoal: true })).visited.length, 14);
});

test("in the comparison each algorithm visits one more node on every step", () => {
  for (const g of maps.slice(0, 20)) for (const astar of [true, false]) {
    const b = beats(search(g, { astar, stopAtGoal: true }));
    b.slice(0, -1).forEach((f, i) => assert.equal(f.visited.length, i));
  }
});

test("a goal that is walled in is reported, not searched for ever", () => {
  const { goal } = newCity(random);
  const g = city(new Set([goal - 1, goal + 1, goal - 25, goal + 25]));
  for (const astar of [true, false]) assert.match(last(search(g, { astar, stopAtGoal: true })).say, /no route/);
});
