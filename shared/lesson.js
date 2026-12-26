// Runs a page that has several parts, each a list of frames: the buttons at the top,
// the sentence, the numbers, the rules to light up, the player and the 3D view.
//
// parts: { id: { name, rules?, run(), picture(frame, frames), counts?(frame), write?(frame, frames), end? } }
//   run() returns the frames. Each has "say", what has just happened, and "keys", the rules it used.
//   picture() returns what things.js should draw. counts() returns [label, value] pairs.
//   write() can fill in anything else on the page. end: true starts at the last frame.
// Anything on the page with data-for="id id" is shown only with those parts.

import { createPlayer } from "./player.js";
import { createView } from "./things.js";

const $ = (id) => document.getElementById(id);
export const element = (tag, text = "", attributes = {}) => Object.assign(document.createElement(tag), { textContent: text, ...attributes });

// Fill the body of a table. A row is a list of cells. Each cell is text, or { text, className, colour }.
export function fillTable(table, rows) {
  table.tBodies[0].replaceChildren(...rows.map((cells) => {
    const row = element("tr", "", { className: cells.className ?? "" });
    row.append(...cells.map((cell, i) => {
      const { text = cell, className = "", colour } = cell ?? {}, made = element(i ? "td" : "th", text ?? "", { className });
      if (colour) made.style.setProperty("--own", colour);
      return made;
    }));
    return row;
  }));
}

export function createLesson(parts, { pick } = {}) {
  const first = Object.keys(parts)[0];
  let id = first, frames = [], at = 0, view = null;
  try {
    const draw = new URLSearchParams(location.search).get("draw"); // ?draw=0 (everything on) to ?draw=3 (plainest) fixes the quality
    view = createView($("stage"), /^[0-3]$/.test(draw) ? Number(draw) : null, pick);
  } catch (error) {
    console.warn(error);
    $("stage").classList.add("none");
    $("stage").textContent = "This device can't draw the 3D view. The steps and the words still work.";
  }

  const player = createPlayer({
    length: () => frames.length - 1,
    show(step) {
      at = step;
      const frame = frames[at], part = parts[id];
      $("say").textContent = frame.say;
      $("counts").replaceChildren(...(part.counts?.(frame, frames) ?? []).map(([label, value]) => {
        const cell = element("div");
        cell.append(element("b", value), element("span", label));
        return cell;
      }));
      for (const li of $("rules").children) li.classList.toggle("lit", frame.keys.includes(li.dataset.key));
      part.write?.(frame, frames);
      view?.show(part.picture(frame, frames));
    },
  });

  // Work out the frames again. from: "start", "end" or "run" (run on from the start).
  function reload(from = parts[id].end ? "end" : "start", keep = false) {
    frames = parts[id].run();
    if (!keep) view?.clear();
    if (from === "start") player.restart(); else player.runFrom(from === "end" ? frames.length - 1 : 0);
  }
  function choose(wanted) {
    id = Object.hasOwn(parts, wanted) ? wanted : first;
    document.querySelectorAll("#pick button").forEach((b) => { if (b.value === id) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    document.querySelectorAll("[data-for]").forEach((e) => (e.hidden = !e.dataset.for.split(" ").includes(id)));
    $("rules").replaceChildren(...(parts[id].rules ?? []).map(([key, text]) => {
      const li = element("li", text);
      li.dataset.key = key;
      return li;
    }));
    parts[id].enter?.();
    reload();
  }

  $("pick").replaceChildren(...Object.entries(parts).map(([value, { name }]) => element("button", name, { type: "button", value })));
  $("pick").addEventListener("click", ({ target }) => {
    if (!target.value) return;
    choose(target.value);
    history.replaceState(null, "", `#${target.value}`); // the address can be copied into a slide
  });
  addEventListener("hashchange", () => choose(location.hash.slice(1)));
  document.querySelectorAll("form").forEach((form) => form.addEventListener("submit", (event) => event.preventDefault()));
  return { start: () => choose(location.hash.slice(1)), reload, part: () => id, frame: () => frames[at] };
}
