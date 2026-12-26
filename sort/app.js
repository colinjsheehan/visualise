// Joins the algorithms, the 3D view and the page.

import { ALGORITHMS, beats, ready } from "./algorithms.js";
import { CHOICES, LESSON, parse } from "./data.js";
import { createView } from "./view.js";

const $ = (id) => document.getElementById(id);
const PAGES = { ...ALGORITHMS, race: { name: "Sort race", race: ["bubble", "insertion"] } };

let page = "bubble";   // which algorithm, or the race
let numbers = [];      // as chosen, before a binary search puts them in order
let find = 0;
let runs = [];         // the frames of each algorithm on show: one, or two in the race
let at = 0;            // how many steps have been taken
let timer = 0;

let view = null;
try {
  // ?draw=0 (everything on) to ?draw=3 (plainest) fixes the quality. Without it the page decides.
  const draw = new URLSearchParams(location.search).get("draw");
  view = createView($("stage"), /^[0-3]$/.test(draw) ? Number(draw) : null);
} catch (error) {
  console.warn(error);
  $("stage").classList.add("none");
  $("stage").textContent = "This device can't draw the 3D view. The steps and the code still work.";
}

const element = (tag, text, attributes = {}) => Object.assign(document.createElement(tag), { textContent: text, ...attributes });
const length = () => Math.max(...runs.map((r) => r.length)) - 1;
const frameOf = (run) => run[Math.min(at, run.length - 1)];

// ---- What the page says ----

function sentence() {
  const algorithm = PAGES[page];
  if (algorithm.race) {
    if (at === 0) return "On every step, each sort makes one comparison. Which will finish first?";
    const [bubble, insertion] = runs.map((r) => r.at(-1).comparisons);
    if (at < Math.min(bubble, insertion)) return `Comparison ${at} in each sort.`;
    if (at < length()) return `Insertion sort is finished after ${insertion} comparisons. Bubble sort carries on.`;
    if (bubble === insertion) return `Both needed ${bubble} comparisons. Reverse order is the worst case for insertion sort.`;
    return `Bubble sort needed ${bubble} comparisons and insertion sort needed ${insertion}.`;
  }
  if (at > 0) return frameOf(runs[0]).say;
  if (algorithm.sorted) return `A binary search needs sorted data, so these are in order. The item to find is ${find}.`;
  if (algorithm.search) return `The item to find is ${find}. The data can be in any order.`;
  return "Press Step to carry out one step, or Run to watch the whole sort.";
}

function writeCounts() {
  const lists = PAGES[page].race ?? [page];
  $("counts").replaceChildren(...lists.map((id, i) => {
    const { name, counts, moveName } = ALGORITHMS[id], frame = frameOf(runs[i]);
    const group = element("div", "");
    if (lists.length > 1) group.append(element("strong", name));
    const row = element("div", "", { className: "pair" });
    for (const [label, value] of [[counts, frame.comparisons], [moveName, frame.moves]]) {
      if (!label) continue;
      const cell = element("div", "");
      cell.append(element("b", value), element("span", label));
      row.append(cell);
    }
    group.append(row);
    return group;
  }));
}

function writeLit() {
  const { keys } = frameOf(runs[0]);
  $("listing").querySelectorAll("li").forEach((li) => li.classList.toggle("lit", li.dataset.keys.split(" ").some((k) => k && keys.includes(k))));
  const list = $("listing"), lit = list.querySelector(".lit"); // keep the lit line in sight without moving the page
  if (lit) {
    const top = lit.offsetTop - list.offsetTop;
    if (top < list.scrollTop || top + lit.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top - 20;
  }
}

function refresh(ms = 0) {
  $("say").textContent = sentence();
  writeCounts();
  if (!PAGES[page].race) writeLit();
  view?.show(runs.map(frameOf), ms);
  $("run").textContent = timer ? "Pause" : "Run";
  $("step").disabled = $("run").disabled = at >= length();
  $("back").disabled = $("restart").disabled = at === 0;
}

// ---- Moving through the steps ----

const pace = () => Number($("speed").value);
function pause() { clearTimeout(timer); timer = 0; }
function go(to, ms = 0) {
  at = Math.max(0, Math.min(length(), to));
  refresh(ms);
}
function runOn() {
  timer = setTimeout(() => {
    if (at + 1 >= length()) pause(); else runOn();
    go(at + 1, pace() * 0.8);
  }, at === 0 ? 0 : pace());
}

$("step").addEventListener("click", () => { pause(); go(at + 1, Math.min(600, pace() * 0.8)); });
$("back").addEventListener("click", () => { pause(); go(at - 1, 250); });
$("restart").addEventListener("click", () => { pause(); go(0, 400); });
$("run").addEventListener("click", () => {
  if (timer) { pause(); refresh(); } else { runOn(); $("run").textContent = "Pause"; }
});
document.addEventListener("keydown", (event) => {
  if (event.target.matches("select, input") || event.ctrlKey || event.metaKey || event.altKey) return;
  const button = { ArrowRight: "step", ArrowLeft: "back" }[event.key];
  if (button) { event.preventDefault(); $(button).click(); }
});

// ---- Choosing an algorithm and its data ----

function restart() {
  pause();
  const algorithm = PAGES[page];
  const data = algorithm.sorted ? numbers.slice().sort((a, b) => a - b) : numbers;
  const ids = algorithm.race ?? [page];
  runs = ids.map((id) => {
    const frames = ALGORITHMS[id].run(data, find);
    return [ready(data), ...(algorithm.race ? beats(frames) : frames)];
  });
  view?.load(ids.map((id) => ({
    data, lifts: id === "insertion", pointers: algorithm.race ? [] : ALGORITHMS[id].pointers,
    title: algorithm.race && ALGORITHMS[id].name, target: algorithm.search ? find : undefined,
  })));
  go(0);
}

let tab = "pseudocode";
function writeListing() {
  const algorithm = PAGES[page];
  $("code").hidden = !!algorithm.race;
  if (algorithm.race) return;
  document.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === tab));
  const lines = tab === "words" ? algorithm.words : algorithm.code.filter((r) => r[tab]).map((r) => [r.key, r[tab]]);
  $("listing").className = tab === "words" ? "words" : "code";
  $("listing").replaceChildren(...lines.map(([keys, text]) => {
    const li = element("li", text.trim());
    li.dataset.keys = keys;
    li.style.setProperty("--in", text.length - text.trimStart().length);
    return li;
  }));
}

function chooseData() {
  const own = $("data").value === "own";
  document.querySelectorAll(".own").forEach((e) => (e.hidden = !own));
  $("problem").textContent = "";
  if (own) { $("own").value ||= numbers.join(", "); readOwn(); return; }
  numbers = CHOICES[$("data").value].make();
  chooseFind();
  restart();
}
function chooseFind() {
  // The lesson looks for 25 first. Otherwise, any number that is there.
  find = numbers === LESSON ? 25 : numbers[Math.floor(Math.random() * numbers.length)];
  $("find").value = find;
}
function readOwn() {
  try {
    numbers = parse($("own").value);
    $("problem").textContent = "";
    if (!numbers.includes(find)) chooseFind();
    restart();
  } catch (error) { $("problem").textContent = error.message; }
}

function choosePage(id) {
  const was = PAGES[page];
  page = PAGES[id] ? id : "bubble";
  const algorithm = PAGES[page];
  document.querySelectorAll("#pick button").forEach((b) => { if (b.value === page) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  document.querySelectorAll(".find").forEach((e) => (e.hidden = !algorithm.search));
  // The order of the data matters to a sort. A search only needs a choice of numbers.
  const searchNames = { lesson: "Six numbers", random: "Twelve numbers" };
  const choices = algorithm.search ? Object.entries(searchNames) : Object.entries(CHOICES).map(([key, c]) => [key, c.name]);
  const kept = $("data").value;
  $("data").replaceChildren(...choices.map(([key, name]) => new Option(name, key)), new Option("Your own numbers", "own"));
  $("data").value = kept === "own" || choices.some(([key]) => key === kept) ? kept : "random";
  writeListing();
  if (!numbers.length || $("data").value !== kept || !!was.search !== !!algorithm.search) chooseData(); else restart();
}

$("pick").replaceChildren(...Object.entries(PAGES).map(([value, { name }]) => element("button", name, { type: "button", value })));
$("pick").addEventListener("click", ({ target }) => {
  if (!target.value) return;
  choosePage(target.value);
  history.replaceState(null, "", `#${target.value}`); // the address can be copied into a slide
});
addEventListener("hashchange", () => choosePage(location.hash.slice(1))); // so a slide can link to /sort/#binary
$("tabs").addEventListener("click", (event) => { if (event.target.dataset.tab) { tab = event.target.dataset.tab; writeListing(); writeLit(); } });
$("data").addEventListener("change", chooseData);
$("own").addEventListener("change", readOwn);
$("setup").addEventListener("submit", (event) => { event.preventDefault(); if ($("data").value === "own") readOwn(); });
$("find").addEventListener("change", () => {
  const value = Number($("find").value);
  if (!Number.isInteger(value) || value < 1 || value > 99) { $("problem").textContent = "Enter a whole number from 1 to 99 to find."; return; }
  $("problem").textContent = "";
  find = value;
  restart();
});

$("data").replaceChildren(new Option("", "random"));
choosePage(location.hash.slice(1));
