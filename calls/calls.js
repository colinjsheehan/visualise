// Six recursive programs for 9618 section 19.2, as lists of frames. No graphics.
//
// A frame: { keys, say, stack, main, output, calls, passed, full, made, pegs }
//   keys    the lines of code just carried out (each row of code below has a key)
//   stack   the calls that have not finished, first call first: { id, name, n, note }
//   main    what the main program is waiting for, or has been given
//   output  what has been written to the screen
//   passed  a value that has just been returned to the call (or main program) underneath
//   full    true when the stack has run out of room
//   made    every call so far, finished or not: { id, parent, name, value }
//   pegs    Hanoi only: the discs on pegs A, B and C, bottom disc first

const code = (rows) => rows.map(([key, pseudocode, python]) => ({ key, pseudocode, python }));

export const LIMIT = 12; // frames that fit when there is no base case

function recorder(name, main) {
  let now = { keys: [], say: "Press Step to make the first call, or Run to watch it all.", stack: [], main, output: [], calls: 0, passed: null, full: false, made: [] };
  const frames = [now];
  const add = (keys, say, changes = {}) => frames.push((now = { ...now, passed: null, ...changes, keys, say }));
  return {
    frames, add,
    // The running call is always the last one in the stack.
    note: (note) => now.stack.map((call, i) => (i === now.stack.length - 1 ? { ...call, note } : call)),
    get now() { return now; },
    get output() { return now.output; },
    // key is the line that makes the call. extra goes on the end of the sentence.
    call(n, waiting, { key = "call", title = `${name}(${n})`, note = "", extra = "" } = {}) {
      const caller = now.stack.at(-1), calls = now.calls + 1;
      const stack = [...(caller ? this.note(waiting) : []), { id: calls, name: title, n, note }];
      const say = !caller ? `The main program calls ${title}. A frame goes on the stack to hold this call's own n.`
        : `${caller.name} calls ${title} and waits.${extra || " The new call gets its own frame, with its own n."}`;
      add(caller ? [key] : ["main"], say, { stack, calls, made: [...now.made, { id: calls, parent: caller?.id, name: title, value: null }] });
    },
    // The running call ends. Its frame comes off and the call underneath carries on.
    end(keys, sentence, { value = null, note = "", main: result } = {}) {
      const ended = now.stack.at(-1), stack = now.stack.slice(0, -1).map((call, i, all) => (i === all.length - 1 ? { ...call, note } : call));
      const made = now.made.map((call) => (call.id === ended.id ? { ...call, value } : call));
      add(keys, sentence(ended.name, stack.at(-1)?.name ?? "the main program"), { stack, made, passed: value, ...(stack.length || result === undefined ? {} : { main: result }) });
    },
  };
}

function countdown(start) {
  const r = recorder("Countdown", `CALL Countdown(${start})`);
  (function run(n) {
    r.call(n, "waiting");
    if (n === 0) {
      r.add(["test", "base"], "n is 0. This is the base case: it outputs Done and makes no more calls.", { output: [...r.output, "Done"], stack: r.note("base case") });
    } else {
      r.add(["test", "work"], `n is ${n}, not 0, so it outputs ${n}.`, { output: [...r.output, n], stack: r.note(`OUTPUT ${n}`) });
      run(n - 1);
    }
    r.end(["end"], (ended, next) => `${ended} has finished, so its frame comes off the stack. ${next === "the main program" ? "The main program carries on." : `${next} carries on, with nothing left to do.`}`);
  })(start);
  return r.frames;
}

function factorial(start) {
  const r = recorder("Factorial", `Answer ← Factorial(${start})`);
  (function run(n) {
    r.call(n, `${n + 1} * ?`);
    let value = 1;
    if (n === 0) {
      r.add(["test", "base"], "n is 0. This is the base case: it can return 1 without another call.", { stack: r.note("RETURN 1") });
    } else {
      r.add(["test"], `n is ${n}, not 0. It has to work out ${n} * Factorial(${n - 1}), and it doesn't know Factorial(${n - 1}) yet.`, { stack: r.note(`${n} * ?`) });
      const given = run(n - 1);
      value = n * given;
      r.add(["call"], `Factorial(${n}) still has its own n, so it can finish: ${n} * ${given} is ${value}.`, { stack: r.note(`${n} * ${given} = ${value}`) });
    }
    r.end([n ? "call" : "base"], (ended, next) => `${ended} returns ${value} to ${next}, and its frame comes off the stack.`, { value, note: `${n + 1} * ${value}`, main: `Answer = ${value}` });
    return value;
  })(start);
  return r.frames;
}

function binary(start) {
  const r = recorder("ToBinary", `CALL ToBinary(${start})`);
  (function run(n) {
    r.call(n, "waiting");
    if (n > 1) {
      r.add(["test"], `n is ${n}, which is more than 1, so it calls ToBinary(${n} DIV 2) before it outputs anything.`, { stack: r.note(`${n} DIV 2 = ${Math.floor(n / 2)}`) });
      run(Math.floor(n / 2));
      r.add(["work"], `ToBinary(${n}) carries on from where it waited. ${n} MOD 2 is ${n % 2}, so it outputs ${n % 2}.`, { output: [...r.output, n % 2], stack: r.note(`${n} MOD 2 = ${n % 2}`) });
    } else {
      r.add(["test", "work"], `n is ${n}. This is the base case: no more calls, so it outputs ${n} MOD 2, which is ${n}.`, { output: [...r.output, n], stack: r.note("base case") });
    }
    r.end(["end"], (ended, next) => `${ended} has finished, so its frame comes off the stack. ${next === "the main program" ? `Read the output from the top: ${start} in binary.` : `${next} carries on.`}`);
  })(start);
  return r.frames;
}

function fibonacci(start) {
  const r = recorder("Fib", `Answer ← Fib(${start})`);
  // waiting is the caller's note while this call runs; received(value) is its note afterwards.
  (function run(n, waiting, key, received) {
    const done = r.now.made.filter((call) => call.name === `Fib(${n})`).length;
    r.call(n, waiting, { key, extra: done && n > 1 ? ` Fib(${n}) has been worked out before, but nothing kept the answer.` : "" });
    let value = n;
    if (n < 2) {
      r.add(["test", "base"], `n is ${n}, which is less than 2. This is the base case, so it can return ${n}.`, { stack: r.note(`RETURN ${n}`) });
    } else {
      r.add(["test"], `n is ${n}, so it needs two answers: Fib(${n - 1}) and Fib(${n - 2}). It has to get them one at a time.`, { stack: r.note("? + ?") });
      const first = run(n - 1, "? + ?", "call", (v) => `${v} + ?`);
      const second = run(n - 2, `${first} + ?`, "call", (v) => `${first} + ${v}`);
      value = first + second;
      r.add(["call"], `Fib(${n}) has both answers now: ${first} + ${second} is ${value}.`, { stack: r.note(`${first} + ${second} = ${value}`) });
    }
    r.end([n < 2 ? "base" : "call"], (ended, next) => `${ended} returns ${value} to ${next}, and its frame comes off the stack.`, { value, note: received?.(value), main: `Answer = ${value}` });
    return value;
  })(start);
  return r.frames;
}

function hanoi(start) {
  const r = recorder("Hanoi", `CALL Hanoi(${start}, A, C, B)`);
  const discs = (n) => (n === 1 ? "1 disc" : `${n} discs`);
  r.frames[0].pegs = { A: Array.from({ length: start }, (_, i) => start - i), B: [], C: [] };
  (function run(n, from, to, spare, key) {
    r.call(n, r.now.stack.at(-1)?.note, { key, title: `Hanoi(${n}, ${from}, ${to}, ${spare})`, note: `${from} to ${to}`, extra: ` Its job is to move ${discs(n)} from ${from} to ${to}.` });
    if (n === 0) {
      r.add(["test"], "n is 0. This is the base case: there is nothing to move.");
    } else {
      r.add(["test"], n === 1 ? "n is 1, so there are no smaller discs in the way. It still makes the call, with n = 0." : `n is ${n}. Disc ${n} can't move until the ${n === 2 ? "disc on top of it is" : `${discs(n - 1)} on top of it are`} on ${spare}.`);
      run(n - 1, from, spare, to, "first");
      const pegs = { ...r.now.pegs };
      pegs[to] = [...pegs[to], n];
      pegs[from] = pegs[from].slice(0, -1);
      r.add(["work"], `Hanoi(${n}, ${from}, ${to}, ${spare}) carries on. Disc ${n} is free, so it moves from ${from} to ${to}.`, { pegs, output: [...r.output, `Disc ${n} from ${from} to ${to}`] });
      run(n - 1, spare, to, from, "second");
    }
    r.end(["end"], (ended, next) => `${ended} has finished, so its frame comes off the stack. ${next === "the main program" ? n === 1 ? "The disc has moved." : `All ${discs(n)} moved, in ${r.output.length} moves.` : `${next} carries on.`}`, { note: r.now.stack.at(-2)?.note });
  })(start, "A", "C", "B");
  return r.frames;
}

function endless(start) {
  const r = recorder("Countdown", `CALL Countdown(${start})`);
  for (let i = 0; i < LIMIT; i++) {
    const n = start - i;
    r.call(n, "waiting");
    r.add(["work"], n === 0 ? "n is 0, but nothing in this code checks for that. It outputs 0 and carries on." : `It outputs ${n}. No line in this code can stop the next call.`, { output: [...r.output, n], stack: r.note(`OUTPUT ${n}`) });
  }
  r.add(["call"], "There is no room for another frame. This is a stack overflow, and the program is stopped.", { full: true, stack: r.note("waiting") });
  return r.frames;
}

const upTo = (n) => Array.from({ length: n + 1 }, (_, i) => i);

export const PROGRAMS = {
  countdown: {
    name: "Countdown", run: countdown, choices: upTo(6), first: 3, screen: true,
    main: { pseudocode: (n) => `CALL Countdown(${n})`, python: (n) => `Countdown(${n})` },
    code: code([
      ["", "PROCEDURE Countdown(n : INTEGER)", "def Countdown(n):"],
      ["test", "   IF n = 0 THEN", "    if n == 0:"],
      ["base", '      OUTPUT "Done"', '        print("Done")'],
      ["", "   ELSE", "    else:"],
      ["work", "      OUTPUT n", "        print(n)"],
      ["call", "      CALL Countdown(n - 1)", "        Countdown(n - 1)"],
      ["", "   ENDIF"],
      ["end", "ENDPROCEDURE"],
    ]),
  },
  factorial: {
    name: "Factorial", run: factorial, choices: upTo(6), first: 4,
    main: { pseudocode: (n) => `Answer ← Factorial(${n})`, python: (n) => `Answer = Factorial(${n})` },
    code: code([
      ["", "FUNCTION Factorial(n : INTEGER) RETURNS INTEGER", "def Factorial(n):"],
      ["test", "   IF n = 0 THEN", "    if n == 0:"],
      ["base", "      RETURN 1", "        return 1"],
      ["", "   ELSE", "    else:"],
      ["call", "      RETURN n * Factorial(n - 1)", "        return n * Factorial(n - 1)"],
      ["", "   ENDIF"],
      ["", "ENDFUNCTION"],
    ]),
  },
  binary: {
    name: "Binary", run: binary, choices: upTo(63), first: 13, screen: true,
    main: { pseudocode: (n) => `CALL ToBinary(${n})`, python: (n) => `ToBinary(${n})` },
    code: code([
      ["", "PROCEDURE ToBinary(n : INTEGER)", "def ToBinary(n):"],
      ["test", "   IF n > 1 THEN", "    if n > 1:"],
      ["call", "      CALL ToBinary(n DIV 2)", "        ToBinary(n // 2)"],
      ["", "   ENDIF"],
      ["work", "   OUTPUT n MOD 2", "    print(n % 2)"],
      ["end", "ENDPROCEDURE"],
    ]),
  },
  fibonacci: {
    name: "Fibonacci", run: fibonacci, choices: upTo(5), first: 4, tree: true,
    main: { pseudocode: (n) => `Answer ← Fib(${n})`, python: (n) => `Answer = Fib(${n})` },
    code: code([
      ["", "FUNCTION Fib(n : INTEGER) RETURNS INTEGER", "def Fib(n):"],
      ["test", "   IF n < 2 THEN", "    if n < 2:"],
      ["base", "      RETURN n", "        return n"],
      ["", "   ELSE", "    else:"],
      ["call", "      RETURN Fib(n - 1) + Fib(n - 2)", "        return Fib(n - 1) + Fib(n - 2)"],
      ["", "   ENDIF"],
      ["", "ENDFUNCTION"],
    ]),
  },
  hanoi: {
    name: "Towers of Hanoi", run: hanoi, choices: upTo(5).slice(1), first: 3,
    main: { pseudocode: (n) => `CALL Hanoi(${n}, 'A', 'C', 'B')`, python: (n) => `Hanoi(${n}, "A", "C", "B")` },
    code: code([
      ["", "PROCEDURE Hanoi(n : INTEGER, From : CHAR, To : CHAR, Spare : CHAR)", "def Hanoi(n, From, To, Spare):"],
      ["test", "   IF n > 0 THEN", "    if n > 0:"],
      ["first", "      CALL Hanoi(n - 1, From, Spare, To)", "        Hanoi(n - 1, From, Spare, To)"],
      ["work", '      OUTPUT "Disc ", n, " from ", From, " to ", To', '        print("Disc", n, "from", From, "to", To)'],
      ["second", "      CALL Hanoi(n - 1, Spare, To, From)", "        Hanoi(n - 1, Spare, To, From)"],
      ["", "   ENDIF"],
      ["end", "ENDPROCEDURE"],
    ]),
  },
  endless: {
    name: "No base case", run: endless, choices: upTo(6), first: 3, screen: true,
    main: { pseudocode: (n) => `CALL Countdown(${n})`, python: (n) => `Countdown(${n})` },
    code: code([
      ["", "PROCEDURE Countdown(n : INTEGER)", "def Countdown(n):"],
      ["work", "   OUTPUT n", "    print(n)"],
      ["call", "   CALL Countdown(n - 1)", "    Countdown(n - 1)"],
      ["", "ENDPROCEDURE"],
    ]),
  },
};
