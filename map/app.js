// Joins the syllabus, its links and its questions to the page. Every view has its own address: #19 or #binary-search.

import { sections, topics, leadsTo, comesAfter } from "./syllabus.js";
import { now, watch, practise, answerOnline } from "./links.js";
import { questions } from "./questions.js";
import { layout, byPaper } from "./layout.js";
import { find } from "./search.js";
import { createMap, COLOUR } from "./scene.js";
import { many } from "../shared/pieces.js";

const $ = (id) => document.getElementById(id), FIRST = 18;
const asked = (id) => questions[id]?.length ?? 0;
const papers = (s) => `Paper${s.papers.length > 1 ? "s" : ""} ${s.papers.join(" and ")}`;
const colour = (id, n) => (now.topics.includes(id) ? COLOUR.now : COLOUR[Math.max(...sections[n - 1].papers)]);

// make("a", { href }, child, child...): children are text or elements.
function make(tag, attributes = {}, ...children) {
  const made = Object.assign(document.createElement(tag), attributes);
  made.append(...children);
  return made;
}
const topicLink = (id, note = "") => {
  const link = make("a", { href: `#${id}`, className: "topic" }, make("span", {}, topics.get(id).name), make("small", {}, note));
  link.style.setProperty("--own", colour(id, topics.get(id).section));
  return link;
};
const sectionLink = ({ n, name }) => make("a", { href: `#${n}`, className: "section" }, make("b", {}, String(n)), make("span", {}, name));
const times = (id) => (asked(id) ? many(asked(id), "question") : "");

const heading = (text) => make("h3", {}, text);
const group = (title, ...children) => [heading(title), ...children];

// A heading with a square in the colour it has on the map.
function marked(text, own) {
  const made = make("h3", { className: "marked" }, text);
  made.style.setProperty("--own", own);
  return made;
}

function wholeMap() {
  return [
    make("p", { id: "need" }, "Tap a section to fly in, then tap a topic. The taller the topic, the more often it has been asked since June 2021."),
    marked(`In lessons, ${now.name}`, COLOUR.now),
    make("div", { className: "topics" }, ...now.topics.map((id) => topicLink(id, times(id)))),
    ...byPaper(sections).flatMap((p) => [
      marked(p.name, COLOUR[Math.max(...p.sections[0].papers)]),
      make("div", { className: "sections" }, ...p.sections.map(sectionLink)),
    ]),
  ];
}

function section(s) {
  return [
    make("h2", {}, `${s.n} ${s.name}`),
    make("p", { id: "need" }, `${papers(s)}. Tap a topic for its resources and exam questions.`),
    ...s.parts.flatMap((p) => group(p.name, make("div", { className: "topics" }, ...p.topics.map((id) => topicLink(id, times(id)))))),
  ];
}

const outside = (name, href) => make("a", { href, className: "go" }, name);
function reference(text) {
  const online = answerOnline(text);
  return make("li", {}, online ? make("a", { href: online, title: "Answer it online" }, text) : text);
}

function exam(id) {
  const all = questions[id] ?? [];
  if (!all.length) return [];
  const list = make("div");
  for (const paper of [1, 2, 3, 4]) {
    const some = all.filter((q) => q.includes(`(${paper}`));
    if (!some.length) continue;
    const items = make("ul", { className: "questions" }, ...some.slice(0, FIRST).map(reference));
    list.append(make("h4", {}, `Paper ${paper}`), items);
    if (some.length > FIRST) {
      const more = make("button", { type: "button" }, `Show ${some.length - FIRST} more`);
      more.addEventListener("click", () => { items.append(...some.slice(FIRST).map(reference)); more.remove(); });
      list.append(more);
    }
  }
  const note = all.some(answerOnline) ? " Answer the underlined ones online." : "";
  return group(`Exam questions (${all.length})`, make("p", { className: "note" }, `J_25 (43) Q2 means June 2025, Paper 43, question 2. N is November.${note}`), list);
}

function topic({ id, name, need }) {
  const before = comesAfter(id), after = leadsTo[id] ?? [];
  const links = (ids) => make("div", { className: "topics" }, ...ids.map((other) => topicLink(other, `Section ${topics.get(other).section}`)));
  return [
    make("h2", {}, name),
    make("p", { id: "need" }, need),
    ...(watch[id] ? group("See it move", ...watch[id].map(([text, href]) => outside(text, href))) : []),
    ...(practise[id] ? group("Practise in Python", ...practise[id].map(([text, href]) => outside(text, href))) : []),
    ...exam(id),
    ...(before.length ? group("Learn first", links(before)) : []),
    ...(after.length ? group("Leads to", links(after)) : []),
  ];
}

// ---- Which view is showing ----
let here = {}, map = null;
function read() {
  const at = decodeURIComponent(location.hash.slice(1));
  if (topics.has(at)) return { section: topics.get(at).section, topic: at };
  const n = Number(at);
  return sections[n - 1] ? { section: n } : {};
}
function show(seconds) {
  here = read();
  const s = sections[here.section - 1];
  $("trail").replaceChildren(
    make("a", { href: "#", hidden: !s }, "Whole map"),
    make("a", { href: `#${here.section}`, hidden: !here.topic }, s ? `Section ${s.n}` : ""),
  );
  $("trail").hidden = !s;
  $("view").replaceChildren(...(here.topic ? topic(topics.get(here.topic)) : s ? section(s) : wholeMap()));
  document.querySelector("aside").scrollTop = 0;
  const title = here.topic ? topics.get(here.topic).name : s ? `${s.n} ${s.name}` : "";
  document.title = title ? `${title} | Syllabus map` : "Syllabus map";
  map?.show({ ...here, before: here.topic ? comesAfter(here.topic) : [], after: leadsTo[here.topic] ?? [] }, seconds);
}

// Tapping a topic from far away flies to its section first, because its name can't be read from there.
const tapped = (target, n) => { location.hash = n === here.section ? target : n; };

$("search").addEventListener("input", () => {
  const text = $("search").value.trim(), found = text ? find(text, sections, topics) : [];
  $("view").hidden = Boolean(text);
  $("trail").hidden = Boolean(text) || !here.section;
  $("found").hidden = !text;
  $("found").replaceChildren(...(found.length ? found.map((f) => (f.need ? topicLink(f.id, `Section ${f.section}`) : sectionLink(f))) : [make("p", {}, "Nothing matches. Try one word, such as stack.")]));
});
function clear() {
  $("search").value = "";
  $("search").dispatchEvent(new Event("input"));
}
$("search").form.addEventListener("submit", (e) => { e.preventDefault(); $("found").querySelector("a")?.click(); });
$("found").addEventListener("click", (e) => { if (e.target.closest("a")) clear(); });
addEventListener("hashchange", () => { clear(); show(); });

try {
  const level = new URLSearchParams(location.search).get("draw");
  map = createMap($("stage"), { plan: layout(sections, asked), papers: byPaper(sections), topics, colour, tapped, level: level === null ? null : Number(level) });
} catch {
  $("stage").className = "none";
  $("stage").textContent = "This device can't show the 3D map. The list has everything that is on it.";
}
show(0);
