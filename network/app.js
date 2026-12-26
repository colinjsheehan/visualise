// Joins the neural network, the 3D view and the page.

import { RULES, TASKS, dataFor, learning, using } from "./network.js";
import { picture } from "./layout.js";
import { createLesson, element, fillTable } from "../shared/lesson.js";

const $ = (id) => document.getElementById(id);
const inputs = { use: [1, 0], deep: [1, 1, 1] };
const TASK = { learn: "small", use: "small", deep: "deep" };

// What the network says for every row of the data.
function table(id, frame) {
  const task = TASK[id], { names } = TASKS[task];
  $("answers").tHead.rows[0].replaceChildren(...[...names, "Expected", "Output"].map((t) => element("th", t)));
  fillTable($("answers"), dataFor(names.length).map((d, i) => {
    const answer = frame.answers[i], right = Math.abs(answer - d.expected) < 0.25;
    return Object.assign([...d.inputs, d.expected, { text: answer.toFixed(2), className: right ? "right" : "" }], { className: frame.example === i ? "lit" : "" });
  }));
}
function drawButtons(id) {
  $("inputs").hidden = !inputs[id];
  if (inputs[id]) $("inputs").replaceChildren(...inputs[id].map((v, i) => element("button", `${TASKS[TASK[id]].names[i]} = ${v}`, { type: "button", value: i })));
}
function change(i) {
  const id = lesson.part();
  if (!inputs[id]) return;
  inputs[id] = inputs[id].map((v, k) => (k === i ? 1 - v : v));
  drawButtons(id);
  lesson.reload("run", true);
}

const part = (id, name, run, more) => [id, { name, rules: RULES[id], run, picture: (frame) => picture(TASK[id], frame), write: (frame) => table(id, frame), enter: () => drawButtons(id), ...more }];
const lesson = createLesson(Object.fromEntries([
  part("learn", "Learning", learning),
  part("use", "Trained", () => using("small", inputs.use)),
  part("deep", "Deep learning", () => using("deep", inputs.deep)),
]), { pick(id) { if (id.startsWith("node0-")) change(Number(id.slice(6))); } });

$("inputs").addEventListener("click", ({ target }) => {
  if (!target.value) return;
  change(Number(target.value));
  $("inputs").children[target.value].focus();
});

lesson.start();
