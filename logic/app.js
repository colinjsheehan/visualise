// Joins the logic circuits, the 3D view and the page.

import { RULES, START, action, add, bits, chain, jk, latch, number, outputs, rows } from "./logic.js";
import { chain as drawChain, circuit } from "./layout.js";
import { createLesson, element, fillTable } from "../shared/lesson.js";

const $ = (id) => document.getElementById(id);
const FLIPFLOPS = ["nor", "nand", "jk"];

// What each circuit is being given. was holds the outputs of a flip-flop before the last change.
const now = {
  half: { A: 1, B: 1 }, full: { A: 1, B: 1, Cin: 1 },
  chain: { ...Object.fromEntries(bits(6).map((b, i) => [`A${i}`, b])), ...Object.fromEntries(bits(7).map((b, i) => [`B${i}`, b])) },
  nor: { S: 1, R: 0 }, nand: { S: 0, R: 1 }, jk: { J: 1, K: 1 },
};
const was = { nor: START, nand: START, jk: START };
let pulse = true;

const column = (letter) => [0, 1, 2, 3].map((i) => now.chain[letter + i]);
const RUN = {
  half: () => add("half", now.half), full: () => add("full", now.full), chain: () => chain(column("A"), column("B")),
  nor: () => latch("nor", now.nor, was.nor), nand: () => latch("nand", now.nand, was.nand), jk: () => jk(now.jk, was.jk, pulse),
};

// ---- The truth table, with the row in use lit ----

const HEADS = { half: ["A", "B", "Carry", "Sum"], full: ["A", "B", "Cin", "Cout", "Sum"], nor: ["S", "R", "What happens", "Q", "Q"], nand: ["S", "R", "What happens", "Q", "Q"], jk: ["J", "K", "What happens", "Q", "Q"] };
const EFFECT = { hold: ["Hold", "Q", "NOT Q"], set: ["Set", 1, 0], reset: ["Reset", 0, 1], toggle: ["Toggle", "NOT Q", "Q"] };
function table(id) {
  $("truth").tHead.rows[0].replaceChildren(...HEADS[id].map((h, i) => element("th", h, { className: FLIPFLOPS.includes(id) && i === 4 ? "bar" : "" })));
  const names = Object.keys(now[id]);
  fillTable($("truth"), rows(names.length).map((values) => {
    const inputs = Object.fromEntries(names.map((n, i) => [n, values[i]])), same = names.every((n) => now[id][n] === inputs[n]);
    let result;
    if (FLIPFLOPS.includes(id)) {
      const what = action(id, inputs), both = id === "nor" ? 0 : 1;
      result = EFFECT[what] ?? ["Not allowed", both, both];
    } else {
      const { carry, sum } = add(id, inputs).at(-1).known;
      result = [carry, sum];
    }
    return Object.assign([...values, ...result].map((v) => (v === "NOT Q" ? { text: "Q", className: "bar" } : v)), { className: same ? "lit" : "" });
  }));
}

// ---- Inputs: tap them in the 3D view, or use the buttons ----

const labelOf = (id, name) => `${name} = ${now[id][name]}`;
function drawButtons(id) {
  $("inputs").hidden = id === "chain";
  if (id !== "chain") $("inputs").replaceChildren(...Object.keys(now[id]).map((name) => element("button", labelOf(id, name), { type: "button", value: name })));
  if (id === "jk") $("inputs").append(element("button", "Clock pulse", { type: "button", value: "Clock", className: "main" }));
}
function change(name) {
  const id = lesson.part();
  if (id === "jk") {
    was.jk = outputs(RUN.jk());
    pulse = name === "Clock";
  } else if (was[id]) was[id] = outputs(RUN[id]());
  if (name in now[id]) now[id][name] = 1 - now[id][name];
  refresh(id);
  lesson.reload("run", true);
}
function refresh(id) {
  drawButtons(id);
  if (id === "chain") { $("a").value = number(column("A")); $("b").value = number(column("B")); $("problem").textContent = ""; } else table(id);
}

const part = (id, name, picture, more) => [id, { name, rules: RULES[id], run: RUN[id], picture, enter: () => refresh(id), ...more }];
const own = (id) => (frame) => circuit(id, frame, FLIPFLOPS.includes(id) && frame.end && frame.known.Q === frame.known.notQ);
const lesson = createLesson(Object.fromEntries([
  part("half", "Half adder", own("half")), part("full", "Full adder", own("full")), part("chain", "4-bit adder", drawChain),
  part("nor", "SR with NOR", own("nor")), part("nand", "SR with NAND", own("nand")), part("jk", "JK flip-flop", own("jk")),
]), { pick(id) { if (id.startsWith("in:")) change(id.slice(3)); } });

$("inputs").addEventListener("click", ({ target }) => {
  const { value } = target;
  if (!value) return;
  change(value);
  $("inputs").querySelector(`[value="${value}"]`).focus();
});
$("sum").addEventListener("change", () => {
  const typed = [$("a").value.trim(), $("b").value.trim()];
  if (typed.some((t) => !/^\d{1,2}$/.test(t) || Number(t) > 15)) { $("problem").textContent = "Use whole numbers from 0 to 15. That is all four bits can hold."; return; }
  ["A", "B"].forEach((letter, k) => bits(Number(typed[k])).forEach((b, i) => (now.chain[letter + i] = b)));
  refresh("chain");
  lesson.reload("start", true);
});

lesson.start();
