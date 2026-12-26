// Dijkstra's algorithm and A*, as lists of frames. No graphics.
//
// A graph is { nodes: [{ name, x, z, h }], edges: [[a, b, weight]], start, goal }.
// h is the heuristic: an estimate of the cost from that node to the goal.
//
// A frame: { step, say, current, checking, distance, from, visited, rows, path, stopped }
//   step      which steps of the method have just been carried out
//   checking  [from, to] while one edge is being checked
//   distance  the cost from the start to each node so far (Infinity: no route found yet)
//   from      the node each route arrived from,  visited  nodes in the order they were finished with
//   history   every distance written beside each node, so replaced ones can be crossed out
//   rows      the A* table: { from, to, g: [weights], h, f, replaced }

export const METHOD = {
  dijkstra: [
    "Write 0 beside the start node and infinity beside every other node.",
    "Mark every node unvisited. The start node is the current node.",
    "For each unvisited neighbour of the current node, add the weight of the edge to the current node's distance.",
    "If the total is smaller than the distance at the neighbour, cross the old one out and write the new one.",
    "Mark the current node visited. It is never checked again.",
    "Make the unvisited node with the smallest distance the current node.",
    "Repeat from step 3 until every node has been visited.",
  ],
  astar: [
    "Write the start node in the table with g of 0, its heuristic, and f equal to that heuristic.",
    "Take the node with the smallest f that has not been expanded yet. That is the current node.",
    "For each neighbour, add the edge weight to the current node's g.",
    "Write a row for that neighbour: where it came from, the node reached, g, h and f = g + h.",
    "If a later row reaches a node more cheaply, it replaces the earlier one.",
    "Repeat from step 2 until the goal has the smallest f.",
    "Write out the path, by following back the node each row came from.",
  ],
};

export function neighbours({ nodes, edges }) {
  const out = nodes.map(() => []);
  for (const [a, b, weight] of edges) { out[a].push([b, weight]); out[b].push([a, weight]); }
  return out;
}

// "3 + 4 + 2", from the start to a node.
function weightsTo(node, from, distance) {
  const out = [];
  for (; from[node] !== null; node = from[node]) out.unshift(distance[node] - distance[from[node]]);
  return out;
}
export function routeTo(node, from) {
  const out = [node];
  while (from[out[0]] !== null) out.unshift(from[out[0]]);
  return out;
}

// astar: use the heuristic. stopAtGoal: Dijkstra's algorithm normally finds every distance;
// when it races A* it stops as soon as the goal is visited.
export function search(graph, { astar = false, stopAtGoal = astar } = {}) {
  const { nodes, start, goal } = graph, next = neighbours(graph), name = (i) => nodes[i].name;
  const h = (i) => (astar ? nodes[i].h : 0);
  const frames = [];
  let now = {
    current: null, distance: nodes.map(() => Infinity), from: nodes.map(() => null), history: nodes.map(() => []), visited: [], rows: [], path: null, stopped: false,
  };
  const add = (step, say, changes = {}) => frames.push((now = { ...now, checking: null, ...changes, step, say }));
  const put = (list, i, value) => list.map((old, k) => (k === i ? value : old));

  add(astar ? [1] : [1, 2], astar ? `${name(start)} goes in the table with g of 0, so f is just its heuristic, ${h(start)}.` : `Write 0 beside ${name(start)} and infinity beside every other node. Infinity means no route found yet.`, {
    distance: put(now.distance, start, 0), history: put(now.history, start, [0]), current: astar ? null : start,
    rows: astar ? [{ from: start, to: start, g: [0], h: h(start), f: h(start), replaced: false }] : [],
  });

  const waiting = () => nodes.map((_, i) => i).filter((i) => now.distance[i] < Infinity && !now.visited.includes(i));
  const total = (i) => now.distance[i] + h(i);
  // The smallest total. On a tie A* takes the node that looks nearer the goal.
  const choose = () => waiting().sort((a, b) => total(a) - total(b) || h(a) - h(b) || a - b);

  for (;;) {
    const [current, second] = choose();
    if (current === undefined) break;
    if (astar) {
      const tie = second !== undefined && total(second) === total(current) ? ` ${name(second)} ties with it, but has a larger h.` : "";
      add(current === goal ? [2, 6] : [2], current === goal ? `${name(goal)} now has the smallest f, ${total(goal)}, so the search stops.` : `${name(current)} has the smallest f, ${total(current)}, so it is the current node.${h(second ?? current) > h(current) ? tie : ""}`, { current, visited: [...now.visited, current] });
    }
    if (astar && current === goal) break;
    for (const [to, weight] of next[current]) {
      if (now.visited.includes(to)) continue;
      const old = now.distance[to], sum = now.distance[current] + weight, better = sum < old;
      const changes = { checking: [current, to] };
      if (better) {
        Object.assign(changes, { distance: put(now.distance, to, sum), from: put(now.from, to, current), history: put(now.history, to, [...now.history[to], sum]) });
        const g = weightsTo(to, changes.from, changes.distance);
        if (astar) changes.rows = [...now.rows.map((r) => (r.to === to ? { ...r, replaced: true } : r)), { from: current, to, g, h: h(to), f: sum + h(to), replaced: false }];
      }
      const sumText = `${now.distance[current]} + ${weight} = ${sum}`;
      if (astar) {
        add(better ? (old === Infinity ? [3, 4] : [3, 4, 5]) : [3], `From ${name(current)} to ${name(to)}: g is ${sumText}. ${better ? `${old === Infinity ? "" : `That beats ${old}. `}With h of ${h(to)}, f is ${sum + h(to)}.` : `${name(to)} already has ${old}, so nothing changes.`}`, changes);
      } else {
        add(better ? [3, 4] : [3], `From ${name(current)} to ${name(to)}: ${sumText}. ${better ? (old === Infinity ? `Write ${sum} beside ${name(to)}.` : `That is smaller than ${old}, so cross it out and write ${sum}.`) : `That is not smaller than ${old}, so nothing changes.`}`, changes);
      }
    }
    if (!astar) {
      const visited = [...now.visited, current];
      now = { ...now, visited };
      const [then] = choose(), end = then === undefined || (stopAtGoal && current === goal);
      add(end ? [5, 7] : [5, 6], end ? (stopAtGoal && then !== undefined ? `${name(goal)} is visited, so the search can stop.` : `${name(current)} is visited. Every node has now been visited.`) : `${name(current)} is visited. ${name(then)} has the smallest distance of the unvisited nodes, ${now.distance[then]}, so it is next.`, { current: end ? null : then });
      if (end) break;
    }
  }

  if (now.distance[goal] === Infinity || (astar && !now.visited.includes(goal))) add([7], `There is no route from ${name(start)} to ${name(goal)}.`, { current: null, stopped: true });
  else {
    const path = routeTo(goal, now.from);
    add([7], `The shortest route is ${path.map(name).join(", ")}, with a total ${astar ? "cost" : "distance"} of ${now.distance[goal]}.`, { path, current: null, stopped: true });
  }
  return frames;
}

// For the comparison: the state each time one more node is finished with, then the route.
export function beats(frames) {
  const out = frames.filter((f, i) => i > 0 && f.visited.length > frames[i - 1].visited.length);
  return [frames[0], ...out, frames.at(-1)];
}
