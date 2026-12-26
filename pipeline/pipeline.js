// Pipelining, 9618 section 15.1, as lists of frames. No graphics here.
//
// A frame is the end of one clock cycle, or something that happens between two of them:
//   { cycle, at, cells, finished, lost, handler, keys, say }
//   at        the stage each instruction is in, 0 to 4, or null
//   cells     what the table holds so far: { i, stage, column, waits, lost }
//   finished  how many instructions have completed
//   lost      instructions just thrown out of the pipeline      handler  true while the interrupt handler runs

export const STAGES = [["IF", "Instruction fetch"], ["ID", "Instruction decode"], ["OF", "Operand fetch"], ["IE", "Instruction execute"], ["WB", "Write back result"]];
const LAST = STAGES.length - 1;
export const LIMIT = { least: 2, most: 6, usual: 3 };

const SAME = ["stage", "Each instruction goes through five stages. Each stage takes one clock cycle."];
export const RULES = {
  without: [
    SAME,
    ["one", "The next instruction can't start until this one has finished."],
    ["idle", "So in every clock cycle four of the five stages have nothing to do."],
  ],
  with: [
    SAME,
    ["start", "A new instruction starts in every clock cycle."],
    ["full", "Several instructions are processed at once, each in a different stage. No stage ever holds two."],
    ["gain", "Throughput goes up. The clock is no faster, and one instruction still takes five cycles."],
  ],
  stall: [
    ["need", "Hazard: an instruction needs a result that has not been written back yet."],
    ["wait", "It has to wait, and everything behind it waits too. This is a stall."],
    ["go", "Once the result is written back, the operand can be fetched."],
  ],
  interrupt: [
    ["arrive", "When an interrupt arrives, there are several instructions in the pipeline."],
    ["discard", "All of them are discarded, except the one at the write back stage. It completes."],
    ["handle", "The interrupt handler runs."],
    ["resume", "The pipeline starts again from the next instruction in the sequence."],
  ],
};

// The second one needs R3, which the first one makes.
export const DEPENDENT = ["R3 ← R1 + R2", "R5 ← R3 * R4", "R8 ← R6 + R7"];

export const cyclesWithout = (n) => n * STAGES.length;
export const cyclesWith = (n) => n + LAST;

const code = (i) => `Instruction ${i + 1}`;
const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);

function recorder(n, columns) {
  const frames = [], cells = [], at = Array(n).fill(null);
  let finished = 0;
  return {
    frames, at, columns,
    place(i, stage, column, extra) { at[i] = stage; cells.push({ i, stage, column, ...extra }); },
    lose(i, column) { at[i] = null; cells.find((c) => c.i === i && c.column === column).lost = true; },
    finish() { finished++; },
    push(cycle, keys, say, extra) { frames.push({ cycle, at: at.slice(), cells: cells.map((c) => ({ ...c })), finished, lost: [], handler: false, keys, say, ...extra }); },
  };
}

export function without(n) {
  const r = recorder(n, cyclesWithout(n));
  r.push(0, [], `${n} instructions wait to be processed. There is no pipeline, so they go one at a time.`);
  for (let i = 0; i < n; i++) {
    STAGES.forEach(([, stage], s) => {
      if (i) r.at[i - 1] = null;
      r.place(i, s, i * STAGES.length + s);
      if (s === LAST) r.finish();
      const end = s === LAST ? ` ${code(i)} is complete.${i < n - 1 ? " Only now can the next one start." : ""}` : "";
      r.push(i * STAGES.length + s + 1, s === LAST ? ["stage", "one"] : ["stage", "idle"], `${code(i)}: ${stage.toLowerCase()}.${end}`);
    });
  }
  r.at[n - 1] = null;
  r.push(cyclesWithout(n), ["one", "idle"], `${n} instructions took ${n} × 5 = ${cyclesWithout(n)} clock cycles. With a pipeline it would be ${cyclesWith(n)}.`);
  return r.frames;
}

export function withPipeline(n) {
  const r = recorder(n, cyclesWith(n));
  r.push(0, [], `The same ${n} instructions, but now a new one can start in every clock cycle.`);
  for (let t = 0; t < cyclesWith(n); t++) {
    const inside = [];
    for (let i = 0; i < n; i++) {
      const s = t - i;
      if (s >= 0 && s <= LAST) { r.place(i, s, t); inside.push(i); } else r.at[i] = null;
      if (s === LAST) r.finish();
    }
    const busy = inside.length === 1 ? "One stage is busy" : `${inside.length} stages are busy at once`;
    const done = t >= LAST ? ` ${code(t - LAST)} is complete.` : "";
    r.push(t + 1, ["stage", ...(t < n ? ["start"] : []), ...(inside.length > 1 ? ["full"] : [])], `${busy}.${t < n ? ` ${code(t)} is fetched.` : ""}${done}`);
  }
  r.at.fill(null);
  r.push(cyclesWith(n), ["gain"], `${n} instructions took ${cyclesWith(n)} clock cycles, not ${cyclesWithout(n)}. After the first, one is completed in every cycle.`);
  return r.frames;
}

// The second instruction can't fetch its operands until the first one has written back its result.
export function stall() {
  const r = recorder(3, 9), end = []; // end[i] is the cycle in which instruction i wrote back
  r.push(0, [], "Instruction 2 multiplies R3 by R4. But R3 is the result of Instruction 1.");
  for (let t = 1; end.length < 3; t++) {
    const before = r.at.slice(), said = [], keys = [], busy = new Set();
    for (let i = 0; i < 3; i++) {
      const s = before[i];
      if (end[i]) { r.at[i] = null; continue; }
      const next = s === null ? 0 : s + 1, needs = i === 1 && next === 2 && !(end[0] < t), blocked = busy.has(next) || (s === null && i > 0 && before[i - 1] === null);
      if (needs) { said.push("Instruction 2 needs R3, which has not been written back yet. It waits, and so does Instruction 3."); keys.push("need", "wait"); }
      if (needs || blocked) { if (s !== null) { r.place(i, s, t - 1, { waits: true }); busy.add(s); } continue; }
      r.place(i, next, t - 1);
      busy.add(next);
      if (i === 1 && next === 2) { said.push("R3 is ready. Instruction 2 can fetch its operands, and the pipeline moves again."); keys.push("go"); }
      if (next === LAST) { end[i] = t; r.finish(); if (i === 0) said.push("Instruction 1 writes R3 back."); else said.push(`${code(i)} is complete.`); }
      if (next === 0) said.push(`${code(i)} is fetched.`);
    }
    // the write back is what matters most in the cycle in which it happens
    if (end[0] === t) said.sort((a, b) => b.startsWith("Instruction 1 ") - a.startsWith("Instruction 1 "));
    r.push(t, keys, (end[0] === t ? "Instruction 1 writes R3 back at the end of this cycle. Instruction 2 can use it in the next one." : said.join(" ")) || "The instructions move on one stage.");
  }
  r.at.fill(null);
  r.push(9, ["wait"], "It took 9 clock cycles. Without the hazard it would have taken 7, so the stall cost 2.");
  return r.frames;
}

export function interrupt(n = 5) {
  const r = recorder(n, 14);
  r.push(0, [], "Five instructions are about to go through the pipeline. An interrupt will arrive.");
  for (let t = 0; t < 5; t++) {
    for (let i = 0; i <= t; i++) r.place(i, t - i, t);
    r.push(t + 1, [], t === 4 ? "The pipeline is full. Instruction 1 is at the write back stage." : `${code(t)} is fetched.`);
  }
  r.push(5, ["arrive"], "An interrupt arrives. There are five instructions in the pipeline. What happens to them?");
  const lost = [1, 2, 3, 4];
  lost.forEach((i) => r.lose(i, 4));
  r.finish();
  r.push(5, ["discard"], "Instructions 2 to 5 are discarded. Instruction 1 is writing back its result, so it completes.", { lost });
  r.at[0] = null;
  r.push(5, ["handle"], "The pipeline is clear. Now the interrupt handler can run.", { handler: true });
  for (let t = 0; t < 8; t++) {
    for (let i = 1; i < n; i++) {
      const s = t - (i - 1);
      if (s >= 0 && s <= LAST) r.place(i, s, 6 + t); else r.at[i] = null;
      if (s === LAST) r.finish();
    }
    r.push(6 + t, t < 4 ? ["resume"] : [], t === 0 ? "The interrupt has been handled. Instruction 2 is fetched again, from the beginning."
      : t < 4 ? `${code(t + 1)} is fetched again.` : `${code(t - 3)} is complete.`);
  }
  r.at.fill(null);
  r.push(13, ["discard", "resume"], "Every instruction has finished, but the work done on Instructions 2 to 5 before the interrupt was wasted.");
  return r.frames;
}
