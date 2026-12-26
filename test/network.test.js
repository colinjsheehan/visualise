import { test } from "node:test";
import assert from "node:assert/strict";
import { TASKS, blame, create, dataFor, forward, learning, train, using } from "../network/network.js";

test("a node adds up inputs × weights and the bias, then uses the sigmoid function", () => {
  const net = { sizes: [2, 1], weights: [[[2, -1]]], biases: [[0.5]] };
  assert.ok(Math.abs(forward(net, [1, 1])[1][0] - 1 / (1 + Math.exp(-1.5))) < 1e-12);
});
test("back propagation gives the true slope of the error for every weight", () => {
  for (const { sizes, seed } of Object.values(TASKS)) {
    const net = create(sizes, seed), { inputs, expected } = dataFor(sizes[0])[2], values = forward(net, inputs), nodes = blame(net, values, expected);
    const error = () => (forward(net, inputs).at(-1)[0] - expected) ** 2 / 2, h = 1e-5;
    net.weights.forEach((layer, l) => layer.forEach((w, to) => w.forEach((_, from) => {
      const was = w[from];
      w[from] = was + h;
      const more = error();
      w[from] = was - h;
      const less = error();
      w[from] = was;
      assert.ok(Math.abs((more - less) / (2 * h) - nodes[l][to] * values[l][from]) < 1e-8);
    })));
  }
});
test("both networks learn: every answer is within 0.1 of the right one", () => {
  for (const id of Object.keys(TASKS)) {
    const { net, data } = train(id);
    for (const { inputs, expected } of data) assert.ok(Math.abs(forward(net, inputs).at(-1)[0] - expected) < 0.1);
  }
});
test("the error falls from about 0.5, and one adjustment makes the output closer", () => {
  const frames = learning(), errors = frames.at(-1).errors.map(([, e]) => e);
  assert.ok(errors[0] > 0.45 && errors.at(-1) < 0.1);
  const before = frames.find((f) => f.stage === "compare"), after = frames.find((f) => f.stage === "adjust");
  assert.ok(Math.abs(after.values.at(-1)[0] - 1) < Math.abs(before.values.at(-1)[0] - 1));
  assert.notDeepEqual(before.weights, after.weights);
});
test("two bits is XOR", () => assert.deepEqual(dataFor(2).map((d) => d.expected), [0, 1, 1, 0]));
test("the page says the right answer for every input", () => {
  for (const id of Object.keys(TASKS)) for (const { inputs, expected } of dataFor(TASKS[id].sizes[0])) assert.match(using(id, inputs).at(-1).say, id === "deep" ? (expected ? /yes/ : /no\./) : new RegExp(`= ${expected}\\.`));
});
