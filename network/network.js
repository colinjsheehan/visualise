// A small artificial neural network that really learns, 9618 section 18.1. No graphics here.
//
// A network is { sizes, weights, biases }. weights[l][to][from] is on the link into layer l + 1.
// A frame is { weights, values, stage, example, round, errors, answers, keys, say }.
//   values   the output of each node worked out so far, layer by layer
//   stage    "", "forward", "compare", "back" or "adjust"      example  the row of the training data in use, or null
//   round    how many times it has been through the data       errors   [round, mean error] so far, for the graph
//   answers  what this network now says for every row of the data

export const RULES = {
  learn: [
    ["present", "Present the network with data for which the correct answer is known."],
    ["compare", "Compare its output with the expected output."],
    ["back", "Feed the difference back through the network. This is back propagation of errors."],
    ["adjust", "Adjust the weights so that the difference will be smaller next time."],
    ["repeat", "Repeat, many times, until the error is small enough."],
  ],
  use: [
    ["layers", "A network has an input layer, one or more hidden layers and an output layer."],
    ["weight", "Each link has a weight. It says how much one node affects the next."],
    ["node", "Each node adds up its inputs × weights, then turns the total into a number from 0 to 1."],
  ],
  deep: [
    ["layers", "Deep learning uses a large number of hidden layers."],
    ["parts", "Each layer works on what the layer before found, so it can pick out more complex patterns."],
    ["cost", "It needs far more data and processing power to train."],
  ],
};

export const TASKS = {
  small: { sizes: [2, 3, 1], names: ["A", "B"], seed: 5, rate: 1.2, rounds: [1, 100, 200, 300, 400, 500, 700, 1000, 2000] },
  deep: { sizes: [3, 5, 5, 5, 1], names: ["A", "B", "C"], seed: 3, rate: 0.6, rounds: [2000] },
};
// Every pair, or trio, of bits. The answer is 1 when an odd number of them are 1. For two bits that is XOR.
export const dataFor = (inputs) => Array.from({ length: 2 ** inputs }, (_, n) => {
  const bits = Array.from({ length: inputs }, (_, i) => (n >> (inputs - 1 - i)) & 1);
  return { inputs: bits, expected: bits.reduce((a, b) => a ^ b) };
});

// The same "random" numbers every time, so that every class sees the same thing.
function generator(seed) {
  return () => (seed = (seed * 48271) % 2147483647) / 2147483647;
}

export function create(sizes, seed) {
  const random = generator(seed * 7919 + 1), some = (size) => (random() * 2 - 1) * size, big = sizes.length > 3 ? 2.5 : 1;
  return {
    sizes,
    weights: sizes.slice(1).map((to, l) => Array.from({ length: to }, () => Array.from({ length: sizes[l] }, () => some(big)))),
    biases: sizes.slice(1).map((to) => Array.from({ length: to }, () => some(big))),
  };
}

const squash = (x) => 1 / (1 + Math.exp(-x)); // the sigmoid function: any number to one from 0 to 1

// The output of every node, for these inputs.
export function forward({ weights, biases }, inputs) {
  const values = [inputs];
  weights.forEach((layer, l) => values.push(layer.map((w, to) => squash(w.reduce((sum, weight, from) => sum + weight * values[l][from], biases[l][to])))));
  return values;
}

// How much each node is to blame for the error, from the output layer back to the first hidden layer.
export function blame({ weights }, values, expected) {
  const all = Array(weights.length), last = weights.length - 1;
  all[last] = values[last + 1].map((v) => (v - expected) * v * (1 - v));
  for (let l = last - 1; l >= 0; l--) all[l] = values[l + 1].map((v, n) => v * (1 - v) * weights[l + 1].reduce((sum, w, to) => sum + w[n] * all[l + 1][to], 0));
  return all;
}

// Move every weight a little way in the direction that makes the error smaller.
export function learn(net, { inputs, expected }, rate) {
  const values = forward(net, inputs), errors = blame(net, values, expected);
  net.weights.forEach((layer, l) => layer.forEach((w, to) => {
    w.forEach((_, from) => { w[from] -= rate * errors[l][to] * values[l][from]; });
    net.biases[l][to] -= rate * errors[l][to];
  }));
}

export const answers = (net, data) => data.map((d) => forward(net, d.inputs).at(-1)[0]);
export const meanError = (net, data) => answers(net, data).reduce((sum, a, i) => sum + Math.abs(a - data[i].expected), 0) / data.length;
const copy = (weights) => weights.map((layer) => layer.map((w) => w.slice()));
const two = (n) => n.toFixed(2);

const trained = {};
// Train the network for a task, once, and remember it. steps are copies of it after some of the rounds.
export function train(id) {
  if (trained[id]) return trained[id];
  const { sizes, seed, rate, rounds } = TASKS[id], net = create(sizes, seed), data = dataFor(sizes[0]), last = rounds.at(-1), every = last / 80;
  const errors = [[0, meanError(net, data)]], start = structuredClone(net), steps = [];
  for (let round = 1; round <= last; round++) {
    for (const d of data) learn(net, d, rate);
    if (round % every === 0) errors.push([round, meanError(net, data)]);
    if (rounds.includes(round)) steps.push({ round, net: structuredClone(net) });
  }
  return (trained[id] = { start, steps, errors, data, net });
}

export function learning() {
  const { start, steps, errors, data } = train("small"), rate = TASKS.small.rate, frames = [];
  let net = structuredClone(start), round = 0;
  const push = (stage, keys, say, extra) => frames.push({
    weights: copy(net.weights), values: [], stage, example: null, round, errors: errors.filter(([r]) => r <= round), answers: answers(net, data), keys, say, ...extra,
  });
  push("", [], "This network has learned nothing yet. Its weights are random. The task is to learn A XOR B.");
  const example = 2, { inputs, expected } = data[example], values = forward(net, inputs), out = values.at(-1)[0];
  push("forward", ["present"], `Present the data: A = ${inputs[0]}, B = ${inputs[1]}. The correct answer is ${expected}.`, { example, values: values.slice(0, 1) });
  push("forward", ["present"], "Each hidden node multiplies its inputs by the weights and adds them up.", { example, values: values.slice(0, 2) });
  push("forward", ["present"], `The output node does the same with the hidden nodes. The network says ${two(out)}.`, { example, expected, values });
  push("compare", ["compare"], `It should be ${expected}, and the output is ${two(out)}. The difference is ${two(expected - out)}.`, { example, expected, values });
  push("back", ["back"], "The difference is fed back. A link with more effect on the output takes more of the blame.", { example, expected, values });
  learn(net, data[example], rate);
  const after = forward(net, inputs);
  push("adjust", ["adjust"], `Every weight is adjusted a little. For the same data the output is now ${two(after.at(-1)[0])}, which is closer to ${expected}.`, { example, expected, values: after });
  for (const step of steps) {
    ({ net, round } = step);
    const mean = meanError(net, data), end = step === steps.at(-1);
    push("", ["repeat"], end ? `After ${round} rounds the mean error is ${two(mean)}. The network has learned A XOR B, and nobody told it the rule.`
      : `${round === 1 ? "One round is all four rows of the table, once. The" : `After ${round} rounds the`} mean error is ${two(mean)}.`);
  }
  return frames;
}

// A trained network at work on one set of inputs.
export function using(id, inputs) {
  const { net, data, errors } = train(id), { sizes } = TASKS[id], values = forward(net, inputs), frames = [];
  const push = (upTo, keys, say) => frames.push({ weights: copy(net.weights), values: values.slice(0, upTo), stage: upTo > 1 && upTo <= sizes.length ? "forward" : "", example: data.findIndex((d) => d.inputs.join() === inputs.join()), round: errors.at(-1)[0], errors: [], answers: answers(net, data), keys, say });
  const parts = sizes.slice(1).reduce((sum, to, l) => sum + to * sizes[l], 0);
  push(1, ["layers"], id === "deep" ? `This network has three hidden layers and ${parts} weights. It has been trained to answer: is the number of 1s odd?` : "This network has been trained to work out A XOR B. Its weights no longer change.");
  for (let l = 1; l < sizes.length; l++) {
    const last = l === sizes.length - 1, answer = values[l][0];
    push(l + 1, id === "deep" ? (last ? ["cost"] : ["parts"]) : ["weight", "node"], last ? `The output is ${two(answer)}, which is close to ${Math.round(answer)}. ${id === "deep" ? `So the answer is ${Math.round(answer) ? "yes" : "no"}.` : `${inputs.join(" XOR ")} = ${Math.round(answer)}.`}`
      : id === "deep" ? `Hidden layer ${l} works out its values from the layer before.` : "The hidden nodes work out their values from the inputs and the weights.");
  }
  return frames;
}
