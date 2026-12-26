// Step, Run, Back, Restart and the arrow keys, for any list of steps.

const $ = (id) => document.getElementById(id);

// length() is the number of the last step. show(at, ms) draws a step, taking ms to get there.
// pace() is the time between steps when running.
export function createPlayer({ length, show, pace = () => Number($("speed").value) }) {
  let at = 0, timer = 0;
  const pause = () => { clearTimeout(timer); timer = 0; };
  function go(to, ms = 0) {
    at = Math.max(0, Math.min(length(), to));
    show(at, ms);
    $("run").textContent = timer ? "Pause" : "Run";
    $("step").disabled = $("run").disabled = at >= length();
    $("back").disabled = $("restart").disabled = at === 0;
  }
  function runOn() {
    timer = setTimeout(() => {
      if (at + 1 >= length()) pause(); else runOn();
      go(at + 1, pace() * 0.8);
    }, at === 0 ? 0 : pace());
  }
  $("step").addEventListener("click", () => { pause(); go(at + 1, Math.min(600, Number($("speed").value) * 0.8)); });
  $("back").addEventListener("click", () => { pause(); go(at - 1, 250); });
  $("restart").addEventListener("click", () => { pause(); go(0, 400); });
  $("run").addEventListener("click", () => {
    if (timer) { pause(); go(at); } else { runOn(); $("run").textContent = "Pause"; }
  });
  document.addEventListener("keydown", (event) => {
    if (event.target.matches("select, input") || event.ctrlKey || event.metaKey || event.altKey) return;
    const button = { ArrowRight: "step", ArrowLeft: "back" }[event.key];
    if (button) { event.preventDefault(); $(button).click(); }
  });
  return {
    restart() { pause(); go(0); },
    // Show a step, then run on from it to the end.
    runFrom(step) {
      pause();
      at = step;
      if (at < length()) runOn();
      go(at, 400);
    },
  };
}
