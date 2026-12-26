// Joins the search, the 3D map and the page.

import { beats, METHOD, search } from "./search.js";
import { city, MAPS } from "./maps.js";
import { createView } from "./view.js";
import { createPlayer } from "../shared/player.js";

const $ = (id) => document.getElementById(id);
const PAGES = { dijkstra: { name: "Dijkstra" }, astar: { name: "A*", astar: true }, compare: { name: "Dijkstra v A*", compare: true } };

let page = "dijkstra";
let graph = null;
let runs = [];     // the frames of each algorithm on show: one, or two in the comparison
let at = 0;        // how many steps have been taken

let view = null;
try {
  const draw = new URLSearchParams(location.search).get("draw"); // ?draw=0 (everything on) to ?draw=3 (plainest) fixes the quality
  view = createView($("stage"), { fixedLevel: /^[0-3]$/.test(draw) ? Number(draw) : null, onSquare: toggleWall });
} catch (error) {
  console.warn(error);
  $("stage").classList.add("none");
  $("stage").textContent = "This device can't draw the 3D map. The steps and the working still work.";
}

const element = (tag, text = "", attributes = {}) => Object.assign(document.createElement(tag), { textContent: text, ...attributes });
const length = () => Math.max(...runs.map((r) => r.length)) - 1;
const frameOf = (run) => run[Math.min(at, run.length - 1)];
const name = (i) => graph.nodes[i].name;

// ---- What the page says ----

function sentence() {
  if (!PAGES[page].compare) return frameOf(runs[0]).say;
  if (at === 0) return "The same map in both. On every step, each algorithm visits one more node. Which will reach Goal first?";
  const [dijkstra, astar] = runs.map((r) => r.at(-1)), cost = astar.distance[graph.goal];
  if (at < length()) return at < runs[1].length - 1 ? "Dijkstra's algorithm spreads out evenly from Start. A* leans towards Goal." : "A* has reached Goal. Dijkstra's algorithm is still searching in every direction.";
  if (cost === Infinity) return "There is no route to Goal, so both had to try everything they could reach.";
  return `Both found a shortest route of ${cost}. ${astar.visited.length < dijkstra.visited.length ? "A* visited fewer nodes, because its heuristic points it towards Goal." : "The heuristic did not save A* any nodes this time."}`;
}

function writeCounts() {
  const titles = PAGES[page].compare ? ["Dijkstra", "A*"] : [null];
  $("counts").replaceChildren(...titles.map((title, i) => {
    const frame = frameOf(runs[i]), cost = frame.distance[graph.goal], group = element("div"), row = element("div", "", { className: "pair" });
    if (title) group.append(element("strong", title));
    for (const [label, value] of [["Nodes visited", frame.visited.length], ["Cost to Goal", cost === Infinity ? "∞" : cost]]) {
      const cell = element("div");
      cell.append(element("b", value), element("span", label));
      row.append(cell);
    }
    group.append(row);
    return group;
  }));
}

function tableRow(cells, className) {
  const tr = element("tr", "", { className });
  tr.append(...cells.map((c) => { const td = element("td"); td.append(...[c].flat()); return td; }));
  return tr;
}

function writeWorking() {
  const frame = frameOf(runs[0]), head = element("tr"), { path } = frame;
  let rows;
  if (PAGES[page].astar) {
    head.append(...["From", "Node", "g", "h", "f"].map((t) => element("th", t)));
    rows = frame.rows.map((r, i) => tableRow([name(r.from), name(r.to), r.g.join(" + "), String(r.h), String(r.f)],
      r.replaced ? "replaced" : path?.includes(r.to) ? "route" : i === frame.rows.length - 1 && frame.step.includes(4) || (!path && r.to === frame.current) ? "lit" : ""));
  } else {
    head.append(...["Node", "Distance", "Visited"].map((t) => element("th", t)));
    rows = graph.nodes.map((node, i) => {
      const old = frame.history[i].slice(0, -1).map((d) => element("s", d)), order = frame.visited.indexOf(i);
      const distance = [...old, String(frame.history[i].at(-1) ?? "∞")];
      return tableRow([node.name, distance, order < 0 ? "" : String(order + 1)], path?.includes(i) ? "route" : i === frame.checking?.[1] || i === frame.current ? "lit" : "");
    });
  }
  $("table").replaceChildren(head, ...rows);
  $("listing").querySelectorAll("li").forEach((li, i) => li.classList.toggle("lit", frame.step.includes(i + 1)));
  // Keep the newest working in sight without moving the page.
  const box = $("working"), lit = [...box.querySelectorAll(".lit")].filter((e) => e.offsetParent).at(-1);
  if (lit) {
    const row = lit.getBoundingClientRect(), frameBox = box.getBoundingClientRect();
    if (row.top < frameBox.top + 28) box.scrollTop -= frameBox.top + 28 - row.top;
    if (row.bottom > frameBox.bottom) box.scrollTop += row.bottom - frameBox.bottom;
  }
}

const player = createPlayer({
  length,
  pace: () => Number($("speed").value) * (graph.squares ? 0.12 : 1), // the city has hundreds of squares
  show(step, ms) {
    at = step;
    $("say").textContent = sentence();
    writeCounts();
    if (!PAGES[page].compare) writeWorking();
    view?.show(runs.map(frameOf), ms);
  },
});

// ---- Choosing an algorithm and a map ----

function restart() {
  const { astar = false, compare } = PAGES[page];
  runs = compare ? [false, true].map((a) => beats(search(graph, { astar: a, stopAtGoal: true }))) : [search(graph, { astar })];
  view?.load(compare ? [{ graph, title: "Dijkstra's algorithm" }, { graph, astar: true, title: "A*" }] : [{ graph, astar }]);
  $("shuffle").hidden = $("tip").hidden = !graph.squares;
  player.restart();
}

function toggleWall(i) {
  if (i === graph.start || i === graph.goal) return;
  const walls = new Set(graph.walls);
  if (!walls.delete(i)) walls.add(i);
  graph = city(walls);
  restart();
}

function writeTabs(tab) {
  document.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === tab));
  $("table").hidden = tab !== "table";
  $("listing").hidden = tab !== "method";
}

function chooseMap() {
  graph = MAPS[$("map").value].make();
  restart();
}

function choosePage(id) {
  page = PAGES[id] ? id : "dijkstra";
  const { compare } = PAGES[page], kept = $("map").value;
  document.querySelectorAll("#pick button").forEach((b) => { if (b.value === page) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  $("code").hidden = !!compare;
  const maps = Object.entries(MAPS).filter(([, m]) => compare || !m.compareOnly);
  $("map").replaceChildren(...maps.map(([key, m]) => new Option(m.name, key)));
  $("map").value = compare && !graph?.squares ? "city" : maps.some(([key]) => key === kept) ? kept : "six";
  if (!compare) $("listing").replaceChildren(...METHOD[page].map((text) => { const li = element("li"); li.append(element("span", text)); return li; }));
  if (!graph || $("map").value !== kept) chooseMap(); else restart();
}

$("pick").replaceChildren(...Object.entries(PAGES).map(([value, { name: text }]) => element("button", text, { type: "button", value })));
$("pick").addEventListener("click", ({ target }) => {
  if (!target.value) return;
  choosePage(target.value);
  history.replaceState(null, "", `#${target.value}`); // the address can be copied into a slide
});
addEventListener("hashchange", () => choosePage(location.hash.slice(1)));
$("tabs").addEventListener("click", ({ target }) => { if (target.dataset.tab) { writeTabs(target.dataset.tab); writeWorking(); } });
$("map").addEventListener("change", chooseMap);
$("shuffle").addEventListener("click", chooseMap);

writeTabs("table");
choosePage(location.hash.slice(1));
