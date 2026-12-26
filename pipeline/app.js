// Joins the pipelining steps, the 3D view and the page.

import { DEPENDENT, LIMIT, RULES, cyclesWith, cyclesWithout, interrupt, stall, withPipeline, without } from "./pipeline.js";
import { picture } from "./layout.js";
import { createLesson, element, fillTable } from "../shared/lesson.js";
import { COLOURS } from "../shared/pieces.js";

const $ = (id) => document.getElementById(id);
let n = LIMIT.usual;

const counts = (frame) => [["Clock cycles", frame.cycle], ["Completed", `${frame.finished} of ${frame.at.length}`]];
const lesson = createLesson({
  without: { name: "Without a pipeline", rules: RULES.without, run: () => without(n), picture, counts },
  with: { name: "With a pipeline", rules: RULES.with, run: () => withPipeline(n), picture, counts },
  stall: { name: "Stall", rules: RULES.stall, run: stall, picture, counts },
  interrupt: { name: "Interrupt", rules: RULES.interrupt, run: () => interrupt(), picture: (frame, frames) => picture(frame, frames, 5), counts },
});

fillTable($("program"), DEPENDENT.map((text, i) => [{ text: i + 1, colour: COLOURS[i] }, text]));
const writeTotals = () => fillTable($("totals"), [["Without a pipeline", `${n} × 5 = ${cyclesWithout(n)}`], ["With a pipeline", `5 + ${n - 1} = ${cyclesWith(n)}`]]);
$("number").replaceChildren(...Array.from({ length: LIMIT.most - LIMIT.least + 1 }, (_, i) => element("option", LIMIT.least + i)));
$("number").value = n;
$("number").addEventListener("change", () => { n = Number($("number").value); writeTotals(); lesson.reload(); });

writeTotals();
lesson.start();
