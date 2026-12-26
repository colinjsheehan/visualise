// Joins the switching steps, the 3D view and the page.

import { DESTINATION, RULES, SOURCE, circuit, fail, lost, packet } from "./packets.js";
import { picture } from "./layout.js";
import { createLesson, fillTable } from "../shared/lesson.js";
import { COLOURS } from "../shared/pieces.js";

const $ = (id) => document.getElementById(id);

function headers(frame) {
  $("headers").hidden = !frame.packets[0].numbered;
  fillTable($("headers"), frame.packets.map((p) => [
    { text: p.n, colour: COLOURS[p.n - 1] }, p.hops, p.data,
    { waiting: "waiting at A", arrived: "arrived at B", lost: "discarded", gone: "missing", moving: `at ${p.at}` }[p.state],
  ]));
}

const part = (name, id, run, more) => ({ name, rules: RULES[id], run, picture, write: headers, ...more });
$("source").textContent = SOURCE;
$("destination").textContent = DESTINATION;
createLesson({
  circuit: part("Circuit switching", "circuit", circuit),
  packet: part("Packet switching", "packet", packet),
  lost: part("A packet is lost", "lost", lost),
  fail: part("A link fails", "fail", fail),
}).start();
