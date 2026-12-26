// Five abstract data types for 9618 section 19.1, each held in an array. No graphics.
//
// Every operation is a function that takes the state before it and gives a list of frames.
// A frame: { keys, say, state, now, output, result }
//   keys    the lines of code just carried out (each row of code below has a key)
//   state   the arrays and pointers
//   now     what the operation is working on: { current, previous, arriving, leaving }
//   output  what has been written to the screen by this operation
//   result  what a function has returned

const code = (rows) => rows.map(([key, pseudocode, python]) => ({ key, pseudocode, python }));
const quote = (text) => `"${text}"`;

export const SIZE = 6, NODES = 9;

// Collects the frames of one operation. state and now carry on from frame to frame.
function record(before, say) {
  let last = { keys: ["main"], say, state: before, now: {}, output: [], result: null };
  const frames = [last];
  return {
    frames,
    get state() { return last.state; },
    get output() { return last.output; },
    step(keys, text, { state, now, ...rest } = {}) {
      frames.push((last = { ...last, ...rest, keys, say: text, state: { ...last.state, ...state }, now: { ...last.now, ...now } }));
    },
  };
}

const put = (list, index, value) => list.map((old, i) => (i === index ? value : old));
const change = (nodes, index, fields) => put(nodes, index, { ...nodes[index], ...fields });

// ---- Stack: TopPointer is the index of the top item ----

const stack = {
  name: "Stack", values: "letters",
  empty: { cells: Array(SIZE).fill(null), top: -1 },
  script: [["push", "A"], ["push", "B"], ["push", "C"], ["pop"], ["peek"], ["push", "D"]],
  pointers: (s) => [["TopPointer", s.top]],
  setup: code([
    ["", "DECLARE Stack : ARRAY[0:5] OF STRING", 'Stack = [""] * 6'],
    ["", "DECLARE TopPointer : INTEGER"],
    ["", "TopPointer ← -1", "TopPointer = -1"],
  ]),
  operations: {
    push: {
      name: "Push", takes: true,
      call: { pseudocode: (v) => `CALL Push(${quote(v)})`, python: (v) => `Push(${quote(v)})` },
      code: code([
        ["", "PROCEDURE Push(Item : STRING)", "def Push(Item):"],
        ["", null, "    global TopPointer"],
        ["test", "   IF TopPointer = 5 THEN", "    if TopPointer == 5:"],
        ["full", '      OUTPUT "Stack full"', '        print("Stack full")'],
        ["", "   ELSE", "    else:"],
        ["move", "      TopPointer ← TopPointer + 1", "        TopPointer = TopPointer + 1"],
        ["store", "      Stack[TopPointer] ← Item", "        Stack[TopPointer] = Item"],
        ["", "   ENDIF"],
        ["", "ENDPROCEDURE"],
      ]),
      run(before, value, id) {
        const item = { id, text: value }, r = record(before, `Push ${value}. A new item can only go on the top.`);
        r.frames[0].now = { arriving: item };
        const { top } = before;
        r.step(["test"], top === SIZE - 1 ? "TopPointer is 5, the last index, so there is no space." : `TopPointer is ${top}, not 5, so there is space.`, { now: { arriving: item } });
        if (top === SIZE - 1) {
          r.step(["full"], `The stack is full, so ${value} is not added. Trying to push onto a full stack is called overflow.`, { output: ["Stack full"], now: { arriving: null } });
        } else {
          r.step(["move"], `First TopPointer moves up, from ${top} to ${top + 1}.`, { state: { top: top + 1 } });
          r.step(["store"], `Then ${value} is stored at index ${top + 1}.`, { state: { cells: put(before.cells, top + 1, item) }, now: { arriving: null } });
        }
        return r.frames;
      },
    },
    pop: {
      name: "Pop",
      call: { pseudocode: () => "Removed ← Pop()", python: () => "Removed = Pop()" },
      code: code([
        ["", "FUNCTION Pop() RETURNS STRING", "def Pop():"],
        ["", null, "    global TopPointer"],
        ["", "   DECLARE Item : STRING"],
        ["test", "   IF TopPointer = -1 THEN", "    if TopPointer == -1:"],
        ["empty", '      OUTPUT "Stack empty"', '        print("Stack empty")'],
        ["empty", '      RETURN ""', '        return ""'],
        ["", "   ENDIF"],
        ["take", "   Item ← Stack[TopPointer]", "    Item = Stack[TopPointer]"],
        ["move", "   TopPointer ← TopPointer - 1", "    TopPointer = TopPointer - 1"],
        ["return", "   RETURN Item", "    return Item"],
        ["", "ENDFUNCTION"],
      ]),
      run(before) {
        const { top, cells } = before, r = record(before, "Pop. Only the top item can come off.");
        if (top === -1) {
          r.step(["test"], "TopPointer is -1, so there is nothing in the stack.");
          r.step(["empty"], "The stack is empty, so there is nothing to return. Trying to pop from an empty stack is called underflow.", { output: ["Stack empty"], result: "" });
          return r.frames;
        }
        const item = cells[top];
        r.step(["test"], `TopPointer is ${top}, not -1, so there is an item to take.`);
        r.step(["take"], `First ${item.text} is read from index ${top}.`, { now: { leaving: { ...item, from: top } } });
        r.step(["move"], `Then TopPointer moves down, from ${top} to ${top - 1}. ${item.text} is still in the array, but it is no longer in the stack.`, { state: { top: top - 1 } });
        r.step(["return"], `Pop returns ${item.text}.`, { result: item.text });
        return r.frames;
      },
    },
    peek: {
      name: "Peek",
      call: { pseudocode: () => "Top ← Peek()", python: () => "Top = Peek()" },
      code: code([
        ["", "FUNCTION Peek() RETURNS STRING", "def Peek():"],
        ["test", "   IF TopPointer = -1 THEN", "    if TopPointer == -1:"],
        ["empty", '      RETURN ""', '        return ""'],
        ["", "   ENDIF"],
        ["return", "   RETURN Stack[TopPointer]", "    return Stack[TopPointer]"],
        ["", "ENDFUNCTION"],
      ]),
      run(before) {
        const { top, cells } = before, r = record(before, "Peek. It looks at the top item without removing it.");
        if (top === -1) {
          r.step(["test"], "TopPointer is -1, so there is nothing in the stack.");
          r.step(["empty"], "Peek returns an empty string.", { result: "" });
          return r.frames;
        }
        r.step(["test"], `TopPointer is ${top}, not -1, so there is an item to look at.`);
        r.step(["return"], `Peek returns ${cells[top].text}. TopPointer has not moved, so ${cells[top].text} is still in the stack.`, { now: { leaving: { ...cells[top], from: top } }, result: cells[top].text });
        return r.frames;
      },
    },
  },
};

// ---- Linear queue: HeadPointer is the first item, TailPointer is the next free space ----

const linear = {
  name: "Linear queue", values: "letters",
  empty: { cells: Array(SIZE).fill(null), head: -1, tail: 0 },
  script: [["enqueue", "A"], ["enqueue", "B"], ["enqueue", "C"], ["dequeue"], ["enqueue", "D"], ["enqueue", "E"], ["enqueue", "F"], ["dequeue"], ["enqueue", "G"]],
  pointers: (s) => [["HeadPointer", s.head], ["TailPointer", s.tail]],
  setup: code([
    ["", "DECLARE Queue : ARRAY[0:5] OF STRING", 'Queue = [""] * 6'],
    ["", "DECLARE HeadPointer : INTEGER"],
    ["", "DECLARE TailPointer : INTEGER"],
    ["", "HeadPointer ← -1", "HeadPointer = -1"],
    ["", "TailPointer ← 0", "TailPointer = 0"],
  ]),
  operations: {
    enqueue: {
      name: "Enqueue", takes: true,
      call: { pseudocode: (v) => `CALL Enqueue(${quote(v)})`, python: (v) => `Enqueue(${quote(v)})` },
      code: code([
        ["", "PROCEDURE Enqueue(Item : STRING)", "def Enqueue(Item):"],
        ["", null, "    global HeadPointer, TailPointer"],
        ["test", "   IF TailPointer = 6 THEN", "    if TailPointer == 6:"],
        ["full", '      OUTPUT "Queue full"', '        print("Queue full")'],
        ["", "   ELSE", "    else:"],
        ["store", "      Queue[TailPointer] ← Item", "        Queue[TailPointer] = Item"],
        ["move", "      TailPointer ← TailPointer + 1", "        TailPointer = TailPointer + 1"],
        ["first", "      IF HeadPointer = -1 THEN", "        if HeadPointer == -1:"],
        ["head", "         HeadPointer ← 0", "            HeadPointer = 0"],
        ["", "      ENDIF"],
        ["", "   ENDIF"],
        ["", "ENDPROCEDURE"],
      ]),
      run(before, value, id) {
        const item = { id, text: value }, { head, tail } = before, r = record(before, `Enqueue ${value}. A new item joins at the back.`);
        r.frames[0].now = { arriving: item };
        if (tail === SIZE) {
          r.step(["test"], "TailPointer is 6, past the last index.", { now: { arriving: item } });
          const left = Math.max(head, 0);
          r.step(["full"], `The queue is full, so ${value} is not added. ${left ? `${left === 1 ? "One space is" : `${left} spaces are`} free at the front, but a linear queue can't go back to use ${left === 1 ? "it" : "them"}.` : "Every space is in use."}`, { output: ["Queue full"], now: { arriving: null } });
          return r.frames;
        }
        r.step(["test"], `TailPointer is ${tail}, not 6, so there is space.`, { now: { arriving: item } });
        r.step(["store"], `First ${value} is stored at index ${tail}, where TailPointer is.`, { state: { cells: put(before.cells, tail, item) }, now: { arriving: null } });
        r.step(["move"], `Then TailPointer moves on to ${tail + 1}${tail + 1 === SIZE ? ", past the end of the array" : ", the next free space"}.`, { state: { tail: tail + 1 } });
        if (head === -1) r.step(["first", "head"], `HeadPointer is -1, so ${value} is the first item ever added. HeadPointer becomes 0.`, { state: { head: 0 } });
        else r.step(["first"], `HeadPointer is ${head}, not -1, so it stays where it is.`);
        return r.frames;
      },
    },
    dequeue: {
      name: "Dequeue",
      call: { pseudocode: () => "Removed ← Dequeue()", python: () => "Removed = Dequeue()" },
      code: code([
        ["", "FUNCTION Dequeue() RETURNS STRING", "def Dequeue():"],
        ["", null, "    global HeadPointer"],
        ["", "   DECLARE Item : STRING"],
        ["test", "   IF HeadPointer = -1 OR HeadPointer = TailPointer THEN", "    if HeadPointer == -1 or HeadPointer == TailPointer:"],
        ["empty", '      OUTPUT "Queue empty"', '        print("Queue empty")'],
        ["empty", '      RETURN "Empty"', '        return "Empty"'],
        ["", "   ENDIF"],
        ["take", "   Item ← Queue[HeadPointer]", "    Item = Queue[HeadPointer]"],
        ["move", "   HeadPointer ← HeadPointer + 1", "    HeadPointer = HeadPointer + 1"],
        ["return", "   RETURN Item", "    return Item"],
        ["", "ENDFUNCTION"],
      ]),
      run(before) {
        const { cells, head, tail } = before, r = record(before, "Dequeue. The item that has waited longest leaves first.");
        if (head === -1 || head === tail) {
          r.step(["test"], head === -1 ? "HeadPointer is -1, so nothing has been added yet." : `HeadPointer and TailPointer are both ${head}, so everything added has already left.`);
          r.step(["empty"], "The queue is empty, so there is no item to return.", { output: ["Queue empty"], result: "Empty" });
          return r.frames;
        }
        const item = cells[head];
        r.step(["test"], `HeadPointer is ${head} and TailPointer is ${tail}, so there is an item to take.`);
        r.step(["take"], `First ${item.text} is read from index ${head}.`, { now: { leaving: { ...item, from: head } } });
        r.step(["move"], `Then HeadPointer moves on to ${head + 1}. ${item.text} is still in the array, but it is no longer in the queue.`, { state: { head: head + 1 } });
        r.step(["return"], `Dequeue returns ${item.text}.`, { result: item.text });
        return r.frames;
      },
    },
  },
};

// ---- Circular queue: both pointers go back to 0 after the last index ----

const circular = {
  name: "Circular queue", values: "letters",
  empty: { cells: Array(SIZE).fill(null), head: 0, tail: 0, count: 0 },
  script: [["enqueue", "A"], ["enqueue", "B"], ["enqueue", "C"], ["dequeue"], ["enqueue", "D"], ["enqueue", "E"], ["enqueue", "F"], ["dequeue"], ["enqueue", "G"], ["enqueue", "H"], ["enqueue", "I"]],
  pointers: (s) => [["HeadPointer", s.head], ["TailPointer", s.tail], ["NumberItems", s.count]],
  setup: code([
    ["", "DECLARE Queue : ARRAY[0:5] OF STRING", 'Queue = [""] * 6'],
    ["", "DECLARE HeadPointer : INTEGER"],
    ["", "DECLARE TailPointer : INTEGER"],
    ["", "DECLARE NumberItems : INTEGER"],
    ["", "HeadPointer ← 0", "HeadPointer = 0"],
    ["", "TailPointer ← 0", "TailPointer = 0"],
    ["", "NumberItems ← 0", "NumberItems = 0"],
  ]),
  operations: {
    enqueue: {
      name: "Enqueue", takes: true,
      call: { pseudocode: (v) => `Added ← Enqueue(${quote(v)})`, python: (v) => `Added = Enqueue(${quote(v)})` },
      code: code([
        ["", "FUNCTION Enqueue(Item : STRING) RETURNS BOOLEAN", "def Enqueue(Item):"],
        ["", null, "    global TailPointer, NumberItems"],
        ["test", "   IF NumberItems = 6 THEN", "    if NumberItems == 6:"],
        ["full", "      RETURN FALSE", "        return False"],
        ["", "   ENDIF"],
        ["store", "   Queue[TailPointer] ← Item", "    Queue[TailPointer] = Item"],
        ["move", "   TailPointer ← (TailPointer + 1) MOD 6", "    TailPointer = (TailPointer + 1) % 6"],
        ["count", "   NumberItems ← NumberItems + 1", "    NumberItems = NumberItems + 1"],
        ["count", "   RETURN TRUE", "    return True"],
        ["", "ENDFUNCTION"],
      ]),
      run(before, value, id) {
        const item = { id, text: value }, { tail, count, head } = before, r = record(before, `Enqueue ${value}. A new item joins at the back.`);
        r.frames[0].now = { arriving: item };
        if (count === SIZE) {
          r.step(["test"], `NumberItems is 6. Both pointers are ${head}, but that happens in an empty queue too. Only the count can tell.`, { now: { arriving: item } });
          r.step(["full"], `The queue is full, so ${value} is not added. Enqueue returns FALSE.`, { now: { arriving: null }, result: false });
          return r.frames;
        }
        const next = (tail + 1) % SIZE, old = before.cells[tail];
        r.step(["test"], `NumberItems is ${count}, not 6, so there is space.`, { now: { arriving: item } });
        r.step(["store"], `${value} is stored at index ${tail}, where TailPointer is.${old ? ` That space was free because ${old.text} had left.` : ""}`, { state: { cells: put(before.cells, tail, item) }, now: { arriving: null } });
        r.step(["move"], next ? `TailPointer moves on. (${tail} + 1) MOD 6 is ${next}.` : "TailPointer was on the last index. (5 + 1) MOD 6 is 0, so it goes back to the start.", { state: { tail: next } });
        r.step(["count"], `NumberItems goes up to ${count + 1}, and Enqueue returns TRUE.`, { state: { count: count + 1 }, result: true });
        return r.frames;
      },
    },
    dequeue: {
      name: "Dequeue",
      call: { pseudocode: () => "Removed ← Dequeue()", python: () => "Removed = Dequeue()" },
      code: code([
        ["", "FUNCTION Dequeue() RETURNS STRING", "def Dequeue():"],
        ["", null, "    global HeadPointer, NumberItems"],
        ["", "   DECLARE Item : STRING"],
        ["test", "   IF NumberItems = 0 THEN", "    if NumberItems == 0:"],
        ["empty", '      RETURN "Empty"', '        return "Empty"'],
        ["", "   ENDIF"],
        ["take", "   Item ← Queue[HeadPointer]", "    Item = Queue[HeadPointer]"],
        ["move", "   HeadPointer ← (HeadPointer + 1) MOD 6", "    HeadPointer = (HeadPointer + 1) % 6"],
        ["count", "   NumberItems ← NumberItems - 1", "    NumberItems = NumberItems - 1"],
        ["count", "   RETURN Item", "    return Item"],
        ["", "ENDFUNCTION"],
      ]),
      run(before) {
        const { cells, head, count } = before, r = record(before, "Dequeue. The item that has waited longest leaves first.");
        if (count === 0) {
          r.step(["test"], "NumberItems is 0, so there is nothing in the queue.");
          r.step(["empty"], "The queue is empty, so there is no item to return.", { result: "Empty" });
          return r.frames;
        }
        const item = cells[head], next = (head + 1) % SIZE;
        r.step(["test"], `NumberItems is ${count}, not 0, so there is an item to take.`);
        r.step(["take"], `${item.text} is read from index ${head}, where HeadPointer is.`, { now: { leaving: { ...item, from: head } } });
        r.step(["move"], next ? `HeadPointer moves on. (${head} + 1) MOD 6 is ${next}.` : "HeadPointer was on the last index. (5 + 1) MOD 6 is 0, so it goes back to the start.", { state: { head: next } });
        r.step(["count"], `NumberItems goes down to ${count - 1}, and Dequeue returns ${item.text}. Its space can be used again.`, { state: { count: count - 1 }, result: item.text });
        return r.frames;
      },
    },
  },
};

// ---- Linked list: the unused nodes are kept in a list of their own ----

const chain = (nodes, from) => { const seen = []; for (let i = from; i !== -1; i = nodes[i].pointer) seen.push(i); return seen; };
const CLASS = [["", "TYPE Node", "class Node:"]];

const list = {
  name: "Linked list", values: "numbers", example: [31, 57, 8, 24], suggestions: [40, 15, 63, 72, 19, 86, 5],
  empty: { nodes: Array.from({ length: SIZE }, (_, i) => ({ data: null, pointer: i === SIZE - 1 ? -1 : i + 1 })), start: -1, free: 0 },
  script: [["delete", 57], ["add", 40], ["find", 31], ["output"]],
  fill: "add",
  pointers: (s, now) => [["StartPointer", s.start], ["FreePointer", s.free], ["Current", now.current], ["Previous", now.previous]],
  setup: code([
    ...CLASS,
    ["", null, "    def __init__(self):"],
    ["", "   DECLARE Data : INTEGER", "        self.Data = 0"],
    ["", "   DECLARE Pointer : INTEGER", "        self.Pointer = -1"],
    ["", "ENDTYPE"],
    ["", "DECLARE List : ARRAY[0:5] OF Node", "List = [Node() for Index in range(6)]"],
    ["", "DECLARE StartPointer, FreePointer : INTEGER"],
    ["", "FOR Index ← 0 TO 4", "for Index in range(5):"],
    ["", "   List[Index].Pointer ← Index + 1", "    List[Index].Pointer = Index + 1"],
    ["", "NEXT Index"],
    ["", "List[5].Pointer ← -1", "List[5].Pointer = -1"],
    ["", "StartPointer ← -1", "StartPointer = -1"],
    ["", "FreePointer ← 0", "FreePointer = 0"],
  ]),
  operations: {
    add: {
      name: "Add", takes: true,
      call: { pseudocode: (v) => `CALL AddNode(${v})`, python: (v) => `AddNode(${v})` },
      code: code([
        ["", "PROCEDURE AddNode(NewData : INTEGER)", "def AddNode(NewData):"],
        ["", null, "    global StartPointer, FreePointer"],
        ["", "   DECLARE NewNode : INTEGER"],
        ["test", "   IF FreePointer = -1 THEN", "    if FreePointer == -1:"],
        ["full", '      OUTPUT "The list is full"', '        print("The list is full")'],
        ["", "   ELSE", "    else:"],
        ["new", "      NewNode ← FreePointer", "        NewNode = FreePointer"],
        ["free", "      FreePointer ← List[NewNode].Pointer", "        FreePointer = List[NewNode].Pointer"],
        ["data", "      List[NewNode].Data ← NewData", "        List[NewNode].Data = NewData"],
        ["link", "      List[NewNode].Pointer ← StartPointer", "        List[NewNode].Pointer = StartPointer"],
        ["start", "      StartPointer ← NewNode", "        StartPointer = NewNode"],
        ["", "   ENDIF"],
        ["", "ENDPROCEDURE"],
      ]),
      run(before, value) {
        const { nodes, start, free } = before, r = record(before, `Add ${value} at the front of the list.`);
        if (free === -1) {
          r.step(["test"], "FreePointer is -1, so there are no unused nodes.");
          r.step(["full"], `The list is full, so ${value} is not added.`, { output: ["The list is full"] });
          return r.frames;
        }
        const next = nodes[free].pointer;
        r.step(["test"], `FreePointer is ${free}, not -1, so there is an unused node.`);
        r.step(["new"], `The new node will be node ${free}, the first one in the free list.`, { now: { fresh: free } });
        r.step(["free"], `FreePointer moves on to ${next}${next === -1 ? ", because that was the last unused node" : ""}. This has to happen before node ${free}'s pointer is changed, or the rest of the free list is lost.`, { state: { free: next } });
        r.step(["data"], `${value} goes into node ${free}.`, { state: { nodes: change(nodes, free, { data: value }) } });
        r.step(["link"], start === -1 ? `Node ${free}'s pointer becomes -1, because there is no node after it.` : `Node ${free}'s pointer becomes ${start}, so it points to the old front of the list.`, { state: { nodes: change(nodes, free, { data: value, pointer: start }) } });
        r.step(["start"], `StartPointer becomes ${free}. ${value} is now at the front, and no other data has moved.`, { state: { start: free } });
        return r.frames;
      },
    },
    delete: {
      name: "Delete", takes: true,
      call: { pseudocode: (v) => `CALL DeleteNode(${v})`, python: (v) => `DeleteNode(${v})` },
      code: code([
        ["", "PROCEDURE DeleteNode(Item : INTEGER)", "def DeleteNode(Item):"],
        ["", null, "    global StartPointer, FreePointer"],
        ["", "   DECLARE Current, Previous : INTEGER"],
        ["", "   DECLARE Found : BOOLEAN"],
        ["begin", "   Current ← StartPointer", "    Current = StartPointer"],
        ["begin", "   Previous ← -1", "    Previous = -1"],
        ["begin", "   Found ← FALSE", "    Found = False"],
        ["loop", "   WHILE Current <> -1 AND Found = FALSE", "    while Current != -1 and Found == False:"],
        ["compare", "      IF List[Current].Data = Item THEN", "        if List[Current].Data == Item:"],
        ["found", "         Found ← TRUE", "            Found = True"],
        ["", "      ELSE", "        else:"],
        ["next", "         Previous ← Current", "            Previous = Current"],
        ["next", "         Current ← List[Current].Pointer", "            Current = List[Current].Pointer"],
        ["", "      ENDIF"],
        ["", "   ENDWHILE"],
        ["check", "   IF Found = FALSE THEN", "    if Found == False:"],
        ["missing", '      OUTPUT "Item not found"', '        print("Item not found")'],
        ["", "   ELSE", "    else:"],
        ["first", "      IF Previous = -1 THEN", "        if Previous == -1:"],
        ["front", "         StartPointer ← List[Current].Pointer", "            StartPointer = List[Current].Pointer"],
        ["", "      ELSE", "        else:"],
        ["skip", "         List[Previous].Pointer ← List[Current].Pointer", "            List[Previous].Pointer = List[Current].Pointer"],
        ["", "      ENDIF"],
        ["back", "      List[Current].Pointer ← FreePointer", "        List[Current].Pointer = FreePointer"],
        ["free", "      FreePointer ← Current", "        FreePointer = Current"],
        ["", "   ENDIF"],
        ["", "ENDPROCEDURE"],
      ]),
      run(before, value) {
        const { nodes, start, free } = before, r = record(before, `Delete ${value}. First it has to be found.`);
        let current = start, previous = -1;
        r.step(["begin"], start === -1 ? "Current starts at StartPointer, which is -1. The list is empty." : `Current starts at StartPointer, which is ${start}. There is no node before it, so Previous is -1.`, { now: { current, previous } });
        while (current !== -1 && nodes[current].data !== value) {
          previous = current;
          current = nodes[current].pointer;
          r.step(["loop", "compare", "next"], `${nodes[previous].data} is not ${value}. Previous becomes ${previous}, and Current follows the pointer to ${current}.`, { now: { current, previous } });
        }
        if (current === -1) {
          r.step(["loop", "check", "missing"], `Current is -1, so the end of the list has been reached. ${value} is not in the list.`, { output: ["Item not found"] });
          return r.frames;
        }
        const after = nodes[current].pointer;
        r.step(["loop", "compare", "found"], `Node ${current} holds ${value}, so it has been found.`);
        let left = nodes;
        if (previous === -1) r.step(["check", "first", "front"], `Previous is -1, so this is the first node. StartPointer takes its pointer, ${after}.`, { state: { start: after } });
        else {
          left = change(nodes, previous, { pointer: after });
          r.step(["check", "first", "skip"], `Node ${previous}'s pointer becomes ${after}, so the list now skips node ${current}.`, { state: { nodes: left } });
        }
        r.step(["back"], `Node ${current} goes on the front of the free list. Its pointer becomes ${free}, the old FreePointer.`, { state: { nodes: change(left, current, { pointer: free }) } });
        r.step(["free"], `FreePointer becomes ${current}. The node still holds ${value}, but nothing in the list points to it.`, { state: { free: current } });
        return r.frames;
      },
    },
    find: {
      name: "Find", takes: true,
      call: { pseudocode: (v) => `Position ← FindNode(${v})`, python: (v) => `Position = FindNode(${v})` },
      code: code([
        ["", "FUNCTION FindNode(Item : INTEGER) RETURNS INTEGER", "def FindNode(Item):"],
        ["", "   DECLARE Current : INTEGER"],
        ["begin", "   Current ← StartPointer", "    Current = StartPointer"],
        ["loop", "   WHILE Current <> -1", "    while Current != -1:"],
        ["compare", "      IF List[Current].Data = Item THEN", "        if List[Current].Data == Item:"],
        ["found", "         RETURN Current", "            return Current"],
        ["", "      ENDIF"],
        ["next", "      Current ← List[Current].Pointer", "        Current = List[Current].Pointer"],
        ["", "   ENDWHILE"],
        ["missing", "   RETURN -1", "    return -1"],
        ["", "ENDFUNCTION"],
      ]),
      run(before, value) {
        const { nodes, start } = before, r = record(before, `Find ${value}. The only way in is through StartPointer.`);
        let current = start;
        r.step(["begin"], `Current starts at StartPointer, which is ${start}.`, { now: { current } });
        while (current !== -1 && nodes[current].data !== value) {
          const from = current;
          current = nodes[current].pointer;
          r.step(["loop", "compare", "next"], `${nodes[from].data} is not ${value}, so Current follows the pointer to ${current}.`, { now: { current } });
        }
        if (current === -1) r.step(["loop", "missing"], `Current is -1, so the end of the list has been reached. ${value} is not in the list, and FindNode returns -1.`, { result: -1 });
        else r.step(["loop", "compare", "found"], `Node ${current} holds ${value}. FindNode returns ${current}, the index.`, { result: current });
        return r.frames;
      },
    },
    output: {
      name: "Output all",
      call: { pseudocode: () => "CALL OutputList()", python: () => "OutputList()" },
      code: code([
        ["", "PROCEDURE OutputList()", "def OutputList():"],
        ["", "   DECLARE Current : INTEGER"],
        ["begin", "   Current ← StartPointer", "    Current = StartPointer"],
        ["loop", "   WHILE Current <> -1", "    while Current != -1:"],
        ["show", "      OUTPUT List[Current].Data", "        print(List[Current].Data)"],
        ["next", "      Current ← List[Current].Pointer", "        Current = List[Current].Pointer"],
        ["", "   ENDWHILE"],
        ["", "ENDPROCEDURE"],
      ]),
      run(before) {
        const { nodes, start } = before, r = record(before, "Output the list in order. The order comes from the pointers.");
        r.step(["begin"], `Current starts at StartPointer, which is ${start}.`, { now: { current: start } });
        for (let current = start; current !== -1; current = nodes[current].pointer) {
          r.step(["loop", "show"], `Node ${current} is in the list, so its data is output: ${nodes[current].data}.`, { output: [...r.output, nodes[current].data] });
          r.step(["next"], `Current follows the pointer to ${nodes[current].pointer}.`, { now: { current: nodes[current].pointer } });
        }
        r.step(["loop"], `Current is -1, so the loop stops.${before.free === -1 ? "" : " The free list was never visited."}`);
        return r.frames;
      },
    },
  },
};

// ---- Binary tree: smaller to the left, anything else to the right ----

const tree = {
  name: "Binary tree", values: "numbers", example: [50, 27, 72, 14, 38, 63], suggestions: [45, 81, 20, 58, 33, 90, 66, 8, 41, 77],
  empty: { nodes: Array.from({ length: NODES }, () => ({ data: null, left: -1, right: -1 })), root: -1, free: 0 },
  script: [["find", 38], ["insert", 45], ["find", 60], ["output"]],
  fill: "insert",
  pointers: (s, now) => [["RootPointer", s.root], ["FreePointer", s.free], ["Current", now.current]],
  setup: code([
    ...CLASS,
    ["", null, "    def __init__(self):"],
    ["", "   DECLARE Data : INTEGER", "        self.Data = 0"],
    ["", "   DECLARE Left : INTEGER", "        self.Left = -1"],
    ["", "   DECLARE Right : INTEGER", "        self.Right = -1"],
    ["", "ENDTYPE"],
    ["", "DECLARE Tree : ARRAY[0:8] OF Node", "Tree = [Node() for Index in range(9)]"],
    ["", "DECLARE RootPointer, FreePointer : INTEGER"],
    ["", "RootPointer ← -1", "RootPointer = -1"],
    ["", "FreePointer ← 0", "FreePointer = 0"],
  ]),
  operations: {
    insert: {
      name: "Insert", takes: true,
      call: { pseudocode: (v) => `CALL InsertNode(${v})`, python: (v) => `InsertNode(${v})` },
      code: code([
        ["", "PROCEDURE InsertNode(Item : INTEGER)", "def InsertNode(Item):"],
        ["", null, "    global RootPointer, FreePointer"],
        ["", "   DECLARE Current, Previous : INTEGER"],
        ["test", "   IF FreePointer = 9 THEN", "    if FreePointer == 9:"],
        ["full", '      OUTPUT "The tree is full"', '        print("The tree is full")'],
        ["", "   ELSE", "    else:"],
        ["data", "      Tree[FreePointer].Data ← Item", "        Tree[FreePointer].Data = Item"],
        ["data", "      Tree[FreePointer].Left ← -1", "        Tree[FreePointer].Left = -1"],
        ["data", "      Tree[FreePointer].Right ← -1", "        Tree[FreePointer].Right = -1"],
        ["begin", "      Previous ← -1", "        Previous = -1"],
        ["begin", "      Current ← RootPointer", "        Current = RootPointer"],
        ["loop", "      WHILE Current <> -1", "        while Current != -1:"],
        ["loop", "         Previous ← Current", "            Previous = Current"],
        ["compare", "         IF Item < Tree[Current].Data THEN", "            if Item < Tree[Current].Data:"],
        ["left", "            Current ← Tree[Current].Left", "                Current = Tree[Current].Left"],
        ["", "         ELSE", "            else:"],
        ["right", "            Current ← Tree[Current].Right", "                Current = Tree[Current].Right"],
        ["", "         ENDIF"],
        ["", "      ENDWHILE"],
        ["first", "      IF Previous = -1 THEN", "        if Previous == -1:"],
        ["root", "         RootPointer ← FreePointer", "            RootPointer = FreePointer"],
        ["", "      ELSE", "        else:"],
        ["side", "         IF Item < Tree[Previous].Data THEN", "            if Item < Tree[Previous].Data:"],
        ["joinleft", "            Tree[Previous].Left ← FreePointer", "                Tree[Previous].Left = FreePointer"],
        ["", "         ELSE", "            else:"],
        ["joinright", "            Tree[Previous].Right ← FreePointer", "                Tree[Previous].Right = FreePointer"],
        ["", "         ENDIF"],
        ["", "      ENDIF"],
        ["free", "      FreePointer ← FreePointer + 1", "        FreePointer = FreePointer + 1"],
        ["", "   ENDIF"],
        ["", "ENDPROCEDURE"],
      ]),
      run(before, value) {
        const { root, free } = before, r = record(before, `Insert ${value}. It has to join where a find for ${value} would look for it.`);
        if (free === NODES) {
          r.step(["test"], "FreePointer is 9, past the last index.");
          r.step(["full"], `The tree is full, so ${value} is not added.`, { output: ["The tree is full"] });
          return r.frames;
        }
        const nodes = change(before.nodes, free, { data: value, left: -1, right: -1 });
        r.step(["test", "data"], `FreePointer is ${free}, so ${value} goes into node ${free}. It has nothing below it yet, so both its pointers are -1.`, { state: { nodes }, now: { fresh: free } });
        r.step(["begin"], `Current starts at RootPointer, which is ${root}.`, { now: { current: root } });
        let current = root, previous = -1;
        while (current !== -1) {
          previous = current;
          const less = value < nodes[current].data, side = less ? "left" : "right";
          current = nodes[current][side];
          r.step(["loop", "compare", side], `${value} is ${less ? "" : "not "}less than ${nodes[previous].data}, so go ${side}. Current becomes ${current}${current === -1 ? ", which is an empty place" : ""}.`, { now: { current, visited: [...(r.frames.at(-1).now.visited ?? []), previous] } });
        }
        if (previous === -1) r.step(["first", "root"], `The tree was empty, so node ${free} is the root.`, { state: { root: free } });
        else {
          const side = value < nodes[previous].data ? "left" : "right";
          r.step(["first", "side", `join${side}`], `${value} joins on the ${side} of ${nodes[previous].data}. Node ${previous}'s ${side} pointer becomes ${free}.`, { state: { nodes: change(nodes, previous, { [side]: free }) } });
        }
        r.step(["free"], `FreePointer moves on to ${free + 1}.`, { state: { free: free + 1 }, now: { fresh: null, visited: null } });
        return r.frames;
      },
    },
    find: {
      name: "Find", takes: true,
      call: { pseudocode: (v) => `Position ← FindNode(${v})`, python: (v) => `Position = FindNode(${v})` },
      code: code([
        ["", "FUNCTION FindNode(Item : INTEGER) RETURNS INTEGER", "def FindNode(Item):"],
        ["", "   DECLARE Current : INTEGER"],
        ["begin", "   Current ← RootPointer", "    Current = RootPointer"],
        ["loop", "   WHILE Current <> -1", "    while Current != -1:"],
        ["compare", "      IF Tree[Current].Data = Item THEN", "        if Tree[Current].Data == Item:"],
        ["found", "         RETURN Current", "            return Current"],
        ["", "      ENDIF"],
        ["side", "      IF Item < Tree[Current].Data THEN", "        if Item < Tree[Current].Data:"],
        ["left", "         Current ← Tree[Current].Left", "            Current = Tree[Current].Left"],
        ["", "      ELSE", "        else:"],
        ["right", "         Current ← Tree[Current].Right", "            Current = Tree[Current].Right"],
        ["", "      ENDIF"],
        ["", "   ENDWHILE"],
        ["missing", "   RETURN -1", "    return -1"],
        ["", "ENDFUNCTION"],
      ]),
      run(before, value) {
        const { nodes, root } = before, r = record(before, `Find ${value}, starting from the root.`), visited = [];
        let current = root;
        r.step(["begin"], `Current starts at RootPointer, which is ${root}.`, { now: { current, visited: [] } });
        while (current !== -1 && nodes[current].data !== value) {
          const from = current, side = value < nodes[from].data ? "left" : "right";
          current = nodes[from][side];
          visited.push(from);
          r.step(["loop", "compare", "side", side], `${value} is ${side === "left" ? "less" : "more"} than ${nodes[from].data}, so go ${side}. Everything on the other side can be ignored. Current becomes ${current}.`, { now: { current, visited: [...visited] } });
        }
        if (current === -1) r.step(["loop", "missing"], `Current is -1, so there is nowhere left to look. ${value} is not in the tree, and FindNode returns -1.`, { result: -1 });
        else r.step(["loop", "compare", "found"], `Node ${current} holds ${value}. FindNode returns ${current}, the index. It looked at ${visited.length + 1} of the ${before.free} nodes.`, { result: current });
        return r.frames;
      },
    },
    output: {
      name: "Output in order",
      call: { pseudocode: () => "CALL InOrder(RootPointer)", python: () => "InOrder(RootPointer)" },
      code: code([
        ["", "PROCEDURE InOrder(Current : INTEGER)", "def InOrder(Current):"],
        ["test", "   IF Current <> -1 THEN", "    if Current != -1:"],
        ["left", "      CALL InOrder(Tree[Current].Left)", "        InOrder(Tree[Current].Left)"],
        ["show", "      OUTPUT Tree[Current].Data", "        print(Tree[Current].Data)"],
        ["right", "      CALL InOrder(Tree[Current].Right)", "        InOrder(Tree[Current].Right)"],
        ["", "   ENDIF"],
        ["", "ENDPROCEDURE"],
      ]),
      run(before) {
        const { nodes, root } = before, r = record(before, "Output the tree in order. The procedure calls itself: left side first, then the node, then the right side.");
        if (root === -1) r.step(["test"], "RootPointer is -1, so there is nothing to output.", { now: { current: -1 } });
        (function visit(current, waiting) {
          if (current === -1) return;
          const { data, left, right } = nodes[current], stacked = [...waiting, current];
          r.step(["test", "left"], left === -1 ? `Node ${current} holds ${data}. There is nothing on its left.` : `Node ${current} holds ${data}. It waits while everything on its left is output.`, { now: { current, visited: waiting } });
          visit(left, stacked);
          r.step(["show"], `The left of ${data} is finished, so ${data} is output.`, { output: [...r.output, data], now: { current, visited: waiting } });
          if (right !== -1) {
            r.step(["right"], `Now everything on the right of ${data}.`, { now: { current, visited: waiting } });
            visit(right, stacked);
          }
        })(root, []);
        if (root !== -1) r.step(["main"], `Every node has been output, in order: ${r.output.join(", ")}.`, { now: { current: null, visited: null } });
        return r.frames;
      },
    },
  },
};

export const STRUCTURES = { stack, linear, circular, list, tree };

// Every operation, one after another. Each frame also gets op, its place in the list (-1 before the first).
export function runAll(structure, operations, state = structure.empty) {
  const frames = [{ keys: [], say: "", state, now: {}, output: [], result: null, op: -1 }];
  operations.forEach(([id, value], op) => {
    frames.push(...structure.operations[id].run(frames.at(-1).state, value, op).map((frame) => ({ ...frame, op })));
  });
  return frames;
}

// The state after an example has been put in, for the structures that start with some data.
export const filled = (structure) => runAll(structure, (structure.example ?? []).map((value) => [structure.fill, value])).at(-1).state;
export { chain };
