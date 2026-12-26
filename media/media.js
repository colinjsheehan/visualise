// Sampling sound and storing bitmaps, 9618 section 1.2, as lists of frames. No graphics here.

export const RULES = {
  sound: [
    ["wave", "Sound is analogue: its amplitude changes all the time. A computer can store only separate values."],
    ["take", "Sampling: the amplitude is measured at regular intervals. The sampling rate is how many samples are taken each second."],
    ["round", "Each measurement is stored as the nearest level there is. The sampling resolution is the number of bits for each sample."],
    ["better", "A higher rate or resolution gives a more accurate sound, and a larger file."],
  ],
  image: [
    ["pixel", "A bitmap is made of pixels. The image resolution is the number of pixels, width × height."],
    ["depth", "Colour depth is the number of bits for each pixel. With n bits there are 2ⁿ colours."],
    ["size", "File size = number of pixels × colour depth."],
    ["header", "A real file is a little larger. It has a file header with the width, height and colour depth."],
  ],
};

const thousands = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, " "); // 65 536, as in the syllabus
const tidy = (n) => (Number.isInteger(n) ? thousands(n) : String(Number(n.toFixed(4))));

// ---- Sound. One millisecond of it is on show, and the wave has the shape below ----

export const SOUND = { rates: [8, 16, 32], depths: [2, 3, 4, 8], rate: 16, depth: 3, seconds: 10 }; // rates are in kHz, which is also samples in one millisecond
// The amplitude, from 0 to 1, at time t, from 0 to 1.
export const wave = (t) => 0.5 + 0.3 * Math.sin(2 * Math.PI * t * 1.5) + 0.16 * Math.sin(2 * Math.PI * t * 4 + 0.8);

export const level = (amplitude, depth) => Math.round(amplitude * (2 ** depth - 1));
export const binary = (n, width) => n.toString(2).padStart(width, "0");

// The mean difference between the wave and what is played back, as a percentage of the full height.
export function difference(rate, depth) {
  const steps = 960;
  let total = 0;
  for (let i = 0; i < steps; i++) total += Math.abs(wave((i + 0.5) / steps) - level(wave((Math.floor((i / steps) * rate) + 0.5) / rate), depth) / (2 ** depth - 1));
  return (total / steps) * 100;
}

// A frame is { taken, rebuilt, size, keys, say }: how many samples so far, and whether to show what is played back.
export function sound(rate, depth) {
  const frames = [], levels = 2 ** depth, seconds = SOUND.seconds, bits = rate * 1000 * depth * seconds;
  const push = (taken, keys, say, extra) => frames.push({ rate, depth, taken, rebuilt: false, size: [], keys, say, ...extra });
  push(0, ["wave"], "This is one millisecond of a sound wave. It is smooth, with a different amplitude at every moment.");
  for (let i = 0; i < rate; i++) {
    const exact = wave((i + 0.5) / rate) * (levels - 1), stored = level(wave((i + 0.5) / rate), depth);
    push(i + 1, ["take", "round"], `Sample ${i + 1}: the amplitude is ${exact.toFixed(1)}. The nearest level is ${stored}, which is stored as ${binary(stored, depth)}.`);
  }
  push(rate, ["round"], `This is what would be played back. On average it is ${difference(rate, depth).toFixed(1)}% away from the real wave.`, { rebuilt: true });
  const size = [
    ["Samples each second", thousands(rate * 1000)], ["Bits for each sample", depth], ["Seconds", seconds],
    ["Bits", `${thousands(rate * 1000)} × ${depth} × ${seconds} = ${thousands(bits)}`], ["Bytes", `÷ 8 = ${tidy(bits / 8)}`], ["Kibibytes", `÷ 1024 = ${tidy(bits / 8 / 1024)} KiB`],
  ];
  push(rate, ["better"], `${seconds} seconds of this sound would need ${tidy(bits / 8 / 1024)} KiB. Try another rate or resolution.`, { rebuilt: true, size });
  return frames;
}

// ---- Bitmap: a sunset, as a brightness from 0 to 1 at each point ----

export const IMAGE = { widths: [8, 16, 32], depths: [1, 2, 4, 8], width: 16, depth: 2 };
export function sunset(x, y) { // x and y from 0 to 1, y downwards
  const hill = 0.7 + 0.09 * Math.sin(x * 7 + 0.6), near = 0.86 + 0.05 * Math.sin(x * 5 + 3);
  if (y > near) return 0;
  if (y > hill) return 0.2;
  if (Math.hypot(x - 0.62, y - 0.42) < 0.17) return 1;
  return 0.3 + 0.5 * y;
}
// The number stored for each pixel, row by row from the top.
export const bitmap = (width, depth) => Array.from({ length: width * width }, (_, i) => Math.round(sunset(((i % width) + 0.5) / width, (Math.floor(i / width) + 0.5) / width) * (2 ** depth - 1)));

// A frame is { pixels, shown, picked, size, keys, say }. picked is the pixel being looked at, or null.
export function image(width, depth) {
  const frames = [], pixels = bitmap(width, depth), count = width * width, bits = count * depth, bytes = bits / 8, colours = 2 ** depth, size = [];
  const push = (keys, say, extra) => frames.push({ width, depth, pixels, shown: count, picked: null, size: size.slice(), keys, say, ...extra });
  push([], "The image will be stored as a grid of pixels.", { shown: 0 });
  push(["pixel"], `Each square is one pixel, with one colour. This image is ${width} pixels wide and ${width} pixels high.`);
  const sun = Math.floor(width * 0.42) * width + Math.floor(width * 0.62), sky = Math.floor(width * 0.2) * width + Math.floor(width * 0.2);
  for (const [i, where] of [[sun, "in the sun"], [sky, "in the sky"]]) push(["depth"], `This pixel is ${where}. Its colour is number ${pixels[i]}, stored in ${depth} bit${depth > 1 ? "s" : ""} as ${binary(pixels[i], depth)}.`, { picked: i });
  push(["depth"], `With ${depth} bit${depth > 1 ? "s" : ""} for each pixel there can be 2${"⁰¹²³⁴⁵⁶⁷⁸"[depth]} = ${colours} colours.`);
  const line = (row, keys, say) => { size.push(row); push(keys, say); };
  line(["Pixels", `${width} × ${width} = ${thousands(count)}`], ["pixel"], `Step 1: the number of pixels is ${width} × ${width} = ${thousands(count)}.`);
  line(["Bits", `× ${depth} = ${thousands(bits)}`], ["size"], `Step 2: multiply by the colour depth. ${thousands(count)} × ${depth} = ${thousands(bits)} bits.`);
  line(["Bytes", `÷ 8 = ${thousands(bytes)}`], ["size"], `Step 3: divide by 8. ${thousands(bits)} bits is ${thousands(bytes)} bytes.`);
  line(["Kibibytes", `÷ 1024 = ${tidy(bytes / 1024)} KiB`], ["size"], `Step 4: divide by 1024. That is ${tidy(bytes / 1024)} KiB.`);
  push(["header"], "The file header is extra. Double the colour depth and the size doubles. Double the width and the height, and it is four times as large.");
  return frames;
}
