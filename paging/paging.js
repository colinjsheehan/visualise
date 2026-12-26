// Virtual memory, paging and segmentation, 9618 section 16.1, as lists of frames. No graphics here.
//
// Paging and thrashing frames are
//   { n, request, frames, hit, removed, faults, history, keys, say }
//   n        how many requests have been dealt with, counting the present one       request  the page asked for, or null
//   frames   the page in each frame of main memory, or null                         hit      true, false, or null while still looking
//   removed  the page that has just gone back to secondary storage, or null         history  a row of the table for each request
// Segmentation frames are { part, at, found, address, keys, say }.

export const RULES = {
  pages: [
    ["ask", "The process asks for a page. The operating system looks for it in main memory (RAM)."],
    ["hit", "Hit: the page is in a frame already."],
    ["fault", "Page fault: it is not in main memory, so it is loaded from secondary storage."],
    ["out", "If every frame is full, the page that was loaded first is removed. First in, first out."],
  ],
  segments: [
    ["name", "A logical address has two parts: the segment number and the offset."],
    ["map", "The segment map table holds the base address and size of each segment."],
    ["add", "Physical address = base address + offset."],
    ["check", "The offset must be less than the size of the segment."],
    ["size", "Segments are logical units of different sizes. Pages are all the same size."],
  ],
  thrashing: [
    ["fit", "While every page in use fits in main memory, there are few page faults."],
    ["full", "When main memory is full, a page has to go out each time one comes in."],
    ["swap", "Disk thrashing: pages are swapped in and out all the time, with a very high rate of disk access."],
    ["slow", "More time is spent swapping than processing."],
  ],
};

export const LESSON = [1, 2, 3, 1, 2, 3, 1, 2, 3, 4, 5, 4, 5, 4, 5];
export const LIMIT = { requests: 20, page: 8, frames: [2, 3, 4], usual: 3 };

// Requests from what was typed: 1 2 3 or 1, 2, 3 or 123.
export function read(text) {
  const pages = (text.match(/[^\s,]/g) ?? []).map(Number);
  if (pages.some((p) => !(p >= 1 && p <= LIMIT.page))) throw new Error(`Use page numbers from 1 to ${LIMIT.page}.`);
  if (pages.length < 2 || pages.length > LIMIT.requests) throw new Error(`Type between 2 and ${LIMIT.requests} page numbers.`);
  return pages;
}

export function shuffle(random = Math.random) {
  // Mostly pages that were used not long ago, as in a real program.
  const pages = [1, 2, 3];
  while (pages.length < 15) pages.push(random() < 0.6 ? pages.at(-1 - Math.floor(random() * 3)) : 1 + Math.floor(random() * 6));
  return pages;
}

export function paging(requests, size) {
  const held = Array(size).fill(null), queue = [], history = [], frames = []; // queue: the frames in the order they were filled
  let faults = 0;
  const push = (n, request, keys, say, extra) => frames.push({ n, request, frames: held.slice(), hit: null, removed: null, faults, history: history.slice(), keys, say, ...extra });
  push(0, null, [], `Main memory has ${size} frames, all empty. Every page of the program is in secondary storage.`);
  requests.forEach((page, i) => {
    const place = held.indexOf(page);
    if (place >= 0) {
      history.push({ page, frames: held.slice(), fault: false, removed: null });
      return push(i + 1, page, ["ask", "hit"], `Page ${page} is asked for. It is in frame ${place + 1} already, so this is a hit.`, { hit: true });
    }
    push(i + 1, page, ["ask"], `Page ${page} is asked for. It is not in main memory. This is a page fault.`, { hit: false });
    const full = !held.includes(null), into = full ? queue.shift() : held.indexOf(null), removed = held[into];
    held[into] = page;
    queue.push(into);
    faults++;
    history.push({ page, frames: held.slice(), fault: true, removed });
    push(i + 1, page, full ? ["fault", "out"] : ["fault"], full ? `Every frame is full. Page ${removed} was loaded first, so it is removed. Page ${page} is loaded into frame ${into + 1}.` : `Page ${page} is loaded from secondary storage into frame ${into + 1}.`, { hit: false, removed });
  });
  push(requests.length, null, [], `${requests.length} requests, ${faults} page fault${faults === 1 ? "" : "s"}. Try a different number of frames.`);
  return frames;
}

// ---- Segmentation ----

export const SEGMENTS = [
  { name: "Main program", base: 100, size: 200 },
  { name: "Code", base: 400, size: 100 },
  { name: "Procedures", base: 600, size: 250 },
  { name: "Data", base: 900, size: 50 },
];
export const MEMORY = 1000;

export function readOffset(text) {
  if (!/^\d{1,3}$/.test(text)) throw new Error("The offset must be a whole number from 0 to 999.");
  return Number(text);
}

export function translate(number, offset) {
  const { name, base, size } = SEGMENTS[number], address = base + offset, inside = offset < size, frames = [];
  const push = (part, keys, say) => frames.push({ part, number, offset, inside, address: part === "end" && inside ? address : null, keys, say });
  push("start", ["size"], "A program is split into segments. Each one is loaded into main memory wherever there is room.");
  push("name", ["name"], `The logical address is (${number}, ${offset}): segment ${number}, offset ${offset}.`);
  push("map", ["map"], `Look up segment ${number} in the segment map table. It is ${name.toLowerCase() === "data" ? "the data" : `the ${name.toLowerCase()}`}, with base address ${base} and size ${size}.`);
  push("check", ["check"], inside ? `The offset, ${offset}, is less than the size, ${size}. So the address is inside the segment.` : `The offset, ${offset}, is not less than the size, ${size}. The address is outside the segment, so access is refused.`);
  if (inside) push("end", ["add"], `Physical address = ${base} + ${offset} = ${address}.`);
  return frames;
}

// ---- Disk thrashing: more and more processes share the same six frames ----

export const CROWD = { frames: 6, pages: 3, most: 3, turns: 3 }; // each process keeps using the same three pages

export function thrashing() {
  const requests = [], sets = [];
  for (let processes = 1; processes <= CROWD.most; processes++) {
    // Load what is new first, so that the count shows how it settles down, not how it starts.
    for (let turn = 0; turn < CROWD.turns; turn++) for (let p = 0; p < processes; p++) for (let page = 0; page < CROWD.pages; page++) requests.push({ processes, page: p * CROWD.pages + page + 1 });
  }
  for (let i = 0; i < CROWD.most; i++) sets.push({ requests: 0, faults: 0 });
  const steps = paging(requests.map((r) => r.page), CROWD.frames), frames = [];
  const seen = new Set(); // pages that have been loaded before
  let was = 0;
  for (const step of steps) {
    if (step.request !== null && step.hit === false && step.removed === null && step.history.length < step.n) continue; // one step for each request
    const { processes } = requests[Math.max(0, step.n - 1)];
    const { fault, removed } = step.history.at(-1) ?? {};
    if (step.request !== null) { sets[processes - 1].requests++; if (fault) sets[processes - 1].faults++; }
    const fits = processes * CROWD.pages <= CROWD.frames, name = `P${Math.floor((step.request - 1) / CROWD.pages) + 1}`;
    let say = `${name} asks for one of its pages. ${!fault ? "It is in main memory." : !removed ? "It is loaded into an empty frame." : seen.has(step.request) ? "It was swapped out, so it has to come back in and another page goes out." : "It has to be loaded, so another page goes out."}`;
    if (step.request !== null && processes !== was) say = `${processes === 1 ? "One process is" : `${["", "", "Two", "Three"][processes]} processes are`} running. ${fits ? `Together they use ${processes * CROWD.pages} pages, and there are ${CROWD.frames} frames.` : `They need ${processes * CROWD.pages} pages, but there are only ${CROWD.frames} frames.`}`;
    if (step.request !== null) { was = processes; seen.add(step.request); }
    const thrash = !fits && fault, first = step.request === null && step.n === 0, end = step.request === null && !first;
    if (first) say = `Main memory has ${CROWD.frames} frames. Each process keeps using the same ${CROWD.pages} pages.`;
    if (end) say = "Two processes fitted in main memory. With three, the disk never stops, and very little processing is done.";
    frames.push({ ...step, processes: first ? 0 : processes, removed: removed ?? null, sets: sets.map((s) => ({ ...s })), keys: end ? ["swap", "slow"] : first ? [] : fits ? ["fit"] : thrash ? ["full", "swap"] : [], say });
  }
  return frames;
}
export const rate = ({ requests, faults }) => (requests ? Math.round((faults / requests) * 100) : 0);
