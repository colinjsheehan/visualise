import { test } from "node:test";
import assert from "node:assert/strict";
import { CIRCUIT, HOPS, LINKS, ROUTES, circuit, fail, linkOf, lost, packet } from "../packets/packets.js";

const runs = { circuit: circuit(), packet: packet(), lost: lost(), fail: fail() };

test("nothing jumps: packets only move along links that exist and work", () => {
  for (const frames of Object.values(runs)) for (let i = 1; i < frames.length; i++) frames[i].packets.forEach((p, k) => {
    const was = frames[i - 1].packets[k];
    if (p.at === was.at || p.at === "A") return; // still there, or sent again
    const link = linkOf(was.at, p.at);
    assert.ok(LINKS.includes(link), `${was.at} to ${p.at}`);
    assert.notEqual(link, frames[i].broken);
  });
});
test("every message ends complete and in order, except the circuit that is cut", () => {
  for (const frames of Object.values(runs)) assert.deepEqual(frames.at(-1).packets.map((p) => [p.at, p.order]), [0, 1, 2, 3].map((i) => ["B", i]));
  assert.ok(runs.fail.some((f) => f.broken && f.packets.some((p) => p.state === "lost")));
});
test("no data moves until the whole circuit is held, and it is released at the end", () => {
  const first = runs.circuit.findIndex((f) => f.packets.some((p) => p.at !== "A"));
  assert.equal(runs.circuit[first - 1].held.length, CIRCUIT.length - 1);
  assert.equal(runs.circuit.at(-1).held.length, 0);
  for (const f of runs.circuit) assert.equal(f.call === "through" && f.held.length > 0, false);
});
test("circuit data arrives in order, packets do not", () => {
  const order = (frames) => { const seen = []; for (const f of frames) for (const p of f.packets) if (p.at === "B" && !seen.includes(p.n)) seen.push(p.n); return seen; };
  assert.deepEqual(order(runs.circuit), [1, 2, 3, 4]);
  assert.deepEqual(order(runs.packet), [1, 3, 4, 2]);
});
test("each router takes 1 off the hop counter", () => {
  runs.packet.at(-1).packets.forEach((p, i) => {
    const routers = ROUTES[i].filter((n, k, all) => n[0] === "R" && n !== all[k - 1]).length;
    assert.equal(p.hops, HOPS - routers);
  });
});
test("a packet is discarded exactly when its hop counter is zero, then sent again", () => {
  for (const f of runs.lost) for (const p of f.packets) assert.equal(p.hops === 0, p.state === "lost" || p.state === "gone");
  assert.ok(runs.lost.some((f) => f.packets[1].state === "lost"));
});
