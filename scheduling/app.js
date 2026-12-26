// Joins the scheduling routines, the 3D view and the page.

import { LESSON, LIMIT, MOVES, ROUTINES, SLICE, STATES, name, read, results, schedule, shuffle, ticks, verdict } from "./scheduling.js";
import { COLOURS, compare, single, states } from "./layout.js";
import { createView } from "../shared/things.js";
import { createPlayer } from "../shared/player.js";

const $ = (id) => document.getElementById(id);
const element = (tag, text = "", attributes = {}) => Object.assign(document.createElement(tag), { textContent: text, ...attributes });
const PAGES = { ...ROUTINES, states: { name: "Process states", rules: MOVES }, compare: { name: "Compare all four" } };

let page = "fcfs";
let processes = LESSON;
let slice = SLICE;
let runs = []; // the frames of the routine on show, or of all four
let at = 0;

let view = null;
try {
  const draw = new URLSearchParams(location.search).get("draw"); // ?draw=0 (everything on) to ?draw=3 (plainest) fixes the quality
  view = createView($("stage"), /^[0-3]$/.test(draw) ? Number(draw) : null);
} catch (error) {
  console.warn(error);
  $("stage").classList.add("none");
  $("stage").textContent = "This device can't draw the 3D view. The steps and the tables still work.";
}

const shown = () => (page === "states" ? STATES.processes : processes);
const finished = (frame) => !frame.done.includes(null);

// ---- What the page says ----

const OPENING = {
  states: "Three processes share one CPU. Press Step or Run to see why each one is running, ready or blocked.",
  compare: "Each routine gets the same four processes. Which will have the lowest average turnaround time?",
};
function sentence(frames) {
  if (at === 0) return OPENING[page] ?? "Each tower is a process, with one block for each unit of CPU time it needs. Press Step or Run.";
  if (page !== "compare") return frames[0].say;
  if (at === runs[0].length - 1) return verdict(processes, frames);
  return `Time ${frames[0].time}. Each routine has chosen who runs from ${frames[0].time - 1} to ${frames[0].time}.`;
}

function writeCounts(frame) {
  const now = [["Time", frame.time], ["On the CPU", frame.running === null ? "–" : name(frame.running)]];
  if (page === "rr" || page === "states") now.push(["Time slice used", frame.running === null ? "–" : `${frame.slice} of ${page === "rr" ? slice : STATES.slice}`]);
  now.push(["Ready queue", frame.ready.map(name).join(", ") || "–"]);
  $("counts").replaceChildren(...now.map(([title, value]) => {
    const cell = element("div");
    cell.append(element("b", value), element("span", title));
    return cell;
  }));
}

// Completion, turnaround and waiting times appear as each process finishes.
function writeProcesses(frame) {
  [...$("processes").tBodies[0].rows].forEach((row, p) => {
    const done = page === "compare" ? null : frame.done[p], { arrival, burst } = processes[p];
    const values = done === null ? ["", "", ""] : [done, done - arrival, done - arrival - burst];
    values.forEach((value, i) => { row.cells[i + 3].textContent = value; row.cells[i + 3].className = done === frame.time && !frame.keys.includes("good") && done !== null ? "new" : ""; });
  });
  const [, turnaround, waiting] = $("processes").tFoot.rows[0].cells, all = page !== "compare" && finished(frame) && results(processes, frame.done);
  turnaround.textContent = all ? all.turnaround.toFixed(2) : "";
  waiting.textContent = all ? all.waiting.toFixed(2) : "";
}

function writeMeans(frames) {
  const all = frames.map((f) => (finished(f) ? results(processes, f.done) : null)), best = Math.min(...all.map((r) => r?.turnaround ?? Infinity));
  $("means").tBodies[0].replaceChildren(...Object.values(ROUTINES).map((routine, i) => {
    const row = element("tr"), r = all[i];
    row.append(element("th", routine.name), element("td", routine.preemptive ? "Yes" : "No"),
      element("td", r ? r.turnaround.toFixed(2) : "", { className: r?.turnaround === best ? "best" : "" }), element("td", r ? r.waiting.toFixed(2) : ""));
    return row;
  }));
}

function writeReasons({ running, ready, blocked, done }) {
  const reason = (p) => {
    if (running === p) return ["Running", "It has been given CPU time and is being executed."];
    if (ready.includes(p)) return ["Ready", "It is waiting in the ready queue for CPU time."];
    if (blocked.includes(p)) return ["Blocked", "It is waiting for input or output to complete."];
    return done[p] === null ? ["–", `It arrives at time ${STATES.processes[p].arrival}.`] : ["–", `It finished at time ${done[p]}.`];
  };
  $("reasons").tBodies[0].replaceChildren(...STATES.processes.map((_, p) => {
    const row = element("tr"), title = element("th", name(p));
    title.style.setProperty("--own", COLOURS[p]);
    row.append(title, ...reason(p).map((text) => element("td", text)));
    return row;
  }));
}

const player = createPlayer({
  length: () => runs[0].length - 1,
  show(step) {
    at = step;
    const frames = runs.map((run) => run[at]), [frame] = frames, length = runs[0].at(-1).time;
    $("say").textContent = sentence(frames);
    writeCounts(frame);
    if (page !== "states") writeProcesses(frame);
    if (page === "compare") writeMeans(frames);
    if (page === "states") writeReasons(frame);
    for (const li of $("rules").children) li.classList.toggle("lit", frame.keys.includes(li.dataset.key));
    view?.show(page === "compare" ? compare(processes, frames, length) : (page === "states" ? states : single)(shown(), frame, length));
  },
});

// ---- Choosing a routine and its processes ----

function restart() {
  runs = page === "compare" ? Object.keys(ROUTINES).map((id) => ticks(schedule(processes, id, slice)))
    : page === "states" ? [schedule(STATES.processes, "rr", STATES.slice)] : [schedule(processes, page, slice)];
  view?.clear();
  player.restart();
}

function use(chosen) {
  processes = chosen;
  $("problem").textContent = "";
  [...$("processes").tBodies[0].rows].forEach((row, p) => row.querySelectorAll("input").forEach((input) => (input.value = processes[p][input.name])));
  restart();
}

function choosePage(id) {
  page = Object.hasOwn(PAGES, id) ? id : "fcfs";
  document.querySelectorAll("#pick button").forEach((b) => { if (b.value === page) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  $("rules").replaceChildren(...(PAGES[page].rules ?? []).map(([key, text]) => {
    const li = element("li", text);
    li.dataset.key = key;
    return li;
  }));
  $("counts").hidden = page === "compare"; // four routines, so there is no one CPU to describe
  $("means").hidden = page !== "compare";
  $("reasons").hidden = page !== "states";
  $("setup").hidden = page === "states";
  document.querySelectorAll(".slice").forEach((e) => (e.hidden = page !== "rr" && page !== "compare"));
  document.querySelectorAll("#processes tr > :nth-child(n+4), #processes tfoot").forEach((e) => (e.hidden = page === "compare"));
  use(processes); // drops anything half typed
}

$("processes").tBodies[0].replaceChildren(...LESSON.map((_, p) => {
  const row = element("tr"), title = element("th", name(p));
  title.style.setProperty("--own", COLOURS[p]);
  row.append(title, ...["arrival", "burst"].map((field) => {
    const cell = element("td"), input = element("input", "", { name: field, inputMode: "numeric", maxLength: 2 });
    input.setAttribute("aria-label", `${name(p)} ${field} time`);
    cell.append(input);
    return cell;
  }), element("td"), element("td"), element("td"));
  return row;
}));
$("processes").addEventListener("change", () => {
  try {
    use(read([...$("processes").tBodies[0].rows].map((row) => [...row.querySelectorAll("input")].map((input) => input.value.trim()))));
  } catch (error) { $("problem").textContent = error.message; }
});
$("setup").addEventListener("submit", (event) => event.preventDefault());
$("lesson").addEventListener("click", () => { $("slice").value = slice = SLICE; use(LESSON); });
$("shuffle").addEventListener("click", () => use(shuffle()));
$("slice").replaceChildren(...Array.from({ length: LIMIT.slice }, (_, i) => new Option(i + 1, i + 1)));
$("slice").value = slice;
$("slice").addEventListener("change", () => { slice = Number($("slice").value); restart(); });

$("pick").replaceChildren(...Object.entries(PAGES).map(([value, { name: title }]) => element("button", title, { type: "button", value })));
$("pick").addEventListener("click", ({ target }) => {
  if (!target.value) return;
  choosePage(target.value);
  history.replaceState(null, "", `#${target.value}`); // the address can be copied into a slide
});
addEventListener("hashchange", () => choosePage(location.hash.slice(1)));

choosePage(location.hash.slice(1));
