// Reverse Polish Notation, 9618 section 16.2, as lists of frames. No graphics here.
//
// evaluate() and toInfix() use a stack. A frame is
//   { read, stack, work, history, keys, say }
//   read     how many tokens have been read        stack    the items on it, bottom first
//   work     { left, operator, right } while an operator is being applied, or null
//   history  the stack after each token, for the trace table
// An item is { id, text, value }. It keeps its id when it moves.
//
// toRpn() puts in every bracket, then moves each operator to its closing bracket. A frame is
//   { row, lifted, keys, say }, where row is a list of { id, text, type } and lifted is the id of the operator on the move.

export const RULES = {
  evaluate: [
    ["push", "Read from left to right. Push each value onto the stack."],
    ["pop", "At an operator, pop the top two values. The second one popped goes on the left."],
    ["apply", "Apply the operator and push the result."],
    ["end", "When every token has been read, the one value left is the answer."],
    ["why", "RPN needs no brackets and no rules about which operator comes first."],
  ],
  infix: [
    ["push", "Read from left to right. Push each operand onto the stack."],
    ["pop", "At an operator, pop the top two items. The second one popped goes on the left."],
    ["apply", "Write the operator between them, in brackets, and push that."],
    ["end", "The one item left is the infix expression."],
  ],
  rpn: [
    ["brackets", "Put a pair of brackets round each operator and its two operands."],
    ["lift", "Start with the innermost brackets. Take the operator out."],
    ["drop", "Put it where its closing bracket was. That pair of brackets has done its job."],
    ["end", "Every operand is still in the same order. Only the operators have moved."],
  ],
};

export const LIMIT = 11;
const OPERATORS = { "+": (a, b) => a + b, "-": (a, b) => a - b, "*": (a, b) => a * b, "/": (a, b) => a / b };
const RANK = { "+": 1, "-": 1, "*": 2, "/": 2 };
export const isOperator = (token) => Object.hasOwn(OPERATORS, token);

// Up to two decimal places, without spare zeros.
export const tidy = (n) => String(Number(n.toFixed(2)));

export function tokens(text) {
  const found = text.toLowerCase().replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-").match(/\d+|[a-z]|\S/g) ?? [];
  const strange = found.find((t) => !/^(\d+|[a-z]|[-+*/()])$/.test(t));
  if (strange) throw new Error(`"${strange}" can't be used here. Use numbers, single letters and + - * /`);
  if (found.some((t) => /^\d{4}/.test(t))) throw new Error("Use numbers of up to three digits.");
  if (found.filter((t) => !"()".includes(t)).length > LIMIT) throw new Error(`Use ${LIMIT} or fewer numbers, letters and operators.`);
  if (!found.length) throw new Error("Type an expression first.");
  return found;
}

function useStack(text, { symbols }) {
  const all = tokens(text);
  if (all.some((t) => t === "(" || t === ")")) throw new Error("RPN has no brackets.");
  if (!symbols && all.some((t) => /[a-z]/.test(t))) throw new Error("Use numbers, so that there is something to work out.");
  let height = 0;
  for (const [i, t] of all.entries()) {
    height += isOperator(t) ? -1 : 1;
    if (height < 1) throw new Error(`The ${t} at position ${i + 1} needs two values before it.`);
  }
  if (height !== 1) throw new Error(`${height} values would be left on the stack. Add ${height === 2 ? "an operator" : `${height - 1} operators`}.`);

  const frames = [], stack = [], history = [];
  const push = (read, work, keys, say) => frames.push({ read, stack: stack.slice(), work, history: history.slice(), keys, say });
  push(0, null, [], symbols ? "The stack is empty. It will hold pieces of the expression." : "The stack is empty. It holds values, never operators.");
  all.forEach((token, i) => {
    if (!isOperator(token)) {
      stack.push({ id: `t${i}`, text: token, value: Number(token) });
      history.push(stack.map((s) => s.text));
      return push(i + 1, null, ["push"], `${token} is ${symbols ? "an operand" : "a value"}, so push it onto the stack.`);
    }
    const right = stack.pop(), left = stack.pop(), work = { left, right, operator: { id: `t${i}`, text: token } };
    push(i + 1, work, ["pop"], `${token} is an operator. Pop ${right.text}, then pop ${left.text}. ${left.text} was popped second, so it goes on the left.`);
    if (!symbols && token === "/" && right.value === 0) throw new Error(`This divides ${left.text} by 0, which can't be done.`);
    const value = symbols ? 0 : OPERATORS[token](left.value, right.value), sum = `${left.text} ${token} ${right.text}`;
    const last = i === all.length - 1, made = { id: `r${i}`, text: symbols ? (last ? sum : `(${sum})`) : tidy(value), value };
    stack.push(made);
    history.push(stack.map((s) => s.text));
    push(i + 1, null, ["apply"], symbols ? `Write ${sum}${last ? "" : " in brackets"} and push it.` : `${sum} = ${made.text}. Push ${made.text} onto the stack.`);
  });
  const [answer] = stack;
  push(all.length, null, ["end", "why"], symbols ? `Every token has been read. In infix it is ${answer.text}.` : `Every token has been read and one value is left. The answer is ${answer.text}.`);
  return { all, frames, answer: symbols ? answer.text : answer.value };
}
export const evaluate = (text) => useStack(text, { symbols: false });
export const toInfix = (text) => useStack(text, { symbols: true });

// Infix to a tree. A leaf is { id, text }. An operator is { id, text, rank, left, right, given }, and given is true if it came in brackets.
function parse(all) {
  let at = 0, open = 0;
  const wrong = () => new Error(at < all.length ? `Something is missing before "${all[at]}".` : "The expression stops too soon.");
  function operand() {
    const text = all[at], id = `t${at}`;
    if (text === "(") {
      at++;
      open++;
      const inside = expression(1);
      if (all[at] !== ")") throw new Error("A bracket has not been closed.");
      at++;
      open--;
      if (inside.left) inside.given = true;
      return inside;
    }
    if (text === undefined || text === ")" || isOperator(text)) throw wrong();
    at++;
    return { id, text };
  }
  function expression(rank) {
    let left = operand();
    while (RANK[all[at]] >= rank) {
      const id = `t${at}`, text = all[at++];
      left = { id, text, left, right: expression(RANK[text] + 1) };
    }
    return left;
  }
  const tree = expression(1);
  if (at < all.length) throw new Error(all[at] === ")" ? "There is a closing bracket with no opening bracket." : `An operator is missing before "${all[at]}".`);
  return tree;
}

export function toRpn(text) {
  const all = tokens(text), tree = parse(all);
  if (!tree.left) throw new Error("Put in at least one operator.");
  const moved = new Set(), frames = [];
  // The row of tiles for a node. Brackets are drawn for the nodes that wants() accepts.
  const row = (n, wants) => {
    if (!n.left) return [{ id: n.id, text: n.text, type: "operand" }];
    const own = { id: n.id, text: n.text, type: "operator" }, left = row(n.left, wants), right = row(n.right, wants);
    if (moved.has(n)) return [...left, ...right, own];
    const inside = [...left, own, ...right];
    return wants(n) ? [{ id: `(${n.id}`, text: "(", type: "bracket", of: n.id }, ...inside, { id: `)${n.id}`, text: ")", type: "bracket", of: n.id }] : inside;
  };
  const push = (wants, lifted, keys, say) => frames.push({ row: row(tree, wants), lifted, keys, say });
  const every = () => true;
  push((n) => n.given, null, [], "This is infix: each operator is between its two operands.");
  push(every, null, ["brackets"], "* and / come before + and -, and equal operators go from left to right. The brackets show that order.");
  (function move(n) {
    if (!n.left) return;
    move(n.left);
    move(n.right);
    push(every, n.id, ["lift"], `Take ${n.text} out from between its operands. Find the closing bracket of its own pair.`);
    moved.add(n);
    push(every, null, ["drop"], `${n.text} takes the place of its closing bracket. The opening bracket goes too.`);
  })(tree);
  const answer = row(tree, every).map((t) => t.text).join(" ");
  push(every, null, ["end"], `No brackets are left. In RPN it is ${answer}.`);
  return { all, frames, answer };
}

export const EXAMPLES = { evaluate: "20 4 / 9 7 - *", rpn: "(a + b) * c - d / e", infix: "a b c - * d +" };

// A new expression. Every division in the ones with numbers comes out whole.
export function shuffle(part, random = Math.random) {
  const upTo = (n) => Math.floor(random() * n), any = (from) => from[upTo(from.length)];
  const letters = [..."abcdefg"];
  function node(operators) {
    if (!operators) {
      const value = 1 + upTo(9);
      return part === "evaluate" ? { rpn: String(value), infix: String(value), value } : { ...((l) => ({ rpn: l, infix: l }))(letters.shift()), value };
    }
    const before = upTo(operators), left = node(before), right = node(operators - 1 - before);
    const whole = right.value !== 0 && left.value % right.value === 0 && right.value !== 1;
    const op = part !== "evaluate" ? any("+-*/") : any(whole ? "//*-" : "+-*");
    const wrap = (n, tight) => (n.op && RANK[n.op] < RANK[op] + tight ? `(${n.infix})` : n.infix);
    return { op, value: OPERATORS[op](left.value, right.value), rpn: `${left.rpn} ${right.rpn} ${op}`, infix: `${wrap(left, 0)} ${op} ${wrap(right, 1)}` };
  }
  for (;;) {
    letters.splice(0, letters.length, ..."abcdefg");
    const made = node(part === "evaluate" ? 3 + upTo(2) : 3 + upTo(2));
    if (part !== "evaluate" || Math.abs(made.value) < 200) return made[part === "rpn" ? "infix" : "rpn"];
  }
}
