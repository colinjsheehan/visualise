// Joins the syllabus, its links and its questions to the page. Every view has its own address: #19 or #binary-search.

import { sections, topics, leadsTo, comesAfter } from "./syllabus.js";
import { now, read, watch, practise, answerOnline, from } from "./links.js";
import { COVERS, PAPERS, asked, total, online, marksFor, ready, on } from "./exam.js";
import { paperLink } from "./papers.js";
import { layout, byPaper, height, most } from "./layout.js";
import { find } from "./search.js";
import { COLOUR, BEFORE, AFTER } from "./colours.js";
import { createFlat } from "./flat.js";
import { many } from "../shared/pieces.js";

const $ = (id) => document.getElementById(id), FIRST = 18;
const papers = (s) => `Paper${s.papers.length > 1 ? "s" : ""} ${s.papers.join(" and ")}`;
const colour = (id, n) => (now.topics.includes(id) ? COLOUR.now : COLOUR[Math.max(...sections[n - 1].papers)]);
let paper = null; // only this paper, or null for all of them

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
const times = (id) => { const n = asked(id, paper).length; return n ? many(n, "question") : ""; };

const heading = (text) => make("h3", {}, text);
const group = (title, ...children) => [heading(title), ...children];

// A heading with a square in the colour it has on the map.
function marked(text, own) {
  const made = make("h3", { className: "marked" }, text);
  made.style.setProperty("--own", own);
  return made;
}

function wholeMap() {
  const taught = now.topics.filter((id) => on(sections[topics.get(id).section - 1], paper));
  return [
    make("p", { id: "need" }, "Tap a section to fly in, then tap a topic."),
    make("ul", { id: "key" },
      make("li", { className: "tall" }, `Taller: asked more often, ${COVERS.from} to ${COVERS.to}`),
      make("li", { className: "now" }, "Yellow: in lessons now"),
      make("li", { className: "bright" }, "Bright edge: something to read, watch or practise")),
    ...(taught.length ? [marked(`In lessons, ${now.name}`, COLOUR.now), make("div", { className: "topics" }, ...taught.map((id) => topicLink(id, times(id))))] : []),
    ...byPaper(sections.filter((s) => on(s, paper))).flatMap((p) => [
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

// Links to our pages, each with the topic in it so that the page can offer a way back.
const outside = (id) => ([name, href]) => make("a", { href: from(id, href), className: "go" }, name);

function list(className, all, draw) { // the first few, and a button for the rest
  const items = make("ul", { className }, ...all.slice(0, FIRST).map(draw));
  if (all.length <= FIRST) return [items];
  const more = make("button", { type: "button" }, `Show ${all.length - FIRST} more`);
  more.addEventListener("click", () => { items.append(...all.slice(FIRST).map(draw)); more.remove(); });
  return [items, more];
}
function counted(all) { // "8 questions, 41 marks"
  const { marks, known } = total(all);
  return many(all.length, "question") + (!known ? "" : known < all.length ? `, at least ${marks} marks` : `, ${many(marks, "mark")}`);
}
function exam(id) {
  const all = asked(id, paper), here = online(all);
  if (!all.length) return [];
  const marks = (q) => make("small", {}, marksFor(q) ? String(marksFor(q)) : "");
  return [
    heading("Exam questions"),
    ...(here.length ? [make("h4", {}, "Answer and check online"), ...here.map((q) => outside(id)([`${q}${marksFor(q) ? `, ${many(marksFor(q), "mark")}` : ""}`, answerOnline(q)]))] : []),
    ...PAPERS.flatMap((n) => {
      const some = all.filter((q) => asked(id, n).includes(q)), rest = some.filter((q) => !here.includes(q));
      const linked = rest.filter(paperLink), others = rest.length - linked.length;
      return rest.length ? [make("h4", {}, `Paper ${n}: ${counted(some)}`),
        ...(linked.length ? list("questions", linked, (q) => make("li", {}, make("a", { href: paperLink(q), target: "_blank", rel: "noopener" }, q), marks(q))) : []),
        ...(others ? [make("p", { className: "note" }, linked.length ? `${others} more in papers we haven't linked yet.` : "We haven't linked these papers yet.")] : [])] : [];
    }),
    ...(all.some((q) => !here.includes(q) && paperLink(q)) ? [make("p", { className: "note" }, "Each link opens the whole paper. Sign in with your school Google account.")] : []),
    make("details", {}, make("summary", {}, "How these are counted"),
      make("p", {}, "J_25 (43) Q2(e) means June 2025, Paper 43, question 2, part (e). N is November. The number beside it is the marks for the parts listed, and a part can test other topics too."),
      make("p", {}, `We searched ${COVERS.papers} question papers from the ${COVERS.sessions} sessions, ${COVERS.from} to ${COVERS.to}. A question used in two papers of one session counts once. We can't add up the marks on a few papers, so those have no number.`),
      make("p", {}, "This is what has been asked. It doesn't tell you what will be.")),
  ];
}

function topic({ id, name, need, part }) {
  const before = comesAfter(id), after = leadsTo[id] ?? [];
  const links = (ids) => make("div", { className: "topics" }, ...ids.map((other) => topicLink(other, `Section ${topics.get(other).section}`)));
  const some = (title, all) => (all ? group(title, ...all.map(outside(id))) : []);
  return [
    make("h2", {}, name),
    make("p", { id: "where" }, part),
    make("p", { id: "need" }, need),
    ...some("Read about it", read[id]),
    ...some("See it move", watch[id]),
    ...some("Practise in Python", practise[id]),
    ...exam(id),
    ...(before.length ? [marked("Learn first", BEFORE), links(before)] : []),
    ...(after.length ? [marked("Leads to", AFTER), links(after)] : []),
  ];
}

// ---- Which view is showing ----
let here = {}, map = null, presenting = false;
const maps = {};
function address() {
  const at = decodeURIComponent(location.hash.slice(1));
  if (topics.has(at)) return { section: topics.get(at).section, topic: at };
  const n = Number(at);
  return sections[n - 1] ? { section: n } : {};
}
function show(seconds) {
  here = address();
  const s = sections[here.section - 1];
  if (s && !on(s, paper)) paper = null; // a link to a section on another paper shows all of them again
  for (const b of $("papers").children) b.setAttribute("aria-pressed", String((Number(b.value) || null) === paper));
  $("trail").replaceChildren(
    make("a", { href: "#", hidden: !s }, "Whole map"),
    make("a", { href: `#${here.section}`, hidden: !here.topic }, s ? `Section ${s.n}` : ""),
  );
  $("trail").hidden = !s;
  $("view").replaceChildren(...(here.topic ? topic(topics.get(here.topic)) : s ? section(s) : wholeMap()));
  document.querySelector("aside").scrollTop = 0;
  const title = here.topic ? topics.get(here.topic).name : s ? `${s.n} ${s.name}` : "";
  document.title = title ? `${title} | Syllabus map` : "Syllabus map";
  const count = (id) => asked(id, paper).length, top = most(sections, count);
  map?.show({
    ...here, before: here.topic ? comesAfter(here.topic) : [], after: leadsTo[here.topic] ?? [],
    heights: (id) => height(count(id), top), on: (n) => on(sections[n - 1], paper), large: presenting,
  }, seconds);
}

// Tapping a topic from far away flies to its section first, because its name can't be read from there.
// A topic joined to this one by an arrow has a sign, so it can be opened from any distance.
const tapped = (target, n, joined) => { location.hash = joined || n === here.section ? target : n; };

$("papers").append(...[null, ...PAPERS].map((n) => {
  const button = make("button", { type: "button", value: n ?? "" }, n ? String(n) : "All");
  if (n) button.ariaLabel = `Paper ${n}`;
  button.addEventListener("click", () => {
    paper = n;
    if (here.section && !on(sections[here.section - 1], n)) location.hash = ""; else show();
  });
  return button;
}));

$("search").addEventListener("input", () => {
  const text = $("search").value.trim(), found = text ? find(text, sections, topics) : [];
  $("view").hidden = Boolean(text);
  $("trail").hidden = Boolean(text) || !here.section;
  $("papers").parentElement.hidden = Boolean(text);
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

// ---- Two ways to draw the map. The flat one works on any device, and is there when 3D isn't ----
const plan = layout(sections, (id) => asked(id).length), parts = { plan, papers: byPaper(sections), topics, colour, ready, tapped };
const KEEP = "syllabus-map";
async function draw(kind) {
  if (!maps[kind]) {
    if (kind === "flat") maps.flat = createFlat($("flat"), parts);
    else {
      const level = new URLSearchParams(location.search).get("draw"), { createMap } = await import("./scene.js");
      maps.solid = createMap($("stage"), { ...parts, level: level === null ? null : Number(level) });
    }
  }
  map = maps[kind];
  $("stage").hidden = kind !== "solid";
  $("flat").hidden = kind !== "flat";
  $("kind").textContent = kind === "solid" ? "Flat map" : "3D map";
  show(0);
}
$("kind").addEventListener("click", () => {
  const kind = map === maps.flat ? "solid" : "flat";
  try { localStorage.setItem(KEEP, kind); } catch { /* not allowed to remember it */ }
  draw(kind);
});

// ---- Presenting: bigger writing, and only what the class needs ----
function present(start) {
  presenting = start;
  document.body.classList.toggle("presenting", start);
  $("present").textContent = start ? "Stop presenting" : "Present";
  if (start) document.documentElement.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen();
  show();
}
$("present").addEventListener("click", () => present(!presenting));
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && presenting) present(false); });

// The arrow keys, or a clicker, walk through the whole course in order. Escape goes up a level.
const TOUR = ["", ...sections.flatMap((s) => [String(s.n), ...s.parts.flatMap((p) => p.topics)])];
addEventListener("keydown", (e) => {
  if (e.target.matches("input") || e.altKey || e.ctrlKey || e.metaKey) return;
  const step = { ArrowRight: 1, ArrowLeft: -1, ...(presenting && { PageDown: 1, PageUp: -1 }) }[e.key], at = here.topic ?? String(here.section ?? "");
  if (step) {
    e.preventDefault();
    const open = TOUR.filter((v) => !v || on(sections[(topics.get(v)?.section ?? Number(v)) - 1], paper));
    location.hash = open[Math.min(open.length - 1, Math.max(0, open.indexOf(at) + step))];
  } else if (e.key === "Escape" && at) location.hash = here.topic ? here.section : "";
});

show(0);
let kept = null;
try { kept = localStorage.getItem(KEEP); } catch { /* nothing kept */ }
draw(kept === "flat" ? "flat" : "solid").catch(() => {
  $("stage").replaceChildren();
  $("kind").hidden = true; // this device can't show 3D
  draw("flat");
});
