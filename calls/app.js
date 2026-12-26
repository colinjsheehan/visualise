// Joins the traces, the 3D stack and the page.

import { LIMIT, PROGRAMS } from "./calls.js";
import { createView } from "./view.js";
import { createPlayer } from "../shared/player.js";

const $ = (id) => document.getElementById(id);
const element = (tag, text = "", attributes = {}) => Object.assign(document.createElement(tag), { textContent: text, ...attributes });

let page = "factorial";
let frames = [];
let at = 0;
let tab = "pseudocode";

let view = null;
try {
  const draw = new URLSearchParams(location.search).get("draw"); // ?draw=0 (everything on) to ?draw=3 (plainest) fixes the quality
  view = createView($("stage"), /^[0-3]$/.test(draw) ? Number(draw) : null);
} catch (error) {
  console.warn(error);
  $("stage").classList.add("none");
  $("stage").textContent = "This device can't draw the 3D stack. The steps and the code still work.";
}

function writeCounts() {
  const { stack, calls } = frames[at];
  $("counts").replaceChildren(...[["Frames on the stack", stack.length], ["Calls made", calls]].map(([label, value]) => {
    const cell = element("div");
    cell.append(element("b", value), element("span", label));
    return cell;
  }));
}

function writeLit() {
  $("listing").querySelectorAll("li").forEach((li) => li.classList.toggle("lit", !!li.dataset.key && frames[at].keys.includes(li.dataset.key)));
}

function writeListing() {
  const { code, main } = PROGRAMS[page], indent = (text) => text.length - text.trimStart().length;
  document.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === tab));
  const lines = [...code.filter((r) => r[tab]).map((r) => [r.key, r[tab]]), ["main", main[tab](Number($("n").value))]];
  $("listing").replaceChildren(...lines.map(([key, text]) => {
    const li = element("li", text.trim(), { className: key === "main" ? "first" : "" });
    li.dataset.key = key;
    li.style.setProperty("--in", indent(text));
    return li;
  }));
  writeLit();
}

const player = createPlayer({
  length: () => frames.length - 1,
  show(step, ms) {
    at = step;
    $("say").textContent = frames[at].say;
    writeCounts();
    writeLit();
    view?.show(frames[at], ms);
  },
});

function restart() {
  const { run, screen, tree } = PROGRAMS[page];
  frames = run(Number($("n").value));
  at = 0;
  view?.load({ deepest: Math.max(...frames.map((f) => f.stack.length)), rows: screen ? frames.at(-1).output.length : 0, limit: page === "endless" ? LIMIT : 0, last: tree || frames[0].pegs ? frames.at(-1) : null });
  writeListing();
  player.restart();
}

function choosePage(id) {
  page = PROGRAMS[id] ? id : "factorial";
  document.querySelectorAll("#pick button").forEach((b) => { if (b.value === page) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  const { choices, first } = PROGRAMS[page];
  $("n").replaceChildren(...choices.map((n) => new Option(n, n)));
  $("n").value = first;
  restart();
}

$("pick").replaceChildren(...Object.entries(PROGRAMS).map(([value, { name }]) => element("button", name, { type: "button", value })));
$("pick").addEventListener("click", ({ target }) => {
  if (!target.value) return;
  choosePage(target.value);
  history.replaceState(null, "", `#${target.value}`); // the address can be copied into a slide
});
addEventListener("hashchange", () => choosePage(location.hash.slice(1)));
$("tabs").addEventListener("click", ({ target }) => { if (target.dataset.tab) { tab = target.dataset.tab; writeListing(); } });
$("n").addEventListener("change", restart);

choosePage(location.hash.slice(1));
