// The four scheduling routines of 9618 section 16.1, as lists of frames. No graphics here.
//
// A process is { arrival, burst }, and may have io: { after, takes }: once it has run for
// "after" units it is blocked for "takes" units.
//
// A frame is one step: { time, running, ready, blocked, cells, done, slice, keys, say }.
//   ready    the ready queue, front first          cells  who had the CPU in each unit of time (null if idle)
//   done     completion time of each process       keys   the rules to light up
//   slice    units used of the present time slice

export const name = (p) => `P${p + 1}`;

const QUEUE = ["queue", "Processes are queued in the order they arrive."];
const TO_THE_END = "It runs until it finishes. This is non-pre-emptive.";
const STARVES = ["bad", "Drawback: a long process can starve if short ones keep arriving."];

// order: which of two waiting processes goes first. Without it, the queue is in order of joining.
// preempts: a process that arrives can take the CPU. sliced: each turn on the CPU is one time slice.
const shortest = (left, processes) => (a, b) => left[a] - left[b] || processes[a].arrival - processes[b].arrival || a - b;

export const ROUTINES = {
  fcfs: {
    name: "First come first served", preemptive: false,
    rules: [
      QUEUE,
      ["pick", "When the CPU is free, the process at the front of the queue runs."],
      ["run", TO_THE_END],
      ["good", "Benefit: it is simple, and no process starves."],
      ["bad", "Drawback: short processes can be stuck behind a long one."],
    ],
  },
  sjf: {
    name: "Shortest job first", preemptive: false, order: shortest,
    rules: [
      ["queue", "Processes are queued as they arrive, shortest burst time first."],
      ["pick", "When the CPU is free, the shortest burst time runs next."],
      ["run", TO_THE_END],
      ["good", "Benefit: lower average waiting time and higher throughput."],
      STARVES,
    ],
  },
  srt: {
    name: "Shortest remaining time", preemptive: true, order: shortest, preempts: true,
    rules: [
      ["queue", "Processes are queued as they arrive, shortest remaining time first."],
      ["pick", "The process with the shortest remaining time runs."],
      ["stop", "If a new process needs less time than that, it takes the CPU. This is pre-emptive."],
      ["good", "Benefit: short processes finish quickly, so waiting time is low."],
      STARVES,
    ],
  },
  rr: {
    name: "Round robin", preemptive: true, sliced: true,
    rules: [
      QUEUE,
      ["pick", "The process at the front of the queue runs for one time slice."],
      ["stop", "If it has not finished, it is pre-empted and goes to the back of the queue."],
      ["good", "Benefit: every process gets a turn, so none starves."],
      ["bad", "Drawback: average turnaround time can be longer."],
    ],
  },
};

// The moves between the three states, shown with round robin.
export const MOVES = [
  ["pick", "Ready to running: the scheduler gives it the CPU."],
  ["stop", "Running to ready: its time slice is over."],
  ["block", "Running to blocked: it asks for input or output."],
  ["wake", "Blocked to ready: the input or output is complete."],
];

export const LESSON = [{ arrival: 0, burst: 7 }, { arrival: 2, burst: 4 }, { arrival: 4, burst: 1 }, { arrival: 5, burst: 4 }];
export const SLICE = 3;
export const STATES = { slice: 2, processes: [{ arrival: 0, burst: 5, io: { after: 3, takes: 4 } }, { arrival: 0, burst: 4 }, { arrival: 1, burst: 3, io: { after: 1, takes: 3 } }] };

const units = (n) => `${n} unit${n === 1 ? "" : "s"}`;
const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);

export function schedule(processes, id, slice = SLICE) {
  const routine = ROUTINES[id], left = processes.map((p) => p.burst), done = processes.map(() => null);
  const waits = processes.map(() => null); // when each blocked process will be ready again
  const order = routine.order?.(left, processes), timed = !processes.some((p) => p.io); // turnaround is left out of the states example
  let time = 0, running = null, used = 0, ready = [], cells = [];
  const frames = [];
  const blocked = () => waits.flatMap((until, p) => (until === null ? [] : [p]));
  const push = (keys, say) => frames.push({ time, running, ready: ready.slice(), blocked: blocked(), cells: cells.slice(), done: done.slice(), left: left.slice(), slice: running === null ? 0 : used, keys, say });
  const join = (p) => { ready.push(p); if (order) ready.sort(order); };

  push([], "");
  while (done.includes(null)) {
    // 1. New processes join first, then any whose input or output is complete.
    const arrived = processes.flatMap((p, i) => (p.arrival === time ? [i] : []));
    if (arrived.length) {
      arrived.forEach(join);
      let say = `${list(arrived.map(name))} arrive${arrived.length === 1 ? "s" : ""} and join${arrived.length === 1 ? "s" : ""} the ready queue.`;
      if (routine.preempts && running !== null && ready[0] !== undefined) {
        const next = ready[0], shorter = left[next] < left[running];
        say += ` ${name(next)} needs ${left[next]} and ${name(running)} has ${left[running]} left, so ${name(shorter ? next : running)} ${shorter ? "takes" : "keeps"} the CPU.`;
      } else if (order && ready.length > 1) say += ` ${name(ready[0])} has the shortest time, so it is at the front.`;
      push(["queue"], say);
    }
    waits.forEach((until, p) => {
      if (until !== time) return;
      waits[p] = null;
      join(p);
      push(["wake"], `The input or output for ${name(p)} is complete. It could run now, so it moves from blocked to ready.`);
    });

    // 2. Does the process on the CPU have to give it up?
    if (running !== null && routine.preempts && ready.length && left[ready[0]] < left[running]) {
      const was = running;
      running = null;
      join(was);
      push(["stop"], `${name(was)} is pre-empted. It goes back to the ready queue with ${units(left[was])} left.`);
    } else if (running !== null && routine.sliced && used === slice) {
      const was = running;
      used = 0;
      if (ready.length) {
        running = null;
        join(was);
        push(["stop"], `The time slice is over. ${name(was)} is pre-empted and goes to the back of the queue with ${units(left[was])} left.`);
      } else push(["pick"], `The time slice is over, but no other process is ready. ${name(was)} gets another one.`);
    }

    // 3. If the CPU is free, the front of the queue gets it.
    if (running === null && ready.length) {
      running = ready.shift();
      used = 0;
      const why = !order ? "is at the front of the queue" : `has the shortest ${routine.preempts ? "remaining" : "burst"} time, ${left[running]}`;
      push(["pick"], ready.length || !order ? `${name(running)} ${why}, so it gets the CPU.` : `${name(running)} is the only process ready, so it gets the CPU.`);
    }

    // 4. One unit of time passes.
    cells.push(running);
    time += 1;
    if (running === null) { push([], `No process is ready, so the CPU is idle from ${time - 1} to ${time}.`); continue; }
    const p = running, { burst, io } = processes[p];
    left[p] -= 1;
    used += 1;
    if (left[p] === 0) {
      done[p] = time;
      running = null;
      push(["run"], `${name(p)} runs from ${time - 1} to ${time} and finishes.${timed ? ` Turnaround time: ${time} − ${processes[p].arrival} = ${time - processes[p].arrival}.` : ""}`);
    } else {
      push(["run"], `${name(p)} runs from ${time - 1} to ${time}. It has ${units(left[p])} left.`);
      if (io && burst - left[p] === io.after) {
        waits[p] = time + io.takes;
        running = null;
        push(["block"], `${name(p)} asks for input or output. It could not run even if the CPU were free, so it is blocked.`);
      }
    }
  }
  const { turnaround } = results(processes, done);
  push(["good", "bad"], `All finished at ${time}.${timed ? ` The average turnaround time is ${turnaround.toFixed(2)}.` : ""}`);
  return frames;
}

// Averages, once every process has finished.
export function results(processes, done) {
  const turnarounds = processes.map((p, i) => done[i] - p.arrival), waits = processes.map((p, i) => turnarounds[i] - p.burst);
  const average = (numbers) => numbers.reduce((a, b) => a + b, 0) / numbers.length;
  return { turnaround: average(turnarounds), waiting: average(waits), turnarounds, waits };
}

// For the comparison: one frame at the start, then one for each unit of time.
export const ticks = (frames) => frames.filter((f, i) => i === 0 || f.time > frames[i - 1].time);

// What the four routines did with the same processes, in one or two sentences.
export function verdict(processes, ends) {
  const all = Object.keys(ROUTINES).map((id, i) => ({ id, ...results(processes, ends[i].done) }));
  const best = Math.min(...all.map((r) => r.turnaround)), winners = all.filter((r) => r.turnaround - best < 1e-9);
  const same = `All four finish at ${ends[0].time}, because the work is the same.`;
  if (winners.length === 4) return `${same} For these processes the average turnaround time is the same too.`;
  const names = list(winners.map((r) => ROUTINES[r.id].name.toLowerCase()));
  return `${same} The lowest average turnaround time is ${best.toFixed(2)}, with ${names}.`;
}

export const LIMIT = { arrival: 9, burst: 8, total: 24, slice: 6 };

// Four processes from the numbers typed in the table, or an error that says what to change.
export function read(rows) {
  const processes = rows.map(([arrival, burst], p) => {
    const good = (text, low, high) => /^\d{1,2}$/.test(text) && Number(text) >= low && Number(text) <= high;
    if (!good(arrival, 0, LIMIT.arrival)) throw new Error(`${name(p)}: the arrival time must be from 0 to ${LIMIT.arrival}.`);
    if (!good(burst, 1, LIMIT.burst)) throw new Error(`${name(p)}: the burst time must be from 1 to ${LIMIT.burst}.`);
    return { arrival: Number(arrival), burst: Number(burst) };
  });
  if (processes.reduce((sum, p) => sum + p.burst, 0) > LIMIT.total) throw new Error(`The burst times must add up to ${LIMIT.total} or less.`);
  return processes;
}

// Four processes that arrive in order and overlap, so that the routines have something to decide.
export function shuffle(random = Math.random) {
  const upTo = (n) => Math.floor(random() * n);
  let arrival = 0;
  return Array.from({ length: 4 }, (_, p) => {
    if (p) arrival += upTo(3);
    return { arrival, burst: p ? 1 + upTo(6) : 4 + upTo(3) };
  });
}
