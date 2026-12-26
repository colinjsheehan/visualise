// Half adder, full adder, a chain of adders, and SR and JK flip-flops (9618 sections 3.2 and 15.2),
// as lists of frames. No graphics here.
//
// A frame is { known, lit, keys, say, end }.
//   known  the value, 0 or 1, on each input and at the output of each gate worked out so far
//   lit    the gate that has just worked out its output       end  true when the outputs have settled

const GATE = {
  AND: (...v) => (v.every(Boolean) ? 1 : 0), OR: (...v) => (v.some(Boolean) ? 1 : 0), XOR: (a, b) => a ^ b,
};
GATE.NAND = (...v) => 1 - GATE.AND(...v);
GATE.NOR = (...v) => 1 - GATE.OR(...v);
const WHY = {
  AND: ["both inputs are 1", "the inputs are not all 1"], OR: ["at least one input is 1", "neither input is 1"], XOR: ["the inputs are different", "the inputs are the same"],
  NAND: ["the inputs are not all 1", "every input is 1"], NOR: ["no input is 1", "at least one input is 1"],
};
export const gate = (type, ...values) => GATE[type](...values);

// Each gate: [type, what goes in]. They are in the order in which their inputs become known.
export const CIRCUITS = {
  half: { inputs: ["A", "B"], gates: { sum: ["XOR", ["A", "B"]], carry: ["AND", ["A", "B"]] } },
  full: { inputs: ["A", "B", "Cin"], gates: { x: ["XOR", ["A", "B"]], sum: ["XOR", ["x", "Cin"]], both: ["AND", ["x", "Cin"]], pair: ["AND", ["A", "B"]], carry: ["OR", ["both", "pair"]] } },
  nor: { inputs: ["R", "S"], gates: { Q: ["NOR", ["R", "notQ"]], notQ: ["NOR", ["Q", "S"]] } },
  nand: { inputs: ["S", "R"], gates: { Q: ["NAND", ["S", "notQ"]], notQ: ["NAND", ["Q", "R"]] } },
  jk: { inputs: ["J", "K", "Clock"], gates: { set: ["NAND", ["notQ", "J", "Clock"]], reset: ["NAND", ["Clock", "K", "Q"]], Q: ["NAND", ["set", "notQ"]], notQ: ["NAND", ["Q", "reset"]] } },
};

export const RULES = {
  half: [
    ["sum", "Sum = A XOR B"],
    ["carry", "Carry = A AND B"],
    ["both", "Both inputs feed both gates."],
    ["now", "This is a combinational circuit: the outputs depend only on the inputs now."],
  ],
  full: [
    ["sum", "Sum = A XOR B XOR Cin"],
    ["carry", "Cout = (A AND B) OR (Cin AND (A XOR B))"],
    ["both", "It is two half adders and an OR gate."],
    ["now", "Cin is the carry in from the column to the right."],
  ],
  chain: [
    ["first", "The least significant bit has no carry in, so a half adder is enough."],
    ["next", "Every other bit needs a full adder, to add the carry from the bit on its right."],
    ["over", "A carry out of the last adder is a fifth bit. Four bits are not enough to hold the answer."],
  ],
  nor: [
    ["hold", "S = 0, R = 0: hold. Q stays as it was."],
    ["reset", "S = 0, R = 1: reset. Q becomes 0."],
    ["set", "S = 1, R = 0: set. Q becomes 1."],
    ["bad", "S = 1, R = 1: not allowed. Both outputs are 0, so they are not opposites."],
    ["bit", "It stores one binary digit. This is a sequential circuit: the outputs depend on what came before."],
  ],
  nand: [
    ["hold", "S = 1, R = 1: hold. Q stays as it was."],
    ["reset", "S = 1, R = 0: reset. Q becomes 0."],
    ["set", "S = 0, R = 1: set. Q becomes 1."],
    ["bad", "S = 0, R = 0: not allowed. Both outputs are 1, so they are not opposites."],
    ["bit", "The same idea as the NOR version, but here a 0 is what makes something happen."],
  ],
  jk: [
    ["hold", "J = 0, K = 0: hold. Q stays as it was."],
    ["reset", "J = 0, K = 1: reset. Q becomes 0."],
    ["set", "J = 1, K = 0: set. Q becomes 1."],
    ["toggle", "J = 1, K = 1: toggle. Q changes to its opposite."],
    ["bit", "The outputs can change only on a clock pulse, and no pair of inputs is forbidden."],
  ],
};

const say = (type, values, out) => `${values.join(` ${type} `)} = ${out}, because ${type === "AND" && values.length > 2 && out ? "every input is 1" : WHY[type][1 - out]}`;

function recorder(known) {
  const frames = [];
  return { frames, known, push(lit, keys, text, end = false) { frames.push({ known: { ...known }, lit, keys, say: text, end }); } };
}

// Half and full adders: work through the gates once.
export function add(id, inputs) {
  const { gates } = CIRCUITS[id], r = recorder({ ...inputs });
  const TITLE = { sum: "Sum", carry: id === "half" ? "Carry" : "Cout", x: "First XOR gate", both: "Upper AND gate", pair: "Lower AND gate" };
  const values = Object.entries(inputs).map(([name, v]) => `${name} = ${v}`).join(", ");
  r.push(null, ["both", "now"], `${values}. Step through the gates, or change an input.`);
  for (const [name, [type, from]] of Object.entries(gates)) {
    const v = from.map((f) => r.known[f]);
    r.known[name] = GATE[type](...v);
    r.push(name, name === "x" || name === "sum" ? ["sum"] : ["carry"], `${TITLE[name]}: ${say(type, v, r.known[name])}.`);
  }
  const { sum, carry } = r.known, total = Object.values(inputs);
  r.push(null, ["sum", "carry"], `${total.join(" + ")} = ${carry * 2 + sum}, which is ${carry}${sum} in binary. The carry is ${carry} and the sum is ${sum}.`, true);
  return r.frames;
}

// Four adders in a row. a and b are lists of four bits, least significant first.
export const number = (bits) => bits.reduce((n, bit, i) => n + bit * 2 ** i, 0);
export const bits = (n, count = 4) => Array.from({ length: count }, (_, i) => (n >> i) & 1);
export function chain(a, b) {
  const known = {}, r = recorder(known);
  a.forEach((bit, i) => { known[`A${i}`] = bit; known[`B${i}`] = b[i]; });
  r.push(null, [], `${number(a)} + ${number(b)}. The adders work from right to left, because each one needs the carry from the one before.`);
  let carry = 0;
  for (let i = 0; i < 4; i++) {
    const total = a[i] + b[i] + carry, from = i ? `${a[i]} + ${b[i]} and a carry of ${carry}` : `${a[i]} + ${b[i]}`;
    known[`S${i}`] = total % 2;
    carry = known[`C${i}`] = total >> 1;
    r.push(i, [i ? "next" : "first"], `Bit ${i}: ${from} makes ${total}. The sum is ${total % 2} and the carry is ${carry}.`);
  }
  const answer = number(a) + number(b);
  r.push(null, carry ? ["over"] : [], `${number(a)} + ${number(b)} = ${answer}. ${carry ? "The answer needs a fifth bit." : "The answer fits in four bits."}`, true);
  return r.frames;
}

// ---- Flip-flops. was = { Q, notQ }, the outputs before the inputs changed ----

export const START = { Q: 0, notQ: 1 };
const ACTION = {
  nor: ({ S, R }) => [["hold", "reset"], ["set", "bad"]][S][R],
  nand: ({ S, R }) => [["bad", "set"], ["reset", "hold"]][S][R],
  jk: ({ J, K }) => [["hold", "reset"], ["set", "toggle"]][J][K],
};
export const action = (id, inputs) => ACTION[id](inputs);
export const outputs = (frames) => ({ Q: frames.at(-1).known.Q, notQ: frames.at(-1).known.notQ });

// Each gate feeds the other, so go round until nothing changes.
function settle(r, gates, order) {
  for (let round = 0, changed = true; changed && round < 4; round++) {
    changed = false;
    for (const name of order) {
      const [type, from] = gates[name], v = from.map((f) => r.known[f]), out = GATE[type](...v);
      const same = out === r.known[name];
      if (same && round) continue;
      r.known[name] = out;
      changed ||= !same;
      r.push(name, [], `${name === "Q" ? "Q" : "NOT Q"}: ${say(type, v, out)}.${same ? " It does not change." : ""}`);
    }
  }
}
const RESULT = {
  hold: (q) => `Hold. Nothing has changed: Q is still ${q}, so the bit has been stored.`, set: () => "Set. Q is 1 and NOT Q is 0.", reset: () => "Reset. Q is 0 and NOT Q is 1.",
  bad: (q) => `Q and NOT Q are both ${q}. They should be opposites, so these inputs are not allowed.`, toggle: (q) => `Toggle. Q was ${1 - q} and now it is ${q}.`,
};

export function latch(id, inputs, was) {
  const { gates } = CIRCUITS[id], r = recorder({ ...inputs, ...was }), what = action(id, inputs), strong = id === "nor" ? 1 : 0;
  const race = what === "hold" && was.Q === was.notQ;
  r.push(null, [what], `S = ${inputs.S}, R = ${inputs.R}. ${race ? "Both outputs were the same, and now both gates want to change at once." : `Q was ${was.Q}. The output of each gate feeds the other one.`}`);
  // Start with the gate whose own input decides its output.
  const first = Object.keys(gates).find((g) => gates[g][1].some((f) => inputs[f] === strong)) ?? "Q";
  settle(r, gates, first === "Q" ? ["Q", "notQ"] : ["notQ", "Q"]);
  r.push(null, [what, "bit"], race ? `Q is ${r.known.Q}, but only because that gate went first. In a real circuit you can't tell which it will be.` : RESULT[what](r.known.Q), true);
  return r.frames;
}

export function jk(inputs, was, pulse) {
  const { gates } = CIRCUITS.jk, r = recorder({ ...inputs, Clock: 0, set: 1, reset: 1, ...was }), what = action("jk", inputs);
  r.push(null, [what], `J = ${inputs.J}, K = ${inputs.K}, and Q is ${was.Q}. Nothing can change until there is a clock pulse.`, !pulse);
  if (!pulse) return r.frames;
  r.known.Clock = 1;
  r.push(null, ["bit"], "The clock goes to 1. Now J and K can reach the gates.");
  for (const name of ["set", "reset"]) {
    const [type, from] = gates[name], v = from.map((f) => r.known[f]);
    r.known[name] = GATE[type](...v);
    r.push(name, [what], `${name === "set" ? "Upper" : "Lower"} gate on the left: ${say(type, v, r.known[name])}.`);
  }
  settle(r, gates, r.known.reset === 0 ? ["notQ", "Q"] : ["Q", "notQ"]);
  Object.assign(r.known, { Clock: 0, set: 1, reset: 1 });
  r.push(null, ["bit"], "The clock goes back to 0. The pulse is short, so the outputs can change only once.");
  r.push(null, [what, "bit"], RESULT[what](r.known.Q), true);
  return r.frames;
}

// The rows of the truth table.
export const rows = (count) => Array.from({ length: 2 ** count }, (_, n) => bits(n, count).reverse());
