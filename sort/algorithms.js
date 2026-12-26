// The four algorithms of 9618 section 19.1, as lists of frames. No graphics.
//
// Every row of code has a key, and a frame names the keys of the lines it has
// just carried out, so words, pseudocode and Python stay lit together.
//
// A frame: { keys, say, slots, held, compare, move, range, done, vars, comparisons, moves, result }
//   slots    which item stands at each index (null while its place is empty)
//   held     the item taken out during an insertion sort
//   compare  indexes being compared,  move  indexes that have just changed
//   range    the part of the array a search could still find the item in,  done  indexes in their final (or sorted) place

const code = (rows) => rows.map(([key, pseudocode, python]) => ({ key, pseudocode, python }));

// Collects frames, filling in whatever has not changed since the last one.
function recorder(data) {
  const frames = [];
  let now = { slots: data.map((_, i) => i), held: null, range: null, done: [], vars: {}, comparisons: 0, moves: 0, result: null };
  return {
    frames,
    get slots() { return now.slots; },
    value: (index) => data[now.slots[index]],
    add(keys, say, changes = {}) {
      const { compared = 0, moved = 0, vars, ...rest } = changes;
      now = { ...now, compare: [], move: [], ...rest, vars: { ...now.vars, ...vars }, comparisons: now.comparisons + compared, moves: now.moves + moved, keys, say };
      frames.push(now);
    },
  };
}

const upTo = (n) => Array.from({ length: n }, (_, i) => i);

function linear(data, item) {
  const r = recorder(data);
  for (let index = 0; index < data.length; index++) {
    const value = r.value(index), found = value === item;
    r.add(["1", "2"], `Index is ${index}. Is ${value} equal to ${item}? ${found ? "Yes." : "No, so move on."}`, { compare: [index], range: [index, data.length - 1], vars: { Index: index }, compared: 1 });
    if (found) {
      r.add(["return"], `${item} is at index ${index}, so the function returns ${index}.`, { done: [index], result: index });
      return r.frames;
    }
  }
  r.add(["3"], `The end of the array is reached without finding ${item}, so the function returns -1.`, { range: [data.length, data.length - 1], result: -1 });
  return r.frames;
}

function binary(data, item) {
  const r = recorder(data);
  let first = 0, last = data.length - 1;
  r.add(["1"], `First is 0 and Last is ${last}, the two ends of the array.`, { range: [first, last], vars: { First: first, Last: last } });
  while (first <= last) {
    const mid = Math.floor((first + last) / 2), value = r.value(mid);
    r.add(["2", "3"], `Mid is (${first} + ${last}) DIV 2, which is ${mid}.`, { vars: { Mid: mid } });
    r.add(["4"], `Is ${value} equal to ${item}? ${value === item ? "Yes." : "No."}`, { compare: [mid], compared: 1 });
    if (value === item) {
      r.add(["return"], `${item} is at index ${mid}, so the function returns ${mid}.`, { done: [mid], result: mid });
      return r.frames;
    }
    if (item < value) {
      last = mid - 1;
      r.add(["5", "left"], `${item} is smaller than ${value}, so it can only be on the left. Last becomes ${last}.`, { range: [first, last], vars: { Last: last } });
    } else {
      first = mid + 1;
      r.add(["5", "right"], `${item} is larger than ${value}, so it can only be on the right. First becomes ${first}.`, { range: [first, last], vars: { First: first } });
    }
  }
  r.add(["6"], `First has passed Last, so ${item} is not here. The function returns -1.`, { result: -1 });
  return r.frames;
}

function bubble(data) {
  const r = recorder(data), n = data.length;
  for (let pass = 1; pass <= n - 1; pass++) {
    for (let index = 0; index <= n - 1 - pass; index++) {
      const [a, b] = [r.value(index), r.value(index + 1)];
      r.add(index ? ["2", "3"] : ["1", "2", "3"], `${index ? "" : `Pass ${pass} starts. `}Is ${a} larger than ${b}? ${a > b ? "Yes, so they swap." : "No, so they stay."}`,
        { compare: [index, index + 1], vars: { Pass: pass, Index: index }, compared: 1 });
      if (a > b) {
        const slots = r.slots.slice();
        [slots[index], slots[index + 1]] = [slots[index + 1], slots[index]];
        r.add(["4"], `${a} and ${b} swap places, using Temp.`, { slots, move: [index, index + 1], vars: { Temp: a }, moved: 1 });
      }
    }
    const done = upTo(n).slice(n - pass);
    if (pass < n - 1) r.add(["next"], `Pass ${pass} ends. ${r.value(n - pass)} is in its final place.`, { done });
  }
  r.add(["end"], "Every pass is finished. The data is in order.", { done: upTo(n) });
  return r.frames;
}

function insertion(data) {
  const r = recorder(data), n = data.length;
  for (let index = 1; index <= n - 1; index++) {
    const item = r.slots[index], value = data[item];
    let position = index - 1;
    let slots = r.slots.slice();
    slots[index] = null;
    r.add(["1", "2", "3"], `${value} is taken out. Everything to its left is already sorted.`, { slots, held: item, done: upTo(index), vars: { Index: index, ItemToInsert: value, Position: position } });
    for (;;) {
      if (position < 0) {
        r.add(["4"], "Position is -1, so the start of the array has been reached.");
        break;
      }
      const other = data[slots[position]];
      r.add(["4"], `Is ${other} larger than ${value}? ${other > value ? "Yes, so it has to move." : "No, so the gap is in the right place."}`, { compare: [position], compared: 1 });
      if (other <= value) break;
      slots = slots.slice();
      slots[position + 1] = slots[position];
      slots[position] = null;
      position--;
      r.add(["5"], `${other} moves one place right. Position becomes ${position}.`, { slots, move: [position + 2], done: upTo(index + 1), vars: { Position: position }, moved: 1 });
    }
    slots = slots.slice();
    slots[position + 1] = item;
    r.add(["6"], `${value} goes into the gap, at index ${position + 1}.`, { slots, held: null, move: [position + 1], done: upTo(index + 1) });
  }
  r.add(["end"], "Every item has been inserted. The data is in order.", { done: upTo(n) });
  return r.frames;
}

export const ALGORITHMS = {
  linear: {
    name: "Linear search", search: true, run: linear, counts: "Items checked", pointers: ["Index"],
    words: [["1", "Start at index 0 and repeat for each element up to the last."], ["2 return", "If the element holds the item, return its index."], ["3", "If the end of the array is reached, return -1."]],
    code: code([
      ["", "FUNCTION LinearSearch(Item : INTEGER) RETURNS INTEGER", "def LinearSearch(Item):"],
      ["", "   DECLARE Index : INTEGER"],
      ["1", "   FOR Index ← 0 TO NumberItems - 1", "    for Index in range(0, NumberItems):"],
      ["2", "      IF Data[Index] = Item THEN", "        if Data[Index] == Item:"],
      ["return", "         RETURN Index", "            return Index"],
      ["", "      ENDIF"],
      ["", "   NEXT Index"],
      ["3", "   RETURN -1", "    return -1"],
      ["", "ENDFUNCTION"],
    ]),
  },
  binary: {
    name: "Binary search", search: true, sorted: true, run: binary, counts: "Items checked", pointers: ["First", "Mid", "Last"],
    words: [["1", "First is the first index and Last is the last index."], ["2", "Repeat while First is not greater than Last:"], ["3", "Mid is the middle index, (First + Last) DIV 2."], ["4 return", "If Data[Mid] is the item, return Mid."],
      ["5", "If the item is smaller than Data[Mid], Last becomes Mid - 1. Otherwise First becomes Mid + 1."], ["6", "When First passes Last, return -1."]],
    code: code([
      ["", "FUNCTION BinarySearch(Item : INTEGER) RETURNS INTEGER", "def BinarySearch(Item):"],
      ["", "   DECLARE First, Last, Mid : INTEGER"],
      ["1", "   First ← 0", "    First = 0"],
      ["1", "   Last ← NumberItems - 1", "    Last = NumberItems - 1"],
      ["2", "   WHILE First <= Last", "    while First <= Last:"],
      ["3", "      Mid ← (First + Last) DIV 2", "        Mid = (First + Last) // 2"],
      ["4", "      IF Data[Mid] = Item THEN", "        if Data[Mid] == Item:"],
      ["return", "         RETURN Mid", "            return Mid"],
      ["", "      ENDIF"],
      ["5", "      IF Item < Data[Mid] THEN", "        if Item < Data[Mid]:"],
      ["left", "         Last ← Mid - 1", "            Last = Mid - 1"],
      ["", "      ELSE", "        else:"],
      ["right", "         First ← Mid + 1", "            First = Mid + 1"],
      ["", "      ENDIF"],
      ["", "   ENDWHILE"],
      ["6", "   RETURN -1", "    return -1"],
      ["", "ENDFUNCTION"],
    ]),
  },
  bubble: {
    name: "Bubble sort", run: bubble, counts: "Comparisons", moveName: "Swaps", pointers: ["Index"],
    words: [["3 4", "Compare the first two elements. If the first is larger, swap them."], ["2", "Move along one place and repeat to the end. This is one pass, and the largest item is now at the end."], ["1 next", "Repeat the passes, each one stopping one place earlier."]],
    code: code([
      ["", "PROCEDURE BubbleSort()", "def BubbleSort():"],
      ["", "   DECLARE Pass, Index, Temp : INTEGER"],
      ["1", "   FOR Pass ← 1 TO NumberItems - 1", "    for Pass in range(1, NumberItems):"],
      ["2", "      FOR Index ← 0 TO NumberItems - 1 - Pass", "        for Index in range(0, NumberItems - Pass):"],
      ["3", "         IF Data[Index] > Data[Index + 1] THEN", "            if Data[Index] > Data[Index + 1]:"],
      ["4", "            Temp ← Data[Index]", "                Temp = Data[Index]"],
      ["4", "            Data[Index] ← Data[Index + 1]", "                Data[Index] = Data[Index + 1]"],
      ["4", "            Data[Index + 1] ← Temp", "                Data[Index + 1] = Temp"],
      ["", "         ENDIF"],
      ["", "      NEXT Index"],
      ["next", "   NEXT Pass"],
      ["end", "ENDPROCEDURE"],
    ]),
  },
  insertion: {
    name: "Insertion sort", run: insertion, counts: "Comparisons", moveName: "Moves", pointers: ["Index", "Position"],
    words: [["1 2 3", "The first element on its own is sorted. Take the next element out: this is the item to insert."], ["4 5", "Working left through the sorted part, move each element that is larger than the item one place right."],
      ["6", "Stop at the start of the array or at a smaller element, and put the item in the gap."], ["end", "Repeat for every element up to the last."]],
    code: code([
      ["", "PROCEDURE InsertionSort()", "def InsertionSort():"],
      ["", "   DECLARE Index, Position, ItemToInsert : INTEGER"],
      ["1", "   FOR Index ← 1 TO NumberItems - 1", "    for Index in range(1, NumberItems):"],
      ["2", "      ItemToInsert ← Data[Index]", "        ItemToInsert = Data[Index]"],
      ["3", "      Position ← Index - 1", "        Position = Index - 1"],
      ["4", "      WHILE Position >= 0 AND Data[Position] > ItemToInsert", "        while Position >= 0 and Data[Position] > ItemToInsert:"],
      ["5", "         Data[Position + 1] ← Data[Position]", "            Data[Position + 1] = Data[Position]"],
      ["5", "         Position ← Position - 1", "            Position = Position - 1"],
      ["", "      ENDWHILE"],
      ["6", "      Data[Position + 1] ← ItemToInsert", "        Data[Position + 1] = ItemToInsert"],
      ["", "   NEXT Index"],
      ["end", "ENDPROCEDURE"],
    ]),
  },
};

// The state before the first step.
export const ready = (data) => ({ keys: [], say: "", slots: upTo(data.length), held: null, compare: [], move: [], range: null, done: [], vars: {}, comparisons: 0, moves: 0, result: null });

// For the race: the state after each comparison and everything that follows from it,
// so on every beat both sorts have made exactly one more comparison.
export function beats(frames) {
  const out = [];
  frames.forEach((frame, i) => { if (!frames[i + 1] || frames[i + 1].comparisons > frame.comparisons) out.push(frame); });
  return out[0]?.comparisons === 0 ? out.slice(1) : out;
}
