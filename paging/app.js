// Joins the virtual memory steps, the 3D view and the page.

import { LESSON, LIMIT, RULES, SEGMENTS, paging, rate, read, readOffset, shuffle, thrashing, translate } from "./paging.js";
import { crowd, pages, segments } from "./layout.js";
import { createLesson, element, fillTable } from "../shared/lesson.js";
import { COLOURS } from "../shared/pieces.js";

const $ = (id) => document.getElementById(id);
let requests = LESSON, size = LIMIT.usual, logical = { segment: 1, offset: 20 };

// A column for each request, as in the exam.
function table(frame) {
  const now = frame.request === null ? -1 : frame.n - 1, line = (title, value) => [title, ...requests.map((page, i) => ({ text: value(frame.history[i], page), className: i === now ? "now" : "" }))];
  fillTable($("faults"), [
    line("Page", (_, page) => page),
    ...Array.from({ length: size }, (_, k) => line(`Frame ${k + 1}`, (h) => h?.frames[k] ?? "")),
    line("Fault", (h) => (h?.fault ? "✓" : "")),
    line("Removed", (h) => h?.removed ?? ""),
  ]);
}

const lesson = createLesson({
  pages: {
    name: "Paging", rules: RULES.pages, run: () => paging(requests, size), picture: (frame) => pages(frame, requests), write: table,
    counts: (f) => [["Requests", `${f.n} of ${requests.length}`], ["Page faults", f.faults]],
  },
  segments: {
    name: "Segmentation", rules: RULES.segments, run: () => translate(logical.segment, logical.offset), picture: segments,
    write: (f) => fillTable($("map"), SEGMENTS.map(({ name, base, size: long }, i) => Object.assign([{ text: i, colour: COLOURS[i] }, name, base, long], { className: f.part !== "start" && f.part !== "name" && i === f.number ? "lit" : "" }))),
  },
  thrashing: {
    name: "Disk thrashing", rules: RULES.thrashing, run: thrashing, picture: crowd,
    counts: (f) => [["Processes", f.processes], ["Requests", f.n], ["Page faults", f.faults]],
    write: (f) => fillTable($("crowd"), f.sets.map((s, i) => Object.assign([i + 1, s.requests || "", s.requests ? s.faults : "", s.requests ? `${rate(s)}%` : ""], { className: f.processes === i + 1 ? "lit" : "" }))),
  },
});

// Use what was typed, or say what is wrong with it.
function attempt(problem, change) {
  try { change(); } catch (error) { $(problem).textContent = error.message; return; }
  $(problem).textContent = "";
  lesson.reload();
}
const ask = (list) => { requests = list; $("requests").value = list.join(" "); };

ask(LESSON);
$("size").replaceChildren(...LIMIT.frames.map((n) => element("option", n)));
$("size").value = size;
$("size").addEventListener("change", () => attempt("problem", () => { size = Number($("size").value); }));
$("requests").addEventListener("change", () => attempt("problem", () => ask(read($("requests").value))));
$("example").addEventListener("click", () => attempt("problem", () => ask(LESSON)));
$("shuffle").addEventListener("click", () => attempt("problem", () => ask(shuffle())));

$("segment").replaceChildren(...SEGMENTS.map((_, i) => element("option", i)));
$("segment").value = logical.segment;
$("offset").value = logical.offset;
const address = () => attempt("wrong", () => { logical = { segment: Number($("segment").value), offset: readOffset($("offset").value.trim()) }; });
$("segment").addEventListener("change", address);
$("offset").addEventListener("change", address);

lesson.start();
