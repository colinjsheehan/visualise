import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { sections, topics, leadsTo, comesAfter } from "../map/syllabus.js";
import { now, read, watch, practise, answerOnline, from } from "../map/links.js";
import { asked as count, total, ready, on, marksFor, COVERS } from "../map/exam.js";
import { questions, marks } from "../map/questions.js";
import { paperLink } from "../map/papers.js";
import { layout, byPaper, around, PILLAR, PLATE } from "../map/layout.js";
import { models } from "../map/models.js";
import { build } from "../map/build.js";
import { find } from "../map/search.js";

const all = sections.flatMap((s) => s.parts.flatMap((p) => p.topics));
const asked = (id) => questions[id]?.length ?? 0;

test("all 20 sections are there, in order, and each topic is listed once", () => {
  assert.deepEqual(sections.map((s) => s.n), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.equal(new Set(all).size, all.length);
  assert.equal(topics.size, all.length);
  for (const t of topics.values()) { assert.match(t.need, /^[A-Z].*\.$/, t.id); assert.match(t.id, /^[a-z][a-z0-9-]*$/); }
  for (const s of sections) for (const p of s.parts) assert.ok(p.name.startsWith(`${s.n}.`), p.name);
});

test("papers: 1 to 8 are Paper 1, 9 to 12 Paper 2, 13 to 20 Paper 3, and 19 and 20 are also Paper 4", () => {
  assert.deepEqual(sections.map((s) => s.papers.join()), [..."11111111"].concat([..."2222"], [..."333333"], "3,4", "3,4"));
});

test("every line, link and question belongs to a real topic", () => {
  for (const id of [...now.topics, ...Object.keys(read), ...Object.keys(watch), ...Object.keys(practise), ...Object.keys(questions), ...Object.entries(leadsTo).flat(2)]) assert.ok(topics.has(id), id);
});

test("nothing has to be learned before itself", () => {
  const visit = (id, path) => { assert.ok(!path.includes(id), [...path, id].join(" > ")); for (const next of leadsTo[id] ?? []) visit(next, [...path, id]); };
  for (const id of topics.keys()) visit(id, []);
  assert.deepEqual(comesAfter("a-star"), ["dijkstra"]);
});

test("a question is only ever a reference, for a paper that covers its section", () => {
  for (const [id, list] of Object.entries(questions)) {
    assert.equal(new Set(list).size, list.length, `${id} has one twice`);
    for (const q of list) {
      assert.match(q, /^[JN]_2[1-6] \([1-4][1-3](, [1-4][1-3])*\) Q([1-9]|1[0-5])(\([a-j](, [a-j])*\))?$/, `${id}: ${q}`);
      const paper = Number(q[6]), { papers } = sections[topics.get(id).section - 1];
      assert.ok(papers.includes(paper) || (paper === 2 && ["linear-search", "bubble-sort"].includes(id)), `${id}: ${q}`);
    }
  }
});

test("questions we can mark online are linked, and others are not", () => {
  assert.equal(answerOnline("J_22 (42) Q2(c)"), "https://cs.epsomcollege.edu.my/p4/?task=j22-42-q2");
  assert.equal(answerOnline("J_24 (41, 43) Q3"), "https://cs.epsomcollege.edu.my/p4/?task=j24-41-q3");
  assert.equal(answerOnline("J_26 (31) Q10"), null);
});

test("links to our own pages go to a page that is there, and a part it has", () => {
  for (const [, href] of Object.values(watch).flat()) {
    if (!href.startsWith("../")) { assert.match(href, /^https:\/\/cs\.epsomcollege\.edu\.my\//); continue; }
    const [folder, part] = href.slice(3).split("/#");
    assert.ok(existsSync(new URL(`../${folder}/index.html`, import.meta.url)), href);
    const code = ["app.js", "index.html", "calls.js", "algorithms.js", "search.js", `${folder}.js`].map((f) => new URL(`../${folder}/${f}`, import.meta.url)).filter(existsSync).map((f) => readFileSync(f, "utf8")).join();
    assert.match(code, new RegExp(`\\b${part}\\b`), href);
  }
});

test("pillars stay on their own plate, don't touch, and the tallest stand at the back", () => {
  const plan = layout(sections, asked);
  for (const s of plan) {
    for (const p of s.pillars) {
      assert.ok(Math.abs(p.x - s.x) + (PILLAR.w * p.size) / 2 <= PLATE.w / 2 && Math.abs(p.z - s.z) + (PILLAR.d * p.size) / 2 <= PLATE.d / 2, p.id);
      for (const q of s.pillars) {
        if (q !== p) assert.ok(Math.abs(p.x - q.x) > PILLAR.w * p.size || Math.abs(p.z - q.z) > PILLAR.d * p.size, `${p.id} ${q.id}`);
        if (q.z < p.z) assert.ok(q.h >= p.h, `${p.id} hides behind ${q.id}`);
      }
    }
    for (const o of plan) if (o !== s) assert.ok(Math.abs(s.x - o.x) >= PLATE.w || Math.abs(s.z - o.z) >= PLATE.d);
  }
});

test("search finds a topic by name first, then by what it asks for", () => {
  const ids = (text) => find(text, sections, topics).map((f) => f.id ?? f.n);
  assert.equal(ids("stack")[0], "stacks");
  assert.equal(ids("binary se")[0], "binary-search");
  assert.ok(ids("De Morgan").includes("boolean-algebra"));
  assert.ok(ids("csma").includes("ethernet"));
  assert.equal(ids("19")[0], 19);
  assert.deepEqual(ids("zebra"), []);
  assert.deepEqual(ids("  "), []);
});

test("every topic has a model of its own, and it fits on its pillar", () => {
  assert.deepEqual(Object.keys(models).sort(), [...all].sort());
  assert.equal(new Set(Object.values(models).map((m) => JSON.stringify(m))).size, all.length);
  const colours = Object.fromEntries(["white", "navy", "hot", "cool", "soft"].map((c) => [c, { r: 1, g: 1, b: 1 }]));
  for (const [id, parts] of Object.entries(models)) {
    const g = build(parts, colours), { min, max } = g.boundingBox;
    assert.ok(g.attributes.position.array.every(Number.isFinite), id);
    const size = [min, max].map((v) => v.toArray().map((n) => n.toFixed(2)).join(" ")).join(" to ");
    assert.ok(min.x >= -0.73 && max.x <= 0.73 && min.z >= -0.66 && max.z <= 0.6 && min.y >= -0.09 && max.y <= 1.2, `${id}: ${size}`);
  }
});

test("each paper's sections stand together, with no other paper's among them", () => {
  const groups = byPaper(sections), plan = layout(sections, asked);
  assert.deepEqual(groups.map((g) => [g.name, g.sections.length]), [["Paper 1", 8], ["Paper 2", 4], ["Paper 3", 6], ["Papers 3 and 4", 2]]);
  for (const g of groups) {
    const own = plan.filter((p) => g.sections.some((s) => s.n === p.n)), [left, right, back, front] = around(own, PLATE);
    for (const p of plan) if (!own.includes(p)) assert.ok(p.x < left || p.x > right || p.z < back || p.z > front, `${p.n} is in ${g.name}`);
  }
});

test("marks are only given for questions we list, and add up", () => {
  const listed = new Set(Object.values(questions).flat());
  for (const [q, n] of Object.entries(marks)) { assert.ok(listed.has(q), q); assert.ok(Number.isInteger(n) && n > 0 && n <= 75, `${q}: ${n}`); }
  const some = ["J_22 (42) Q1", "J_25 (33) Q11"]; // we have no marks for Paper 33 of June 2025
  assert.equal(marksFor(some[1]), null);
  assert.deepEqual(total(some), { marks: marks[some[0]], known: 1 });
  assert.match(`${COVERS.from} ${COVERS.to}`, /^June 2021 June 2026$/);
});

test("choosing a paper counts only that paper's questions", () => {
  for (const id of all) assert.equal([1, 2, 3, 4].reduce((sum, p) => sum + count(id, p).length, 0), count(id).length, id);
  assert.ok(count("recursion", 4).length && count("recursion", 4).every((q) => q.includes("(4")));
  assert.ok(on(sections[18], 4) && !on(sections[12], 4) && on(sections[12], null));
  assert.ok(on(sections[18], 2), "Paper 2 has asked for searches and sorts too");
});

test("a topic has a bright edge only when there is something to open", () => {
  assert.ok(ready("stacks") && ready("exceptions"));
  assert.ok(!ready("dns"));
});

test("our pages are told which topic they were opened from, and other pages are not", () => {
  assert.equal(from("stacks", "../structures/#stack"), "../structures/?topic=stacks#stack");
  assert.equal(from("stacks", "https://cs.epsomcollege.edu.my/p4/?task=j22-42-q1"), "https://cs.epsomcollege.edu.my/p4/?task=j22-42-q1&topic=stacks");
  assert.equal(from("oop", read.oop[0][1]), read.oop[0][1]);
});

test("every visualisation has a way back to the map", () => {
  for (const folder of new Set(Object.values(watch).flat().map(([, href]) => href).filter((h) => h.startsWith("../")).map((h) => h.split("/")[1]))) {
    assert.match(readFileSync(new URL(`../${folder}/index.html`, import.meta.url), "utf8"), /shared\/back\.js/, folder);
  }
});

test("a question opens its own paper, and one without a paper has no link", () => {
  assert.match(paperLink("J_22 (42) Q1"), /^https:\/\/drive\.google\.com\/file\/d\/18YL6O23I6_hld7cqOC17s76GV7jHWVk3\/view$/);
  assert.equal(paperLink("J_26 (32) Q4"), null);
  const links = new Map(); // no two papers share a file
  for (const q of Object.values(questions).flat()) {
    const link = paperLink(q);
    if (!link) continue;
    const paper = q.match(/^\S+ \(\d+/)[0];
    assert.ok(!links.has(link) || links.get(link) === paper, q);
    links.set(link, paper);
  }
  assert.ok(links.size > 50);
});
