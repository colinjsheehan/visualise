// Joins the operations, the 3D view and the page.

import { STRUCTURES, filled, runAll } from "./structures.js";
import { LAYOUTS } from "./layout.js";
import { createView } from "../shared/things.js";
import { createPlayer } from "../shared/player.js";

const $ = (id) => document.getElementById(id);
const element = (tag, text = "", attributes = {}) => Object.assign(document.createElement(tag), { textContent: text, ...attributes });

let page = "stack";
let start = null; // the state before the first operation
let operations = []; // [name, value], in order
let frames = [];
let at = 0;
let tab = "pseudocode";
let listed = "";

let view = null;
try {
  const draw = new URLSearchParams(location.search).get("draw"); // ?draw=0 (everything on) to ?draw=3 (plainest) fixes the quality
  view = createView($("stage"), /^[0-3]$/.test(draw) ? Number(draw) : null);
} catch (error) {
  console.warn(error);
  $("stage").classList.add("none");
  $("stage").textContent = "This device can't draw the 3D view. The steps and the code still work.";
}

function writePointers({ state, now }) {
  $("counts").replaceChildren(...STRUCTURES[page].pointers(state, now).map(([label, value]) => {
    const cell = element("div");
    cell.append(element("b", value ?? "–"), element("span", label));
    return cell;
  }));
}

// The call, then the code of the operation that is running. Before the first one, the set-up.
function writeListing() {
  const { op, keys } = frames[at], [id, value] = operations[op] ?? [], { setup, operations: all } = STRUCTURES[page];
  const wanted = [page, tab, id, value].join();
  if (wanted !== listed) {
    listed = wanted;
    document.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tab === tab));
    const lines = (id ? all[id].code : setup).filter((r) => r[tab]).map((r) => [r.key, r[tab]]);
    if (id) lines.unshift(["main", all[id].call[tab](value)]);
    $("listing").replaceChildren(...lines.map(([key, text]) => {
      const li = element("li", text.trim(), { className: key === "main" ? "first" : "" });
      li.dataset.key = key;
      li.style.setProperty("--in", text.length - text.trimStart().length);
      return li;
    }));
    $("listing").scrollTop = 0;
  }
  const lit = [...$("listing").children].filter((li) => li.classList.toggle("lit", !!li.dataset.key && keys.includes(li.dataset.key)));
  // Keep the lit lines in sight when the code is longer than its box, without moving the page.
  if (lit.length) {
    const box = $("listing"), top = lit[0].offsetTop - box.offsetTop, bottom = lit.at(-1).offsetTop + lit.at(-1).offsetHeight - box.offsetTop;
    if (top < box.scrollTop || bottom > box.scrollTop + box.clientHeight) box.scrollTop = Math.max(0, Math.min(top - 24, bottom - box.clientHeight + 24));
  }
}

const player = createPlayer({
  length: () => frames.length - 1,
  show(step) {
    at = step;
    const frame = frames[at];
    $("say").textContent = frame.say || (operations.length ? "Press Step or Run for an example, or choose an operation." : "Choose an operation.");
    $("output").textContent = frame.output.length ? `Output: ${frame.output.join(", ")}` : "";
    writePointers(frame);
    writeListing();
    view?.show(LAYOUTS[page](frame));
  },
});

// Letters go in order. Numbers come from a list, so that the tree has an interesting shape.
function suggest(state) {
  const { values, suggestions } = STRUCTURES[page], held = (state.cells ?? state.nodes).map((x) => String(x?.text ?? x?.data ?? ""));
  if (values === "numbers") return suggestions.find((n) => !held.includes(String(n))) ?? 50;
  const latest = operations.map(([, value]) => value).filter((v) => /^[A-Z]$/.test(v ?? "")).at(-1);
  return latest ? String.fromCharCode(65 + ((latest.charCodeAt(0) - 64) % 26)) : "A";
}

function begin(state, script) {
  start = state;
  operations = script;
  frames = runAll(STRUCTURES[page], operations, start);
  view?.clear();
  listed = "";
  $("problem").textContent = "";
  $("value").value = suggest(start);
  player.restart();
}

// Finish the operation on show, drop any that were to follow, and carry out this one instead.
function carryOut(id) {
  const { takes } = STRUCTURES[page].operations[id], numbers = STRUCTURES[page].values === "numbers";
  const typed = $("value").value.trim(), good = numbers ? /^\d{1,2}$/.test(typed) : /^[^"\\]{1,3}$/.test(typed);
  $("problem").textContent = takes && !good ? (numbers ? "Type a whole number from 0 to 99." : "Type one to three characters.") : "";
  if (takes && !good) return $("value").focus();
  operations = [...operations.slice(0, frames[at].op + 1), takes ? [id, numbers ? Number(typed) : typed] : [id]];
  frames = runAll(STRUCTURES[page], operations, start);
  const first = frames.findIndex((f) => f.op === operations.length - 1);
  if (takes) $("value").value = suggest(frames.at(-1).state);
  player.runFrom(first);
}

function choosePage(id) {
  page = STRUCTURES[id] ? id : "stack";
  const structure = STRUCTURES[page], all = Object.entries(structure.operations), button = ([value, { name }]) => element("button", name, { type: "button", value });
  document.querySelectorAll("#pick button").forEach((b) => { if (b.value === page) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  $("with").replaceChildren(...all.filter(([, o]) => o.takes).map(button));
  $("without").replaceChildren(...all.filter(([, o]) => !o.takes).map(button), element("button", "Start empty", { type: "button", value: "empty" }));
  $("value").inputMode = structure.values === "numbers" ? "numeric" : "text";
  $("value").setAttribute("aria-label", structure.values === "numbers" ? "Number" : "Item");
  begin(filled(structure), structure.script);
}

$("pick").replaceChildren(...Object.entries(STRUCTURES).map(([value, { name }]) => element("button", name, { type: "button", value })));
$("pick").addEventListener("click", ({ target }) => {
  if (!target.value) return;
  choosePage(target.value);
  history.replaceState(null, "", `#${target.value}`); // the address can be copied into a slide
});
addEventListener("hashchange", () => choosePage(location.hash.slice(1)));
$("tabs").addEventListener("click", ({ target }) => { if (target.dataset.tab) { tab = target.dataset.tab; writeListing(); } });
$("operations").addEventListener("click", ({ target }) => {
  if (target.value === "empty") begin(STRUCTURES[page].empty, []);
  else if (target.localName === "button") carryOut(target.value);
});
$("value").addEventListener("keydown", (event) => { if (event.key === "Enter") $("with").firstChild.click(); });

choosePage(location.hash.slice(1));
