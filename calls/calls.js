// Four recursive programs for 9618 section 19.2, as lists of frames. No graphics.
//
// A frame: { keys, say, stack, main, output, calls, passed, full }
//   keys    the lines of code just carried out (each row of code below has a key)
//   stack   the calls that have not finished, first call first: { id, name, n, note }
//   main    what the main program is waiting for, or has been given
//   output  what has been written to the screen
//   passed  a value that has just been returned to the call (or main program) underneath
//   full    true when the stack has run out of room

const code = (rows) => rows.map(([key, pseudocode, python]) => ({ key, pseudocode, python }));

export const LIMIT = 12; // frames that fit when there is no base case

function recorder(name, main) {
  let now = { keys: [], say: "Press Step to make the first call, or Run to watch it all.", stack: [], main, output: [], calls: 0, passed: null, full: false };
  const frames = [now];
  const add = (keys, say, changes = {}) => frames.push((now = { ...now, passed: null, ...changes, keys, say }));
  return {
    frames, add,
    // The running call is always the last one in the stack.
    note: (note) => now.stack.map((call, i) => (i === now.stack.length - 1 ? { ...call, note } : call)),
    get output() { return now.output; },
    call(n, waiting) {
      const caller = now.stack.at(-1), calls = now.calls + 1;
      const stack = [...(caller ? this.note(waiting) : []), { id: calls, name: `${name}(${n})`, n, note: "" }];
      const say = !caller ? `The main program calls ${name}(${n}). A frame goes on the stack to hold this call's own n.`
        : `${caller.name} calls ${name}(${n}) and waits. The new call gets its own frame, with its own n.`;
      add(caller ? ["call"] : ["main"], say, { stack, calls });
    },
    // The running call ends. Its frame comes off and the call underneath carries on.
    end(keys, sentence, { value = null, note = "", main: result } = {}) {
      const ended = now.stack.at(-1), stack = now.stack.slice(0, -1).map((call, i, all) => (i === all.length - 1 ? { ...call, note } : call));
      add(keys, sentence(ended.name, stack.at(-1)?.name ?? "the main program"), { stack, passed: value, ...(stack.length || result === undefined ? {} : { main: result }) });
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
