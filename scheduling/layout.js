// Says what should be on the stage for a frame, and where. No graphics here:
// shared/things.js moves each thing to its place. A process is a tower with one
// block for each unit of CPU time it still needs. When it runs, its top block
// drops into the timeline.

import { ROUTINES, name, results } from "./scheduling.js";

const WHITE = "#ffffff", YELLOW = "#F3C969", PALE = "#82C9BE", IDLE = "#2F3D78", QUIET = "#7F8FC4";
export const COLOURS = ["#8A5BE6", "#3D7DF0", "#12A67C", "#D9558F"];
const CELL = 1.2, CUBE = 1.02, PITCH = 1.07, PLACE = 1.6; // PLACE is the space for one process on a platform

const label = (id, x, y, text, extra) => ({ id, kind: "label", x, y, z: 0.7, text, ...extra });
const across = (t, length) => (t + 0.5 - length / 2) * CELL;

// The block for the unit of time that process p used on its nth turn. It keeps its id as it moves.
const block = (p, unit, place, extra) => ({ id: `block${p}-${unit}`, kind: "box", z: 0, w: CUBE, h: CUBE, d: CUBE, style: "big", text: [name(p)], colour: COLOURS[p], ink: WHITE, ...place, ...extra });

function timeline(processes, cells, length, y, prefix = "") {
  const used = processes.map(() => 0), things = [];
  for (let t = 0; t < length; t++) {
    things.push({ id: `${prefix}cell${t}`, kind: "box", x: across(t, length), y, z: 0, w: CELL - 0.06, h: CELL - 0.06, d: CELL - 0.06, style: "none", text: [], colour: "#53669F", opacity: 0.26 });
    const p = cells[t];
    if (p === undefined || p === null) continue;
    used[p] += 1;
    const last = used[p] === processes[p].burst, made = block(p, processes[p].burst - used[p], { x: across(t, length), y }, { glow: last ? 0.4 : 0.08 });
    things.push({ ...made, id: prefix + made.id, ...(prefix && { from: { x: made.x, y: y + 1.8, z: 3 } }) });
  }
  return things;
}
const clock = (length, y) => Array.from({ length: length + 1 }, (_, t) => label(`tick${t}`, (t - length / 2) * CELL, y, t, { size: 72 }));

const tower = (p, left, x, floor, extra) => Array.from({ length: left }, (_, unit) => block(p, unit, { x, y: floor + 0.15 + (unit + 0.5) * PITCH }, extra));
const platform = (id, x, places, floor, text, colour = IDLE) => [
  { id, kind: "box", x, y: floor, z: 0, w: places * PLACE + 0.2, h: 0.3, d: 1.7, text: [], colour, glow: colour === IDLE ? 0.06 : 0.45 },
  label(`${id}name`, x, floor - 0.65, text, { w: 5, size: 84, ink: WHITE }),
];

function towers({ running, ready, blocked, left }, cpu, front, floor, wait) {
  return [
    ...(running === null ? [] : tower(running, left[running], cpu, floor, { glow: 0.3 })),
    ...ready.flatMap((p, i) => tower(p, left[p], front - i * PLACE, floor, { from: { x: front - 11, y: floor + 5, z: 3 } })),
    ...blocked.flatMap((p, i) => tower(p, left[p], wait + i * PLACE, floor, { opacity: 0.6 })),
  ];
}

const frameFor = (processes, half, top) => [-half, -1.45, half, top + 0.4 + PITCH * Math.max(...processes.map((p) => p.burst))];

export function single(processes, frame, length) {
  const floor = 2.7, cpu = 4.2, front = cpu - 3.2, n = processes.length;
  return {
    box: frameFor(processes, Math.max((length * CELL) / 2, 6.4) + 0.5, floor), elevation: 0.16,
    things: [
      ...platform("ready", front - ((n - 1) * PLACE) / 2, n, floor, "Ready queue"),
      ...platform("cpu", cpu, 1, floor, "CPU", frame.running === null ? IDLE : YELLOW),
      ...towers(frame, cpu, front, floor),
      ...timeline(processes, frame.cells, length, 0),
      ...clock(length, -1),
    ],
  };
}

export function states(processes, frame, length) {
  const floor = 5.4, near = 5.4, n = processes.length, middle = near + ((n - 1) * PLACE) / 2;
  const edge = near - PLACE / 2 - 0.3, gap = (edge + 1.2) / 2; // the space between two platforms, and its middle
  const move = (key, from, to, bend, x, y, text) => {
    const lit = frame.keys.includes(key);
    return [
      { id: `move${key}`, kind: "link", from, to, bend, colour: lit ? YELLOW : QUIET, bright: lit ? 1 : 0.55 },
      label(`move${key}name`, x, y, text, { w: 3.5, size: 62, ink: lit ? YELLOW : "#A9B8E6" }),
    ];
  };
  return {
    box: frameFor(processes, middle + ((n * PLACE) / 2) + 0.5, floor), elevation: 0.12,
    things: [
      ...platform("ready", -middle, n, floor, "Ready"),
      ...platform("cpu", 0, 1, floor, "Running", frame.running === null ? IDLE : YELLOW),
      ...platform("blocked", middle, n, floor, "Blocked"),
      ...move("pick", [-edge, floor + 2.9], [-1.2, floor + 2.9], 0, -gap, floor + 3.4, "gets the CPU"),
      ...move("stop", [-1.2, floor + 1.1], [-edge, floor + 1.1], 0, -gap, floor + 1.6, "time slice over"),
      ...move("block", [1.2, floor + 2], [edge, floor + 2], 0, gap, floor + 2.5, "asks for I/O"),
      ...move("wake", [middle, floor - 1.2], [-middle, floor - 1.2], -1.7, 0, floor - 2.3, "I/O complete"),
      ...towers(frame, 0, -near, floor, near),
      ...timeline(processes, frame.cells, length, 0),
      ...clock(length, -1),
    ],
  };
}

// Four timelines, one above another, filled at the same rate.
export function compare(processes, frames, length) {
  const DOWN = 3.1, half = (length * CELL) / 2;
  return {
    box: [-half - 0.6, -1.45, half + 0.6, 3 * DOWN + 1.9], elevation: 0.1,
    things: [
      ...Object.entries(ROUTINES).flatMap(([id, routine], i) => {
        const y = (3 - i) * DOWN, { cells, done } = frames[i];
        const things = [label(`${id}name`, -half + 4.5, y + 1.2, routine.name, { w: 9, size: 88, align: "left", ink: WHITE })];
        if (!done.includes(null)) things.push(label(`${id}mean`, half - 2.5, y + 1.2, `average ${results(processes, done).turnaround.toFixed(2)}`, { w: 5, size: 88, align: "right", ink: PALE }));
        return [...things, ...timeline(processes, cells, length, y, id)];
      }),
      ...clock(length, -1),
    ],
  };
}
