// Resources for each topic, and what is being taught now. To add one, add a line: [what it is, its address].
// Addresses that start with ../ are our own visualisations. Every link here is public.

const SITE = "https://cs.epsomcollege.edu.my/";

// Topics in lessons now. They are yellow on the map.
export const now = { name: "January 2027", topics: ["linear-search", "binary-search", "insertion-sort", "bubble-sort", "recursion", "unwinding", "dijkstra", "a-star"] };

// Read about it: our study guides.
const guide = (slug, name) => [name, `${SITE}y13/guide/${slug}/`];
export const read = {
  "oop": [guide("classes-and-constructors", "Classes, attributes and constructors"), guide("inheritance-and-polymorphism", "Inheritance and polymorphism")],
  "file-processing": [guide("text-files", "Reading and writing text files")],
  "exceptions": [guide("exception-handling", "Exception handling")],
};

// See it move: our 3D visualisations.
export const watch = {
  "bitmaps": [["Store a bitmap", "../media/#image"]],
  "sound": [["Sample a sound", "../media/#sound"]],
  "gates": [["Inside a half adder", "../logic/#half"]],
  "registers": [["Walk inside the CPU", SITE + "cpu/"]],
  "buses": [["Walk inside the CPU", SITE + "cpu/"]],
  "fetch-execute": [["Walk inside the CPU", SITE + "cpu/"]],
  "assembly": [["Run a program inside the CPU", SITE + "cpu/"]],
  "addressing": [["Run a program inside the CPU", SITE + "cpu/"]],
  "low-level": [["Run a program inside the CPU", SITE + "cpu/"]],
  "adt": [["Stack", "../structures/#stack"], ["Linear queue", "../structures/#linear"], ["Linked list", "../structures/#list"]],
  "circuit-switching": [["Send a message by circuit", "../packets/#circuit"]],
  "packet-switching": [["Send a message by packet", "../packets/#packet"], ["Lose a packet", "../packets/#lost"], ["Break a link", "../packets/#fail"]],
  "pipelining": [["Without a pipeline", "../pipeline/#without"], ["With a pipeline", "../pipeline/#with"], ["A stall", "../pipeline/#stall"], ["An interrupt", "../pipeline/#interrupt"]],
  "adders": [["Half adder", "../logic/#half"], ["Full adder", "../logic/#full"], ["Adders in a chain", "../logic/#chain"]],
  "flip-flops": [["SR from NOR gates", "../logic/#nor"], ["SR from NAND gates", "../logic/#nand"], ["JK flip-flop", "../logic/#jk"]],
  "process-states": [["Running, ready and blocked", "../scheduling/#states"]],
  "scheduling": [["First come first served", "../scheduling/#fcfs"], ["Shortest job first", "../scheduling/#sjf"], ["Shortest remaining time", "../scheduling/#srt"], ["Round robin", "../scheduling/#rr"], ["Compare all four", "../scheduling/#compare"]],
  "virtual-memory": [["Paging", "../paging/#pages"], ["Segmentation", "../paging/#segments"], ["Disk thrashing", "../paging/#thrashing"]],
  "rpn": [["Evaluate RPN", "../rpn/#evaluate"], ["Infix to RPN", "../rpn/#rpn"], ["RPN to infix", "../rpn/#infix"]],
  "dijkstra": [["Dijkstra, step by step", "../path/#dijkstra"], ["Dijkstra and A* across a city", "../path/#compare"]],
  "a-star": [["A*, step by step", "../path/#astar"], ["Dijkstra and A* across a city", "../path/#compare"]],
  "neural-networks": [["Use a trained network", "../network/#use"], ["A deeper network", "../network/#deep"]],
  "machine-learning": [["Watch a network learn", "../network/#learn"]],
  "back-propagation": [["Watch the weights change", "../network/#learn"]],
  "linear-search": [["Linear search, line by line", "../sort/#linear"]],
  "binary-search": [["Binary search, line by line", "../sort/#binary"], ["Binary search by recursion", "../calls/#binary"]],
  "insertion-sort": [["Insertion sort, line by line", "../sort/#insertion"], ["Race it against a bubble sort", "../sort/#race"]],
  "bubble-sort": [["Bubble sort, line by line", "../sort/#bubble"], ["Race it against an insertion sort", "../sort/#race"]],
  "stacks": [["Push and pop", "../structures/#stack"]],
  "queues": [["Linear queue", "../structures/#linear"], ["Circular queue", "../structures/#circular"]],
  "linked-lists": [["Insert and delete", "../structures/#list"]],
  "binary-trees": [["Insert, find and visit", "../structures/#tree"]],
  "big-o": [["Race the two sorts", "../sort/#race"]],
  "recursion": [["A countdown", "../calls/#countdown"], ["Factorial", "../calls/#factorial"], ["Fibonacci", "../calls/#fibonacci"], ["Towers of Hanoi", "../calls/#hanoi"]],
  "unwinding": [["Watch the calls unwind", "../calls/#factorial"], ["No base case", "../calls/#endless"]],
};

// Practise it: short coding exercises.
const kata = (n, name) => [name, `${SITE}kata/#kata-${n}`];
export const practise = {
  "linear-search": [kata(1, "Write a linear search")],
  "binary-search": [kata(2, "Write it with a loop"), kata(3, "Write it with recursion")],
  "bubble-sort": [kata(4, "Write a bubble sort that stops early")],
  "insertion-sort": [kata(5, "Write an insertion sort")],
  "stacks": [kata(6, "Pointer on the top item"), kata(7, "Pointer on the next free space")],
  "queues": [kata(8, "Linear queue"), kata(9, "Circular queue")],
  "linked-lists": [kata(10, "Output a list"), kata(11, "Insert in order"), kata(12, "Delete a node")],
  "binary-trees": [kata(13, "Insert and search"), kata(14, "Recursive traversals")],
  "recursion": [kata(15, "Factorial, sum and reverse")],
  "file-processing": [kata(16, "Read a file into an array"), kata(17, "Write records to a file")],
  "oop": [kata(18, "A class with private attributes"), kata(19, "A subclass that overrides")],
  "adt-from-adt": [kata(20, "Hash table and dictionary")],
};

// Exam questions you can answer and check on our Paper 4 practice page.
const online = ["J_22 (41) Q1", "J_22 (41) Q2", "J_22 (42) Q1", "J_22 (42) Q2", "J_24 (41) Q2", "J_24 (41) Q3", "J_25 (43) Q1", "J_25 (43) Q2", "N_22 (41) Q2", "N_24 (41) Q2", "N_24 (41) Q3"];
export function answerOnline(reference) {
  const [, series, year, paper, question] = reference.match(/^([JN])_(\d\d) \((\d\d)[^)]*\) Q(\d+)/);
  return online.includes(`${series}_${year} (${paper}) Q${question}`) ? `${SITE}p4/?task=${series.toLowerCase()}${year}-${paper}-q${question}` : null;
}

// Our own pages get the topic in their address, so that they can offer a way back to it. See shared/back.js.
const WITH_A_WAY_BACK = /^(\.\.\/|https:\/\/cs\.epsomcollege\.edu\.my\/(kata|p4|cpu)\/)/;
export function from(topic, href) {
  if (!WITH_A_WAY_BACK.test(href)) return href;
  const [page, part] = href.split("#");
  return `${page}${page.includes("?") ? "&" : "?"}topic=${topic}${part ? `#${part}` : ""}`;
}
