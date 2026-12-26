// The maps to search. h is the straight-line distance to the goal, rounded down, and no road is
// shorter than the straight line between its ends, so the heuristic never overestimates.

const map = (places, edges) => ({ nodes: places.map(([name, x, z, h]) => ({ name, x, z, h })), edges, start: 0, goal: places.length - 1 });

const six = () => map(
  [["Start", -7.2, 0, 14], ["A", -3, -3.4, 10], ["B", -1.8, 2.6, 9], ["C", 2.6, -3.2, 5], ["D", 3, 3.2, 5], ["Goal", 7.2, -0.4, 0]],
  [[0, 1, 8], [0, 2, 7], [1, 2, 11], [1, 3, 7], [2, 3, 9], [2, 4, 7], [3, 5, 7], [4, 5, 9]],
);

const fourteen = () => map(
  [["Start", -3.6, 0.2, 13], ["A", -8, -4.8, 19], ["B", -8.4, 1.6, 17], ["C", -6.6, 6.8, 15], ["D", -3.4, -6.4, 16], ["E", -2, 5.4, 10], ["F", -0.2, -2.6, 11],
    ["G", 1.2, -7, 14], ["H", 1.7, 2, 7], ["I", 3.2, 7, 5], ["J", 4.4, -3.6, 9], ["K", 5.8, 1.6, 4], ["L", 8.4, -6.2, 11], ["Goal", 8.6, 5, 0]],
  [[0, 1, 7], [0, 2, 9], [0, 4, 12], [0, 5, 9], [0, 6, 5], [1, 2, 10], [2, 3, 7], [3, 5, 6], [1, 4, 9], [4, 7, 7], [4, 6, 6], [6, 7, 7],
    [6, 8, 6], [5, 8, 7], [5, 9, 8], [8, 9, 9], [6, 10, 8], [7, 10, 6], [8, 11, 5], [10, 11, 6], [10, 12, 7], [11, 13, 5], [9, 13, 9], [12, 13, 14]],
);

// A city of squares. Every square is a node and each move costs 1.
// h is the number of squares across plus the number up or down.
const COLUMNS = 25, ROWS = 13, START = 6 * COLUMNS + 7, GOAL = 6 * COLUMNS + 21;

export function city(walls) {
  const nodes = [], edges = [];
  const row = (i) => Math.floor(i / COLUMNS), column = (i) => i % COLUMNS;
  for (let i = 0; i < COLUMNS * ROWS; i++) {
    nodes.push({ name: i === START ? "Start" : i === GOAL ? "Goal" : `square ${i}`, x: column(i) - (COLUMNS - 1) / 2, z: row(i) - (ROWS - 1) / 2, h: Math.abs(column(i) - column(GOAL)) + Math.abs(row(i) - row(GOAL)) });
    if (walls.has(i)) continue;
    if (column(i) && !walls.has(i - 1)) edges.push([i - 1, i, 1]);
    if (row(i) && !walls.has(i - COLUMNS)) edges.push([i - COLUMNS, i, 1]);
  }
  return { nodes, edges, start: START, goal: GOAL, walls, squares: true };
}

function reachable({ nodes, edges, start, goal }) {
  const next = nodes.map(() => []);
  for (const [a, b] of edges) { next[a].push(b); next[b].push(a); }
  const seen = new Set([start]);
  for (const i of seen) next[i].forEach((k) => seen.add(k)); // a Set visits what is added while it is being read
  return seen.has(goal);
}

export function newCity(random = Math.random) {
  for (;;) {
    const walls = new Set();
    for (let i = 0; i < COLUMNS * ROWS; i++) if (i !== START && i !== GOAL && random() < 0.27) walls.add(i);
    const made = city(walls);
    if (reachable(made)) return made;
  }
}

export const MAPS = {
  six: { name: "6 nodes", make: six },
  fourteen: { name: "14 nodes", make: fourteen },
  city: { name: "City of squares", make: newCity, compareOnly: true },
};
