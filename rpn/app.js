// Joins the RPN steps, the 3D view and the page.

import { EXAMPLES, RULES, evaluate, shuffle, toInfix, toRpn } from "./rpn.js";
import { row, stack } from "./layout.js";
import { createLesson, element } from "../shared/lesson.js";

const $ = (id) => document.getElementById(id);
const METHODS = { evaluate, rpn: toRpn, infix: toInfix };
const typed = { ...EXAMPLES };
let made = {};

// The stack after each token: one column for each token, top of the stack at the top.
function trace(frame) {
  const { all } = made, tallest = Math.max(...made.frames.at(-1).history.map((s) => s.length));
  $("trace").tHead.rows[0].replaceChildren(...all.map((t, i) => element("th", t, { className: i === frame.read - 1 ? "now" : "" })));
  $("trace").tBodies[0].replaceChildren(...Array.from({ length: tallest }, (_, down) => {
    const line = element("tr");
    line.append(...all.map((_, i) => element("td", frame.history[i]?.[tallest - 1 - down] ?? "", { className: i === frame.read - 1 && i === frame.history.length - 1 ? "now" : "" })));
    return line;
  }));
}

const part = (id, name, picture, more) => [id, {
  name, rules: RULES[id], picture,
  run() { made = METHODS[id](typed[id]); return made.frames; },
  enter() { $("typed").value = typed[id]; $("problem").textContent = ""; },
  ...more,
}];
const lesson = createLesson(Object.fromEntries([
  part("evaluate", "Evaluate RPN", (frame) => stack(made, frame, false), { write: trace }),
  part("rpn", "Infix to RPN", (frame) => row(made, frame)),
  part("infix", "RPN to infix", (frame) => stack(made, frame, true)),
]));

function use(text) {
  const id = lesson.part();
  $("typed").value = text;
  try {
    METHODS[id](text); // stops here if it can't be used
    typed[id] = text;
    $("problem").textContent = "";
    lesson.reload();
  } catch (error) { $("problem").textContent = error.message; }
}
$("typed").addEventListener("change", () => use($("typed").value.trim()));
$("example").addEventListener("click", () => use(EXAMPLES[lesson.part()]));
$("shuffle").addEventListener("click", () => use(shuffle(lesson.part())));

lesson.start();
