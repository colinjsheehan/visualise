import { test } from "node:test";
import assert from "node:assert/strict";
import { IMAGE, SOUND, binary, bitmap, difference, image, level, sound, wave } from "../media/media.js";

test("the wave stays between 0 and 1", () => {
  for (let i = 0; i <= 1000; i++) assert.ok(wave(i / 1000) >= 0 && wave(i / 1000) <= 1);
});
test("a sample is stored as the nearest level, in the right number of bits", () => {
  assert.deepEqual([level(0, 3), level(0.5, 3), level(1, 3)], [0, 4, 7]);
  assert.equal(binary(4, 3), "100");
  assert.equal(binary(4, 8), "00000100");
});
test("a higher rate is closer to the wave, and so is a higher resolution when the rate is high enough", () => {
  for (const d of SOUND.depths) for (let i = 1; i < SOUND.rates.length; i++) assert.ok(difference(SOUND.rates[i], d) < difference(SOUND.rates[i - 1], d), `${SOUND.rates[i]} ${d}`);
  for (const r of SOUND.rates.slice(1)) for (let i = 1; i < SOUND.depths.length; i++) assert.ok(difference(r, SOUND.depths[i]) < difference(r, SOUND.depths[i - 1]), `${r} ${SOUND.depths[i]}`);
});
test("sound file size = rate × resolution × seconds", () => {
  const { size } = sound(16, 8).at(-1);
  assert.equal(size.at(-1)[1], "÷ 1024 = 156.25 KiB"); // 16000 × 8 × 10 ÷ 8 ÷ 1024
  assert.equal(sound(16, 3).filter((f) => f.keys.includes("take")).length, 16);
});
test("bitmap file size = pixels × colour depth", () => {
  const last = (w, d) => image(w, d).at(-1).size.map(([, v]) => v);
  assert.deepEqual(last(16, 2), ["16 × 16 = 256", "× 2 = 512", "÷ 8 = 64", "÷ 1024 = 0.0625 KiB"]);
  assert.deepEqual(last(32, 8), ["32 × 32 = 1 024", "× 8 = 8 192", "÷ 8 = 1 024", "÷ 1024 = 1 KiB"]);
});
test("every pixel's number fits in its bits, and more bits give more colours", () => {
  for (const w of IMAGE.widths) {
    const used = IMAGE.depths.map((d) => { const all = bitmap(w, d); assert.ok(Math.max(...all) < 2 ** d && Math.min(...all) >= 0); return new Set(all).size; });
    for (let i = 1; i < used.length; i++) assert.ok(used[i] >= used[i - 1]);
  }
});
