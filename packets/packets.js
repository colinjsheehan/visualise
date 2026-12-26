// Circuit switching and packet switching, 9618 section 14.2, as lists of frames. No graphics here.
//
// A frame is { packets, held, broken, busy, call, keys, say }.
//   packets  [{ n, data, at, hops, order, state }]. at is a node. state is "waiting", "moving", "arrived", "lost" or "gone".
//            order is its place in the pile at B, once it has arrived.
//   held     the links that make up the circuit          broken   a link that has failed, or null
//   busy     a link with too much traffic, or null       call     what the second call, from C to D, is doing, or null

export const NODES = { A: [-9.6, 3], R1: [-6, 3], R2: [-2.6, 6], R3: [-2.6, 0], R4: [2.6, 6], R5: [2.6, 0], R6: [6, 3], B: [9.6, 3], C: [-2.6, -3.4], D: [2.6, -3.4] };
export const LINKS = ["A-R1", "R1-R2", "R1-R3", "R2-R3", "R2-R4", "R3-R5", "R4-R5", "R4-R6", "R5-R6", "R6-B", "C-R3", "R5-D"];
export const linkOf = (a, b) => LINKS.find((l) => l === `${a}-${b}` || l === `${b}-${a}`);
export const DATA = ["NE", "TW", "OR", "KS"]; // the message is NETWORKS
export const SOURCE = "192.0.2.10", DESTINATION = "198.51.100.7"; // addresses set aside for examples
export const HOPS = 8;

export const RULES = {
  circuit: [
    ["set", "A route from sender to receiver is established before any data is sent."],
    ["held", "It is held for the whole call, with all of its bandwidth."],
    ["same", "All the data takes the same route, so it arrives in order. Nothing has to be reassembled."],
    ["blocked", "Nobody else can use those links, even when no data is being sent."],
    ["end", "The route is released when the call ends."],
  ],
  packet: [
    ["split", "The data is divided into packets of equal size. Each gets a header."],
    ["route", "Each router reads the destination IP address and uses its routing table to choose the next hop."],
    ["own", "Each packet is routed independently, so they can take different routes."],
    ["order", "They can arrive out of order. The receiver uses the packet numbers to reassemble them."],
  ],
  lost: [
    ["hop", "Each router takes 1 off the hop counter."],
    ["zero", "At zero, the packet is discarded, so it can't travel round the network for ever."],
    ["again", "The receiver sees which number is missing and asks for that packet again."],
  ],
  fail: [
    ["cut", "Circuit switching: if a link on the route fails, the call fails."],
    ["round", "Packet switching: the routers send packets another way."],
  ],
};

const pairs = (route) => route.slice(1).map((node, i) => linkOf(route[i], node));
const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);

function recorder(numbered = true) {
  const frames = [], packets = DATA.map((data, i) => ({ n: i + 1, data, at: "A", hops: HOPS, order: null, state: "waiting", numbered }));
  const world = { held: [], broken: null, busy: null, call: null };
  return {
    frames, packets, world,
    push(keys, say) { frames.push({ ...world, held: [...world.held], packets: packets.map((p) => ({ ...p })), keys, say }); },
  };
}

export const CIRCUIT = ["A", "R1", "R3", "R5", "R6", "B"];

function establish(r) {
  r.push([], "A has a message for B: NETWORKS. Before any data moves, a route has to be found.");
  pairs(CIRCUIT).forEach((link, i, all) => {
    r.world.held.push(link);
    r.push(["set"], i < all.length - 1 ? `The link from ${CIRCUIT[i]} to ${CIRCUIT[i + 1]} is free, so it is reserved.` : "The route is complete. The circuit is ready, and only now can data be sent.");
  });
}
// Send the data along the circuit, one piece behind another. stop(t) ends it early.
function stream(r, talk, stop = () => false) {
  for (let t = 1; t < CIRCUIT.length + DATA.length - 1; t++) {
    if (stop(t)) return;
    r.packets.forEach((p, i) => {
      const step = t - i;
      if (step < 1) return;
      p.at = CIRCUIT[Math.min(step, CIRCUIT.length - 1)];
      p.state = p.at === "B" ? "arrived" : "moving";
      if (p.at === "B") p.order ??= i;
    });
    talk(t);
  }
}

export function circuit() {
  const r = recorder(false);
  establish(r);
  stream(r, (t) => {
    if (t === 4) r.world.call = "blocked";
    r.push(t === 4 ? ["blocked"] : t < 3 ? ["held"] : ["same"], t === 1 ? "The data moves along the circuit. There is no address on it, because there is only one way to go."
      : t === 4 ? "C wants to call D. The link from R3 to R5 is reserved, so C has to wait."
      : t < 5 ? "Every piece follows the same links, one behind another."
      : `${DATA[t - 5]} arrives. ${t < 8 ? "The pieces come in the order in which they were sent." : "The message is complete, and it is already in order."}`);
  });
  r.push(["blocked", "held"], "No data is moving now, but the call has not ended. The links are still reserved, and C is still waiting.");
  r.world.held = [];
  r.world.call = "through";
  r.push(["end"], "A ends the call and the links are released. Now C can call D.");
  r.push(["held", "same"], "Good for real-time use, such as a telephone call. The cost is that the links can't be shared.");
  return r.frames;
}

// Where each packet is, from the moment it leaves A. The same node twice means that it queued there.
export const ROUTES = [
  ["A", "R1", "R2", "R4", "R6", "B"],
  ["A", "R1", "R2", "R2", "R2", "R3", "R5", "R6", "B"],
  ["A", "R1", "R3", "R5", "R6", "B"],
  ["A", "R1", "R3", "R5", "R6", "B"],
];

// Move every packet on by one step. starts[i] is when packet i leaves A.
function travel(r, routes, starts, t, arrived) {
  const came = [];
  r.packets.forEach((p, i) => {
    const route = routes[i], step = t - starts[i];
    if (!route || step < 1 || step >= route.length) return;
    if (route[step] !== p.at && route[step - 1][0] === "R") p.hops -= 1; // the router it has just left took 1 off
    p.at = route[step];
    p.state = p.at === "B" ? "arrived" : "moving";
    if (p.at === "B") { p.order = arrived.length; arrived.push(p.n); came.push(p.n); }
  });
  return came;
}

function reassemble(r, arrived) {
  r.packets.forEach((p) => { p.order = p.n - 1; });
  r.push(["order"], `They arrived in the order ${arrived.join(", ")}. B puts them back in the order of their packet numbers.`);
}

const READY = "A has a message for B: NETWORKS. It doesn't set up a route.";
const SPLIT = `The message is divided into four packets. Each header has the source and destination IP addresses and a packet number.`;

export function packet() {
  const r = recorder(), arrived = [], starts = [0, 1, 2, 3];
  r.push([], READY);
  r.push(["split"], SPLIT);
  const talk = {
    1: [["route"], "Packet 1 reaches R1. The router reads the destination IP address and looks in its routing table."],
    2: [["route"], "R1 sends Packet 1 to R2. Packet 2 is right behind it."],
    3: [["own"], "The link from R2 to R4 is getting busy. Packet 2 has to queue at R2."],
    4: [["own"], "Packet 3 takes a different route, through R3, because there is less traffic that way."],
    5: [["order"], "Packet 1 arrives first. Packet 2 is still in the queue."],
    6: [["own", "route"], "R2 sends Packet 2 round the traffic, through R3. Its route is longer than the others."],
    7: [["order"], "Packet 3 arrives before Packet 2."],
    8: [["order"], "Packet 4 arrives. Packet 2 has still not come."],
    9: [["order"], "Packet 2 arrives last. B has all four packets, but in the wrong order."],
  };
  for (let t = 1; t <= 9; t++) {
    travel(r, ROUTES, starts, t, arrived);
    r.world.busy = t >= 3 ? "R2-R4" : null;
    r.world.call = t >= 4 ? "through" : null; // C and D share the links
    r.push(...talk[t]);
  }
  r.world.busy = null;
  reassemble(r, arrived);
  r.push(["own", "order"], "No link was reserved, so C could call D as well. Because packets can be late, this suits real-time use less.");
  return r.frames;
}

export function lost() {
  const r = recorder(), arrived = [], START = 5;
  r.packets.forEach((p) => { p.hops = START; });
  r.push([], `The same message, but the routing tables have a fault. Each packet starts with a hop counter of ${START}.`);
  const straight = ["A", "R1", "R3", "R5", "R6", "B"], loop = ["A", "R1", "R2", "R3", "R2", "R3"];
  const routes = [straight, loop, straight, straight], starts = [0, 1, 2, 3];
  for (let t = 1; t <= 8; t++) {
    const came = travel(r, routes, starts, t, arrived), two = r.packets[1];
    const said = [];
    if (two.at !== "A" && t <= 6) said.push(two.at === "R1" ? "Packet 2 leaves A." : `Packet 2 is at ${two.at}. Its hop counter is ${two.hops}.`);
    if (t === 5) said.push("It has been here before: it is going round in a loop.");
    if (came.length) said.push(`Packet ${came[0]} arrives.`);
    if (t === 7) {
      two.hops = 0;
      two.state = "lost";
      said.unshift("R3 takes the last 1 off, and the hop counter of Packet 2 is zero. The router discards it.");
    }
    if (t === 8) two.state = "gone";
    r.push(t === 7 ? ["hop", "zero"] : t > 1 && t < 7 ? ["hop"] : [], said.join(" ") || "Packet 1 leaves A.");
  }
  r.push(["again"], "B has Packets 1, 3 and 4. Number 2 is missing, so B asks A to send it again.");
  Object.assign(r.packets[1], { at: "A", state: "waiting", hops: START });
  r.push(["again"], "A sends a new copy of Packet 2. By now the fault in the routing table has been put right.");
  for (let t = 1; t <= 5; t++) {
    travel(r, [null, straight], [0, 0], t, arrived);
    r.push(t < 5 ? ["hop"] : ["again"], t < 5 ? `Packet 2 is at ${r.packets[1].at}. Its hop counter is ${r.packets[1].hops}.` : "Packet 2 arrives.");
  }
  r.packets.forEach((p) => { p.order = p.n - 1; });
  r.push(["again", "zero"], "B puts the packets in order. The message is complete, although one packet was lost.");
  return r.frames;
}

export function fail() {
  const r = recorder(false), CUT = "R5-R6";
  establish(r);
  stream(r, () => r.push([], "The data moves along the circuit."), (t) => t === 4);
  r.world.broken = CUT;
  r.push(["cut"], "The link from R5 to R6 fails. The circuit is broken, and the data has nowhere else to go.");
  r.world.held = [];
  r.packets.forEach((p) => { if (p.state === "moving") p.state = "lost"; });
  r.push(["cut"], "The call fails. A would have to set up a new circuit and start again.");
  const s = recorder(), arrived = [];
  s.world.broken = CUT;
  s.push([], "Now the same message with packet switching. The link from R5 to R6 is still down.");
  const routes = [["A", "R1", "R3", "R5", "R4", "R6", "B"], ["A", "R1", "R2", "R4", "R6", "B"], ["A", "R1", "R3", "R5", "R4", "R6", "B"], ["A", "R1", "R2", "R4", "R6", "B"]];
  for (let t = 1; t <= 8; t++) {
    const came = travel(s, routes, [0, 1, 2, 3], t, arrived);
    s.push(["round"], came.length ? `${list(came.map((n) => `Packet ${n}`))} arrive${came.length > 1 ? "" : "s"}.` : t === 3 ? "Packet 1 reaches R5. That router knows that its link to R6 has failed." : t === 4 ? "So R5 sends Packet 1 to R4. The others are on their way too." : "Each router chooses the next hop from the links that still work.");
  }
  s.packets.forEach((p) => { p.order = p.n - 1; });
  s.push(["cut", "round"], "Every packet got through. One broken link ended the circuit, but not the packets.");
  return [...r.frames, ...s.frames];
}
