// Small parts for building the models in models.js. No graphics here: a part is plain data.
// x goes right, y up, z towards you. 1 unit is most of a pillar's width. Boxes, drums and cones stand on y.

// Colours by what they do. scene.js turns them into real ones that show up on each pillar.
export const W = "white", N = "navy", H = "hot", C = "cool", S = "soft";

export const box = (x, y, z, w, h, d, colour, extra) => ({ shape: "box", at: [x, y + h / 2, z], size: [w, h, d], colour, ...extra });
export const cube = (x, y, z, s, colour) => box(x, y, z, s, s, s, colour);
export const drum = (x, y, z, r, h, colour, extra) => ({ shape: "drum", at: [x, y + h / 2, z], size: [r, h, r], colour, ...extra });
export const cone = (x, y, z, r, h, colour, extra) => ({ shape: "cone", at: [x, y + h / 2, z], size: [r, h, r], colour, ...extra });
export const ball = (x, y, z, r, colour) => ({ shape: "ball", at: [x, y, z], size: [r, r, r], colour });
// A ring faces you unless it is turned. flat lays anything down.
export const ring = (x, y, z, r, thick, colour, extra) => ({ shape: "ring", at: [x, y, z], size: [r, thick, r], colour, ...extra });
export const flat = { turn: [Math.PI / 2, 0, 0] };
export const disc = (x, y, z, r, thick, colour) => ({ shape: "drum", at: [x, y, z], size: [r, thick, r], colour, ...flat }); // a drum that faces you
// A shape cut from a sheet, facing you. points are [x, y].
export const cut = (points, z, thick, colour) => ({ shape: "cut", at: [0, 0, z], size: [1, 1, thick], points, colour });

export const rod = (from, to, thick, colour) => ({ shape: "rod", at: from.map((v, i) => (v + to[i]) / 2), from, to, size: [thick, 0, thick], colour });
export const path = (points, thick, colour) => points.slice(1).flatMap((p, i) => [rod(points[i], p, thick, colour), ball(...p, thick, colour)]);
export function arrow(from, to, thick, colour) {
  const long = Math.hypot(...to.map((v, i) => v - from[i])), neck = to.map((v, i) => v - ((v - from[i]) / long) * thick * 5);
  return [rod(from, neck, thick, colour), { ...rod(neck, to, thick * 2.6, colour), shape: "tip" }];
}

// Stand a flat picture up like a card on an easel, so that it faces someone looking down at it.
export const easel = (parts, angle = 0.8) => [parts].flat(Infinity).map((p) => ({ ...p, lean: angle }));

const ROWS = {
  0: "###|#.#|#.#|#.#|###", 1: ".#.|##.|.#.|.#.|###", 2: "###|..#|###|#..|###", 3: "###|..#|.##|..#|###", 4: "#.#|#.#|###|..#|..#",
  6: "###|#..|###|#.#|###", A: ".#.|#.#|###|#.#|#.#", B: "##.|#.#|##.|#.#|##.",
  "+": "...|.#.|###|.#.|...", "-": "...|...|###|...|...", "!": "#|#|#|.|#",
  "#": ".#.#.|#####|.#.#.|#####|.#.#.",
};
// Writing made of small blocks, each s wide, centred on x and standing on y.
export function write(text, x, y, z, s, colour) {
  const wide = [...text].map((c) => ROWS[c].split("|")[0].length), all = wide.reduce((a, b) => a + b + 1, -1);
  let left = x - (all * s) / 2;
  return [...text].flatMap((c, i) => {
    const blocks = ROWS[c].split("|").flatMap((row, r) => [...row].flatMap((mark, k) => (mark === "#" ? [{ ...cube(left + (k + 0.5) * s, y + (4 - r) * s, z, s * 0.93, colour), sharp: true }] : [])));
    left += (wide[i] + 1) * s;
    return blocks;
  });
}

// A row of bits. A 1 is hot and stands taller.
export const bits = (text, x, y, z, s) => [...text].map((b, i) => box(x + (i - (text.length - 1) / 2) * s * 1.2, y, z, s, b === "1" ? s * 1.5 : s * 0.7, s, b === "1" ? H : N));
// Columns side by side. hot names the ones to light.
export const columns = (heights, { w = 0.15, z = 0, y = 0, hot = [], colour = W } = {}) =>
  heights.map((h, i) => box((i - (heights.length - 1) / 2) * w * 1.25, y, z, w, h, w * 1.4, hot.includes(i) ? H : colour));
// A table facing you: rows of cells, the top row a heading.
export const table = (x, y, z, across, down, w, h, head = H, cell = W) => Array.from({ length: across * down }, (_, i) => {
  const c = i % across, r = Math.floor(i / across), cw = w / across, ch = h / down;
  return box(x - w / 2 + (c + 0.5) * cw, y + h - (r + 1) * ch, z, cw * 0.88, ch * 0.84, 0.08, r ? cell : head);
});
export const sheet = (x, y, z, w, h, lines = 4, colour = W, ink = N) => [box(x, y, z, w, h, 0.06, colour),
  ...Array.from({ length: lines }, (_, i) => box(x - (i % 2 ? w * 0.1 : 0), y + h * (0.84 - (i * 0.72) / lines), z + 0.04, w * (i % 2 ? 0.5 : 0.7), h * 0.07, 0.04, ink))];
export const screen = (x, y, z, w, h, glass = H) => [box(x, y + h * 0.28, z, w, h * 0.72, 0.07, N), box(x, y + h * 0.34, z + 0.03, w * 0.86, h * 0.58, 0.05, glass),
  box(x, y, z, w * 0.14, h * 0.3, 0.06, S), box(x, y, z, w * 0.5, 0.04, 0.2, S)];
export const tower = (x, y, z, w, h, d = w) => [box(x, y, z, w, h, d, N), ...[0.2, 0.45, 0.7].map((t, i) => box(x, y + h * t, z + d / 2, w * 0.7, h * 0.1, 0.04, i === 2 ? H : S))];
export const person = (x, z, s, colour) => [cone(x, 0, z, 0.15 * s, 0.42 * s, colour), ball(x, 0.48 * s, z, 0.11 * s, colour)];
// A magnifying glass over [x, y].
export const lens = (x, y, z, r) => [ring(x, y, z, r, r * 0.18, H), rod([x + r * 0.75, y - r * 0.75, z], [x + r * 1.7, y - r * 1.7, z], r * 0.18, H)];
export const gear = (x, y, z, r, colour) => [ring(x, y, z, r * 0.62, r * 0.24, colour), ...Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  return { shape: "box", at: [x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, z], size: [r * 0.3, r * 0.3, r * 0.34], turn: [0, 0, a], colour };
})];
