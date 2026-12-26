import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLES, evaluate, shuffle, toInfix, toRpn } from "../rpn/rpn.js";

const plain = (infix) => infix.replace(/\s/g, "");
const results = [["5 2 - 5 4 + * 9 /", 3], ["2 2 3 4 * - *", -20], ["20 4 / 9 7 - *", 10], ["7 2 /", 3.5], ["9", 9]];

test("evaluate gives the right answers", () => {
  for (const [text, answer] of results) assert.equal(evaluate(text).answer, answer, text);
});
test("the second value popped is the left operand", () => {
  const { work } = evaluate("8 3 -").frames.find((f) => f.keys.includes("pop"));
  assert.deepEqual([work.left.text, work.right.text], ["8", "3"]);
});
test("the stack holds values only, and the trace has a column for each token", () => {
  const { all, frames } = evaluate("5 2 - 5 4 + * 9 /");
  for (const f of frames) for (const item of f.stack) assert.match(item.text, /^-?\d/);
  assert.equal(frames.at(-1).history.length, all.length);
  assert.deepEqual(frames.at(-1).history.map((s) => s.length), [1, 2, 1, 2, 3, 2, 1, 2, 1]);
});
test("infix to RPN follows precedence, brackets and left to right", () => {
  for (const [infix, rpn] of [["a + b * c", "a b c * +"], ["(a + b) * c", "a b + c *"], ["a - b - c", "a b - c -"], ["a - (b - c)", "a b c - -"], ["(a + b) * c - d / e", "a b + c * d e / -"], ["((a)) / ((b * c))", "a b c * /"]]) {
    assert.equal(toRpn(infix).answer, rpn);
  }
});
test("each step of infix to RPN keeps the operands in order and removes one pair of brackets", () => {
  const { frames } = toRpn(EXAMPLES.rpn);
  for (const f of frames) assert.equal(f.row.filter((t) => t.type === "operand").map((t) => t.text).join(""), "abcde");
  assert.equal(frames[0].row.map((t) => t.text).join(""), plain(EXAMPLES.rpn));
  assert.deepEqual(frames.filter((f) => f.keys.includes("drop")).map((f) => f.row.filter((t) => t.type === "bracket").length), [6, 4, 2, 0]);
});
test("RPN to infix and back again gives the same RPN", () => {
  for (const rpn of [EXAMPLES.infix, "a b * 2 / c d / *", "d a b + * c a - /"]) assert.equal(toRpn(toInfix(rpn).answer).answer, rpn);
});
test("expressions that can't be used are explained", () => {
  for (const text of ["", "1 +", "1 2", "1 2 3 +", "4 0 /", "a b +", "(1 2 +)", "1 2 %", "1234 1 +"]) assert.throws(() => evaluate(text), /\w+ .*\.|symbols|\/$/, text);
  for (const text of ["a +", "a b", "(a + b", "a + b)", "* a", "()", "a"]) assert.throws(() => toRpn(text), Error, text);
});
test("new expressions always work, and divisions are whole", () => {
  for (let i = 0; i < 500; i++) {
    const { frames } = evaluate(shuffle("evaluate"));
    for (const f of frames) for (const s of f.stack) assert.ok(Number.isInteger(s.value));
    toInfix(shuffle("infix"));
    const infix = shuffle("rpn");
    assert.equal(plain(toRpn(infix).frames[0].row.map((t) => t.text).join("")), plain(infix)); // no spare brackets
  }
});
